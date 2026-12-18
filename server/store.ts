/**
 * Our own document database, in one SQLite file on the server (replaces Cloud Firestore).
 *
 * The API follows the Firebase Admin SDK that the server used before (`db.collection('users').doc(uid).get()`,
 * `where`, `runTransaction`, `FieldValue.arrayUnion`, `onSnapshot`), so the rest of the server barely changed.
 * The app reaches the same data through server/live.ts, which checks every request against server/rules.ts.
 */
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import {
  Data,
  FieldValue,
  QuerySpec,
  StoreError,
  StoredDoc,
  Timestamp,
  WhereOp,
  Write,
  applyWrite,
  autoId,
  decode,
  encode,
  getField,
  idOf,
  inQueryScope,
  isDocPath,
  parentOf,
  runQuery,
  splitPath,
} from '../src/shared/docstore';

export { FieldValue, Timestamp, StoreError };
export type { Data, QuerySpec, StoredDoc, Write };

/** One committed change, as listeners and the app's live connections see it. */
export interface Change {
  path: string;
  before: StoredDoc | null;
  after: StoredDoc | null;
}

interface Precondition {
  path: string;
  /** The version the writer read; 0 = the document must not exist. */
  version: number;
}

interface Row {
  path: string;
  data: string;
  create_time: number;
  update_time: number;
  version: number;
}

export class Store {
  private db: Database.Database;
  private version: number;
  private listeners = new Set<(changes: Change[]) => void>();

  constructor(file: string) {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new Database(file);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS docs (
        path TEXT PRIMARY KEY,
        coll TEXT NOT NULL,
        coll_id TEXT NOT NULL,
        data TEXT NOT NULL,
        create_time INTEGER NOT NULL,
        update_time INTEGER NOT NULL,
        version INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS docs_coll ON docs(coll);
      CREATE INDEX IF NOT EXISTS docs_coll_id ON docs(coll_id);
    `);
    this.version = (this.db.prepare('SELECT MAX(version) AS v FROM docs').get() as { v: number | null }).v || 0;
  }

  // --- Firebase Admin-like API ---

  collection(p: string): CollectionReference {
    if (isDocPath(p)) throw new StoreError('invalid-argument', `Not a collection path: ${p}`);
    return new CollectionReference(this, splitPath(p).join('/'));
  }

  doc(p: string): DocumentReference {
    if (!isDocPath(p)) throw new StoreError('invalid-argument', `Not a document path: ${p}`);
    return new DocumentReference(this, splitPath(p).join('/'));
  }

  collectionGroup(id: string): Query {
    return new Query(this, { collection: id, group: true, where: [], orderBy: [] });
  }

  async listCollections(): Promise<CollectionReference[]> {
    return this.childCollections('').map((p) => new CollectionReference(this, p));
  }

  batch(): WriteBatch {
    return new WriteBatch(this);
  }

  /** Deletes a document (or collection) and everything under it. */
  async recursiveDelete(ref: DocumentReference | CollectionReference): Promise<void> {
    const rows = this.db.prepare("SELECT path FROM docs WHERE path = ? OR path LIKE ? ESCAPE '\\'").all(ref.path, likePrefix(ref.path + '/')) as { path: string }[];
    if (rows.length) this.commit(rows.map((r) => ({ kind: 'delete', path: r.path })));
  }

  async getAll(...refs: DocumentReference[]): Promise<DocumentSnapshot[]> {
    return refs.map((r) => this.snapshot(r.path));
  }

  /**
   * Reads go through `tx`; its writes are committed together, and only if nothing it read has changed
   * meanwhile. Otherwise the function runs again (up to 5 times), like Firestore.
   */
  async runTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    // The server is one process: its transactions take turns, so they never conflict with each other
    // (only with the app's writes, which the version check catches).
    const turn = this.txQueue.then(() => this.runTransactionNow(fn));
    this.txQueue = turn.then(
      () => undefined,
      () => undefined
    );
    return turn;
  }
  private txQueue: Promise<void> = Promise.resolve();

  private async runTransactionNow<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const tx = new Transaction(this);
      const result = await fn(tx);
      try {
        this.commit(tx.writes, [...tx.reads.entries()].map(([p, version]) => ({ path: p, version })).concat(tx.creates()));
        return result;
      } catch (err) {
        if (!(err instanceof StoreError && err.code === 'aborted') || attempt >= 4) throw err;
      }
    }
  }

  // --- Lower level, for live.ts and scripts ---

  read(p: string): StoredDoc | null {
    const row = this.db.prepare('SELECT * FROM docs WHERE path = ?').get(p) as Row | undefined;
    return row ? toStored(row) : null;
  }

  versionOf(p: string): number {
    const row = this.db.prepare('SELECT version FROM docs WHERE path = ?').get(p) as { version: number } | undefined;
    return row?.version || 0;
  }

  /** Every document of a collection or collection group that the query matches. */
  query(spec: QuerySpec): StoredDoc[] {
    const rows = spec.group
      ? (this.db.prepare('SELECT * FROM docs WHERE coll_id = ?').all(spec.collection) as Row[])
      : (this.db.prepare('SELECT * FROM docs WHERE coll = ?').all(splitPath(spec.collection).join('/')) as Row[]);
    return runQuery(rows.map(toStored), spec);
  }

  /** Applies writes atomically. Throws `aborted` if a precondition fails (someone wrote first). */
  commit(writes: Write[], preconditions: Precondition[] = []): Change[] {
    if (!writes.length) return [];
    const changes: Change[] = [];
    const run = this.db.transaction(() => {
      for (const pre of preconditions) {
        if (this.versionOf(pre.path) !== pre.version) throw new StoreError('aborted', `Changed meanwhile: ${pre.path}`);
      }
      const now = Date.now();
      const nowTs = Timestamp.fromMillis(now);
      // Writes to one document in a batch apply in order; listeners see the first `before` and last `after`.
      const touched = new Map<string, { before: StoredDoc | null; after: StoredDoc | null }>();
      for (const w of writes) {
        if (!isDocPath(w.path)) throw new StoreError('invalid-argument', `Not a document path: ${w.path}`);
        const current = touched.has(w.path) ? touched.get(w.path)!.after : this.read(w.path);
        const data = applyWrite(current?.data || null, w, nowTs);
        let after: StoredDoc | null = null;
        if (data) {
          this.version += 1;
          after = { path: w.path, data, createTime: current?.createTime || now, updateTime: now, version: this.version };
          this.db
            .prepare(
              `INSERT INTO docs (path, coll, coll_id, data, create_time, update_time, version) VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(path) DO UPDATE SET data = excluded.data, update_time = excluded.update_time, version = excluded.version`
            )
            .run(w.path, parentOf(w.path), idOf(parentOf(w.path)), JSON.stringify(encode(data)), after.createTime, now, this.version);
        } else {
          this.db.prepare('DELETE FROM docs WHERE path = ?').run(w.path);
        }
        const entry = touched.get(w.path);
        touched.set(w.path, { before: entry ? entry.before : current, after });
      }
      for (const [p, { before, after }] of touched) changes.push({ path: p, before, after });
    });
    run();
    for (const listener of this.listeners) {
      try {
        listener(changes);
      } catch (err) {
        console.error('[store] listener failed', err);
      }
    }
    return changes;
  }

  /** Called after every commit with what changed. Returns an unsubscribe function. */
  onChange(listener: (changes: Change[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(p: string): DocumentSnapshot {
    return new DocumentSnapshot(new DocumentReference(this, p), this.read(p));
  }

  /** Collection paths directly under a document ('' = the root). */
  childCollections(docPath: string): string[] {
    const depth = splitPath(docPath).length;
    const rows = (
      docPath
        ? this.db.prepare("SELECT path FROM docs WHERE path LIKE ? ESCAPE '\\'").all(likePrefix(docPath + '/'))
        : this.db.prepare('SELECT path FROM docs').all()
    ) as { path: string }[];
    const set = new Set<string>();
    for (const { path: p } of rows) {
      const parts = splitPath(p);
      if (parts.length > depth + 1) set.add(parts.slice(0, depth + 1).join('/'));
    }
    return [...set].sort();
  }

  /** Document paths in a collection, including ones that only hold subcollections. */
  childDocuments(collPath: string): string[] {
    const depth = splitPath(collPath).length;
    const rows = this.db.prepare("SELECT path FROM docs WHERE path LIKE ? ESCAPE '\\'").all(likePrefix(collPath + '/')) as { path: string }[];
    const set = new Set<string>();
    for (const { path: p } of rows) set.add(splitPath(p).slice(0, depth + 1).join('/'));
    return [...set].sort();
  }

  /** Every document path (tests and tools). */
  allPaths(): string[] {
    return (this.db.prepare('SELECT path FROM docs ORDER BY path').all() as { path: string }[]).map((r) => r.path);
  }

  /** A consistent copy of the database file, for backups. */
  async backupTo(file: string): Promise<void> {
    await this.db.backup(file);
  }

  close(): void {
    this.db.close();
  }
}

const likePrefix = (prefix: string) => prefix.replace(/[\\%_]/g, (c) => '\\' + c) + '%';

function toStored(row: Row): StoredDoc {
  return { path: row.path, data: decode(JSON.parse(row.data)) as Data, createTime: row.create_time, updateTime: row.update_time, version: row.version };
}

// --- References and snapshots ---

export class DocumentSnapshot {
  readonly id: string;
  constructor(readonly ref: DocumentReference, private stored: StoredDoc | null) {
    this.id = ref.id;
  }
  get exists(): boolean {
    return this.stored !== null;
  }
  data(): Data | undefined {
    return this.stored ? (decode(encode(this.stored.data)) as Data) : undefined;
  }
  get(field: string): any {
    return getField(this.stored?.data, field);
  }
  get createTime(): Timestamp | undefined {
    return this.stored ? Timestamp.fromMillis(this.stored.createTime) : undefined;
  }
  get updateTime(): Timestamp | undefined {
    return this.stored ? Timestamp.fromMillis(this.stored.updateTime) : undefined;
  }
}

/** A document a query found: it always exists. */
export class QueryDocumentSnapshot extends DocumentSnapshot {
  data(): Data {
    return super.data() as Data;
  }
}

export interface DocumentChange {
  type: 'added' | 'modified' | 'removed';
  doc: QueryDocumentSnapshot;
}

export class QuerySnapshot {
  constructor(readonly docs: QueryDocumentSnapshot[], private changes: DocumentChange[]) {}
  get size(): number {
    return this.docs.length;
  }
  get empty(): boolean {
    return this.docs.length === 0;
  }
  forEach(fn: (doc: QueryDocumentSnapshot) => void): void {
    this.docs.forEach(fn);
  }
  docChanges(): DocumentChange[] {
    return this.changes;
  }
}

export class Query {
  constructor(protected store: Store, readonly spec: QuerySpec) {}
  where(field: string, op: WhereOp, value: unknown): Query {
    return new Query(this.store, { ...this.spec, where: [...this.spec.where, { field, op, value }] });
  }
  orderBy(field: string, dir: 'asc' | 'desc' = 'asc'): Query {
    return new Query(this.store, { ...this.spec, orderBy: [...this.spec.orderBy, { field, dir }] });
  }
  limit(n: number): Query {
    return new Query(this.store, { ...this.spec, limit: n, limitToLast: undefined });
  }
  /** Firestore sent only these fields; here whole documents are as cheap, so this changes nothing. */
  select(..._fields: string[]): Query {
    return this;
  }
  limitToLast(n: number): Query {
    return new Query(this.store, { ...this.spec, limitToLast: n, limit: undefined });
  }
  async get(): Promise<QuerySnapshot> {
    const docs = this.store.query(this.spec).map((d) => this.docSnap(d));
    return new QuerySnapshot(docs, docs.map((doc) => ({ type: 'added', doc })));
  }
  count(): { get: () => Promise<{ data: () => { count: number } }> } {
    return { get: async () => ({ data: () => ({ count: this.store.query(this.spec).length }) }) };
  }
  /** Live results: first everything as `added`, then only what changed. */
  onSnapshot(next: (snap: QuerySnapshot) => void, onError?: (err: Error) => void): () => void {
    let last = new Map<string, StoredDoc>();
    const emit = () => {
      try {
        const now = this.store.query(this.spec);
        const changes: DocumentChange[] = [];
        const seen = new Set<string>();
        for (const d of now) {
          seen.add(d.path);
          const old = last.get(d.path);
          if (!old) changes.push({ type: 'added', doc: this.docSnap(d) });
          else if (old.updateTime !== d.updateTime || JSON.stringify(encode(old.data)) !== JSON.stringify(encode(d.data))) {
            changes.push({ type: 'modified', doc: this.docSnap(d) });
          }
        }
        for (const [p, d] of last) if (!seen.has(p)) changes.push({ type: 'removed', doc: this.docSnap(d) });
        last = new Map(now.map((d) => [d.path, d]));
        if (changes.length || !emitted) next(new QuerySnapshot(now.map((d) => this.docSnap(d)), changes));
        emitted = true;
      } catch (err) {
        onError?.(err as Error);
      }
    };
    let emitted = false;
    queueMicrotask(emit);
    return this.store.onChange((changes) => {
      if (changes.some((c) => inQueryScope(c.path, this.spec))) emit();
    });
  }
  private docSnap(d: StoredDoc): QueryDocumentSnapshot {
    return new QueryDocumentSnapshot(new DocumentReference(this.store, d.path), d);
  }
}

export class CollectionReference extends Query {
  readonly id: string;
  constructor(store: Store, readonly path: string) {
    super(store, { collection: path, where: [], orderBy: [] });
    this.id = idOf(path);
  }
  doc(id: string = autoId()): DocumentReference {
    return new DocumentReference(this.store, `${this.path}/${id}`);
  }
  /** The document this collection is under; null for a top-level collection. */
  get parent(): DocumentReference | null {
    const p = parentOf(this.path);
    return p ? new DocumentReference(this.store, p) : null;
  }
  async add(data: Data): Promise<DocumentReference> {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
  async listDocuments(): Promise<DocumentReference[]> {
    return this.store.childDocuments(this.path).map((p) => new DocumentReference(this.store, p));
  }
}

export class DocumentReference {
  readonly id: string;
  constructor(private store: Store, readonly path: string) {
    this.id = idOf(path);
  }
  get parent(): CollectionReference {
    return new CollectionReference(this.store, parentOf(this.path));
  }
  collection(id: string): CollectionReference {
    return new CollectionReference(this.store, `${this.path}/${id}`);
  }
  async get(): Promise<DocumentSnapshot> {
    return this.store.snapshot(this.path);
  }
  async set(data: Data, opts?: { merge?: boolean }): Promise<void> {
    this.store.commit([{ kind: 'set', path: this.path, data, merge: opts?.merge }]);
  }
  /** Fails with `not-found` when the document does not exist, like Firestore. */
  async update(data: Data): Promise<void> {
    this.store.commit([{ kind: 'update', path: this.path, data }]);
  }
  /** Fails when the document already exists. */
  async create(data: Data): Promise<void> {
    this.store.commit([{ kind: 'set', path: this.path, data }], [{ path: this.path, version: 0 }]);
  }
  async delete(): Promise<void> {
    this.store.commit([{ kind: 'delete', path: this.path }]);
  }
  async listCollections(): Promise<CollectionReference[]> {
    return this.store.childCollections(this.path).map((p) => new CollectionReference(this.store, p));
  }
  onSnapshot(next: (snap: DocumentSnapshot) => void, onError?: (err: Error) => void): () => void {
    queueMicrotask(() => {
      try {
        next(this.store.snapshot(this.path));
      } catch (err) {
        onError?.(err as Error);
      }
    });
    return this.store.onChange((changes) => {
      if (changes.some((c) => c.path === this.path)) next(this.store.snapshot(this.path));
    });
  }
}

export class WriteBatch {
  writes: Write[] = [];
  constructor(private store: Store) {}
  set(ref: DocumentReference, data: Data, opts?: { merge?: boolean }): this {
    this.writes.push({ kind: 'set', path: ref.path, data, merge: opts?.merge });
    return this;
  }
  update(ref: DocumentReference, data: Data): this {
    this.writes.push({ kind: 'update', path: ref.path, data });
    return this;
  }
  delete(ref: DocumentReference): this {
    this.writes.push({ kind: 'delete', path: ref.path });
    return this;
  }
  /** Fails the whole commit if the document already exists. */
  create(ref: DocumentReference, data: Data): this {
    this.writes.push({ kind: 'set', path: ref.path, data });
    this.mustNotExist.push(ref.path);
    return this;
  }
  protected mustNotExist: string[] = [];
  async commit(): Promise<void> {
    this.store.commit(this.writes, this.mustNotExist.map((p) => ({ path: p, version: 0 })));
  }
}

export class Transaction extends WriteBatch {
  /** Path -> version read (0 = it did not exist). */
  reads = new Map<string, number>();
  constructor(private txStore: Store) {
    super(txStore);
  }
  creates(): { path: string; version: number }[] {
    return this.mustNotExist.map((p) => ({ path: p, version: 0 }));
  }
  async get(ref: DocumentReference): Promise<DocumentSnapshot>;
  async get(query: Query): Promise<QuerySnapshot>;
  async get(target: DocumentReference | Query): Promise<DocumentSnapshot | QuerySnapshot> {
    if (target instanceof DocumentReference) {
      this.reads.set(target.path, this.txStore.versionOf(target.path));
      return this.txStore.snapshot(target.path);
    }
    const snap = await target.get();
    for (const d of snap.docs) this.reads.set(d.ref.path, this.txStore.versionOf(d.ref.path));
    return snap;
  }
}

// --- The server's one database ---

let shared: Store | null = null;

/** The database file: STORE_FILE, else server/data/growmate.db. */
export function getStore(): Store {
  if (!shared) shared = new Store(process.env.STORE_FILE?.trim() || path.resolve('server/data/growmate.db'));
  return shared;
}

/** For tests: a fresh database in memory (or a file) as the server's database. */
export function useStore(store: Store): Store {
  shared = store;
  return store;
}

export type Firestore = Store;
export type DocumentData = Data;
