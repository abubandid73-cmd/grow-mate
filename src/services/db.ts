/**
 * The app's side of our own database (replaces the Firebase Firestore SDK).
 *
 * Same functions the app used from 'firebase/firestore' (doc, collection, query, where, onSnapshot, setDoc,
 * runTransaction, ...), talking to our server over one WebSocket (server/live.ts). Like Firestore:
 *  - listeners see the app's own writes at once (metadata.hasPendingWrites) and the server's answer after;
 *  - writes made without a connection wait and go out when it is back (while the app stays open);
 *  - everything a listener asked for is asked again after reconnecting.
 */
import {
  Data,
  FieldValue,
  QuerySpec,
  StoreError,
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
  parentOf,
  runQuery,
  splitPath,
  StoredDoc,
} from '../shared/docstore';

export { Timestamp, FieldValue, StoreError };

/** What a document holds, loosely typed like Firestore's DocumentData. */
export type DocumentData = Record<string, any>;

// --- Connection ---

type Listener = (msg: any) => void;

interface Pending {
  id: string;
  writes: Write[];
  pre: { path: string; version: number }[];
  resolve: () => void;
  reject: (err: Error) => void;
  sent: boolean;
}

interface LiveSub {
  id: string;
  path?: string;
  q?: QuerySpec;
  /** The server's last answer. */
  server: StoredDoc[] | null;
  onServer: (docs: StoredDoc[]) => void;
  onError: (err: StoreError) => void;
}

const REQUEST_TIMEOUT_MS = 15_000;

class Live {
  private ws: WebSocket | null = null;
  private url = '';
  private token: string | null = null;
  private authed = false;
  private nextId = 1;
  private waiting = new Map<string, Listener>();
  private subs = new Map<string, LiveSub>();
  /** Writes not yet confirmed by the server, oldest first. Listeners show them on top of the server's data. */
  pending: Pending[] = [];
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onlineWaiters: (() => void)[] = [];
  /** Local listeners re-render when pending writes change. */
  localListeners = new Set<() => void>();

  configure(url: string) {
    this.url = url;
  }

  /** The session token from sign-in (null = signed out: the connection closes). */
  setToken(token: string | null) {
    if (token === this.token) return;
    this.token = token;
    this.authed = false;
    this.ws?.close();
    this.ws = null;
    if (token) this.connect();
  }

  get ready(): boolean {
    return this.authed && this.ws?.readyState === WebSocket.OPEN;
  }

  private id(): string {
    return String(this.nextId++);
  }

  private connect() {
    if (!this.url || !this.token || this.ws) return;
    const ws = new WebSocket(this.url);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'auth', token: this.token }));
    ws.onmessage = (ev) => {
      let msg: any;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.t === 'auth') {
        if (!msg.ok) {
          authFailed.forEach((fn) => fn());
          return;
        }
        this.authed = true;
        this.retry = 0;
        this.onlineWaiters.splice(0).forEach((fn) => fn());
        for (const sub of this.subs.values()) this.sendSub(sub);
        for (const p of this.pending) p.sent = false;
        this.flush();
        return;
      }
      if (msg.t === 'snap') {
        const sub = this.subs.get(msg.id);
        if (!sub) return;
        sub.server = msg.docs ? msg.docs.map(fromWire) : msg.doc ? [fromWire(msg.doc)] : [];
        sub.onServer(sub.server!);
        return;
      }
      if (msg.t === 'err' && this.subs.has(msg.id)) {
        const sub = this.subs.get(msg.id)!;
        this.subs.delete(msg.id);
        sub.onError(new StoreError(msg.code, msg.message));
        return;
      }
      const fn = this.waiting.get(msg.id);
      if (fn) {
        this.waiting.delete(msg.id);
        fn(msg);
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.authed = false;
      // Requests in flight will not be answered: reads fail, writes are sent again later.
      for (const [id, fn] of this.waiting) {
        this.waiting.delete(id);
        fn({ t: 'err', code: 'unavailable', message: 'connection lost' });
      }
      if (!this.token) return;
      const delay = Math.min(30_000, 500 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      this.timer && clearTimeout(this.timer);
      this.timer = setTimeout(() => this.connect(), delay);
    };
    ws.onerror = () => ws.close();
  }

  /**
   * The phone lost its network: a socket it had can look open for minutes while nothing gets through,
   * so drop it now; writes wait in `pending` and go out after reconnecting.
   */
  drop() {
    const ws = this.ws;
    if (!ws) return;
    const lost = ws.onclose as unknown as (() => void) | null;
    ws.onclose = null;
    ws.close();
    lost?.();
  }

  /** Reconnects now (the app came back to the foreground or the network returned). */
  wake() {
    if (this.ws || !this.token) return;
    this.timer && clearTimeout(this.timer);
    this.retry = 0;
    this.connect();
  }

  private waitOnline(): Promise<void> {
    if (this.ready) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        this.onlineWaiters = this.onlineWaiters.filter((f) => f !== done);
        reject(new StoreError('unavailable', 'no connection to the server'));
      }, REQUEST_TIMEOUT_MS);
      const done = () => {
        clearTimeout(t);
        resolve();
      };
      this.onlineWaiters.push(done);
      this.wake();
    });
  }

  /** One request and its answer; fails if there is no connection within 15 s. */
  async request(msg: Record<string, unknown>): Promise<any> {
    await this.waitOnline();
    const id = this.id();
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        this.waiting.delete(id);
        reject(new StoreError('unavailable', 'the server did not answer'));
      }, REQUEST_TIMEOUT_MS);
      this.waiting.set(id, (res) => {
        clearTimeout(t);
        if (res.t === 'err') reject(new StoreError(res.code, res.message));
        else resolve(res);
      });
      this.ws!.send(JSON.stringify({ ...msg, id }));
    });
  }

  subscribe(sub: Omit<LiveSub, 'id' | 'server'>): () => void {
    const full: LiveSub = { ...sub, id: this.id(), server: null };
    this.subs.set(full.id, full);
    if (this.ready) this.sendSub(full);
    else this.wake();
    return () => {
      this.subs.delete(full.id);
      if (this.ready) this.ws!.send(JSON.stringify({ t: 'unsub', id: full.id }));
    };
  }

  private sendSub(sub: LiveSub) {
    this.ws!.send(JSON.stringify(sub.q ? { t: 'sub', id: sub.id, q: encodeQuery(sub.q) } : { t: 'sub', id: sub.id, path: sub.path }));
  }

  /** Queues writes; the promise settles when the server accepts or refuses them. */
  write(writes: Write[], pre: { path: string; version: number }[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
      this.pending.push({ id: this.id(), writes, pre, resolve, reject, sent: false });
      this.localListeners.forEach((fn) => fn());
      this.flush();
      if (!this.ready) this.wake();
    });
  }

  private flush() {
    if (!this.ready) return;
    for (const p of this.pending) {
      if (p.sent) continue;
      p.sent = true;
      const id = this.id();
      this.waiting.set(id, (res) => {
        if (res.t === 'err' && res.code === 'unavailable') {
          p.sent = false; // the connection dropped: sent again after reconnecting
          return;
        }
        this.pending = this.pending.filter((x) => x !== p);
        this.localListeners.forEach((fn) => fn());
        if (res.t === 'err') p.reject(new StoreError(res.code, res.message));
        else p.resolve();
      });
      this.ws!.send(
        JSON.stringify({
          t: 'commit',
          id,
          writes: p.writes.map((w) => (w.kind === 'delete' ? w : { ...w, data: encode(w.data) })),
          pre: p.pre,
        })
      );
    }
  }
}

const authFailed = new Set<() => void>();
/** Called when the server no longer accepts the saved session (signed out elsewhere, account deleted). */
export function onSessionRejected(fn: () => void): () => void {
  authFailed.add(fn);
  return () => authFailed.delete(fn);
}

const live = new Live();
// In the app (not in Node tests): follow the phone's network and the app coming back to the foreground.
const page = globalThis as unknown as {
  addEventListener?: (type: string, fn: () => void) => void;
  document?: { visibilityState: string; addEventListener: (type: string, fn: () => void) => void };
};
if (page.addEventListener && page.document) {
  const doc = page.document;
  page.addEventListener('offline', () => live.drop());
  page.addEventListener('online', () => live.wake());
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'visible') live.wake();
  });
}

/** Where the server is, e.g. https://api.growmate.website (the WebSocket goes to /api/live there). */
export function configureDb(apiBase: string) {
  live.configure(apiBase.replace(/^http/, 'ws').replace(/\/$/, '') + '/api/live');
}
export function setDbSession(token: string | null) {
  live.setToken(token);
}
export function wakeDb() {
  live.wake();
}

function fromWire(d: any): StoredDoc {
  return { path: d.path, data: decode(d.data) as Data, version: d.version, updateTime: d.updateTime, createTime: d.createTime };
}

function encodeQuery(q: QuerySpec) {
  return { ...q, where: q.where.map((w) => ({ ...w, value: encode(w.value) })) };
}

/** The server's documents with this app's unconfirmed writes applied on top. */
function withPending(server: StoredDoc[], scope: (path: string) => boolean): { docs: StoredDoc[]; pendingPaths: Set<string> } {
  const byPath = new Map(server.map((d) => [d.path, d]));
  const pendingPaths = new Set<string>();
  const now = Timestamp.now();
  for (const p of live.pending) {
    for (const w of p.writes) {
      if (!scope(w.path)) continue;
      const before = byPath.get(w.path) || null;
      let data: Data | null;
      try {
        data = applyWrite(before?.data || null, w, now);
      } catch {
        continue; // an update of a document this listener does not have
      }
      pendingPaths.add(w.path);
      if (data) byPath.set(w.path, { path: w.path, data, version: before?.version, updateTime: now.toMillis(), createTime: before?.createTime || now.toMillis() });
      else byPath.delete(w.path);
    }
  }
  return { docs: [...byPath.values()], pendingPaths };
}

// --- Firestore-like API ---

export interface Db {
  readonly type: 'db';
}
export const db: Db = { type: 'db' };

export class DocumentReference {
  readonly type = 'document';
  readonly id: string;
  constructor(readonly path: string) {
    this.id = idOf(path);
  }
  get parent(): CollectionReference {
    return new CollectionReference(parentOf(this.path));
  }
}

export class Query {
  readonly type: 'query' | 'collection' = 'query';
  constructor(readonly spec: QuerySpec) {}
}

export class CollectionReference extends Query {
  readonly type = 'collection' as const;
  readonly id: string;
  constructor(readonly path: string) {
    super({ collection: path, where: [], orderBy: [] });
    this.id = idOf(path);
  }
}

export interface SnapshotMetadata {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

export class DocumentSnapshot {
  readonly id: string;
  constructor(
    readonly ref: DocumentReference,
    private stored: StoredDoc | null,
    readonly metadata: SnapshotMetadata = { fromCache: false, hasPendingWrites: false }
  ) {
    this.id = ref.id;
  }
  /** Like Firestore, also tells TypeScript that data() is there. */
  exists(): this is QueryDocumentSnapshot {
    return this.stored !== null;
  }
  data(): DocumentData | undefined {
    return this.stored ? (decode(encode(this.stored.data)) as DocumentData) : undefined;
  }
  get(field: string): any {
    return getField(this.stored?.data, field);
  }
  /** Our addition: the version a transaction checks. */
  get version(): number {
    return this.stored?.version || 0;
  }
}

/** A document a query found: it always exists. */
export class QueryDocumentSnapshot extends DocumentSnapshot {
  data(): DocumentData {
    return super.data() as DocumentData;
  }
}

export interface DocumentChange {
  type: 'added' | 'modified' | 'removed';
  doc: QueryDocumentSnapshot;
}

export class QuerySnapshot {
  constructor(readonly docs: QueryDocumentSnapshot[], private changes: DocumentChange[], readonly metadata: SnapshotMetadata) {}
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

type Parent = Db | DocumentReference | CollectionReference;

const joinPath = (base: string, segments: string[]) => [...splitPath(base), ...segments.flatMap(splitPath)].join('/');

export function collection(parent: Db | DocumentReference, ...segments: string[]): CollectionReference {
  const p = joinPath(parent instanceof DocumentReference ? parent.path : '', segments);
  if (splitPath(p).length % 2 !== 1) throw new StoreError('invalid-argument', `Not a collection path: ${p}`);
  return new CollectionReference(p);
}

export function doc(parent: Parent, ...segments: string[]): DocumentReference {
  let p: string;
  if (parent instanceof CollectionReference) p = joinPath(parent.path, segments.length ? segments : [autoId()]);
  else p = joinPath(parent instanceof DocumentReference ? parent.path : '', segments);
  if (splitPath(p).length % 2 !== 0) throw new StoreError('invalid-argument', `Not a document path: ${p}`);
  return new DocumentReference(p);
}

export function collectionGroup(_db: Db, id: string): Query {
  return new Query({ collection: id, group: true, where: [], orderBy: [] });
}

export type QueryConstraint = (q: QuerySpec) => QuerySpec;

export const where = (field: string, op: WhereOp, value: unknown): QueryConstraint => (q) => ({
  ...q,
  where: [...q.where, { field, op, value }],
});
export const orderBy = (field: string, dir: 'asc' | 'desc' = 'asc'): QueryConstraint => (q) => ({
  ...q,
  orderBy: [...q.orderBy, { field, dir }],
});
export const limit = (n: number): QueryConstraint => (q) => ({ ...q, limit: n, limitToLast: undefined });
export const limitToLast = (n: number): QueryConstraint => (q) => ({ ...q, limitToLast: n, limit: undefined });

export function query(base: Query, ...constraints: QueryConstraint[]): Query {
  return new Query(constraints.reduce((q, c) => c(q), base.spec));
}

export const serverTimestamp = () => FieldValue.serverTimestamp();
export const deleteField = () => FieldValue.delete();
export const arrayUnion = (...values: unknown[]) => FieldValue.arrayUnion(...values);
export const arrayRemove = (...values: unknown[]) => FieldValue.arrayRemove(...values);
export const increment = (by: number) => FieldValue.increment(by);

// Reads

export async function getDoc(ref: DocumentReference): Promise<DocumentSnapshot> {
  const res = await live.request({ t: 'get', path: ref.path });
  return new DocumentSnapshot(ref, res.doc ? fromWire(res.doc) : null);
}

export async function getDocs(q: Query): Promise<QuerySnapshot> {
  const res = await live.request({ t: 'query', q: encodeQuery(q.spec) });
  const docs = (res.docs as any[]).map((d) => new QueryDocumentSnapshot(new DocumentReference(d.path), fromWire(d)));
  return new QuerySnapshot(docs, docs.map((doc) => ({ type: 'added', doc })), { fromCache: false, hasPendingWrites: false });
}

// Writes

export function setDoc(ref: DocumentReference, data: object, opts?: { merge?: boolean }): Promise<void> {
  return live.write([{ kind: 'set', path: ref.path, data: data as Data, merge: opts?.merge }]);
}
export function updateDoc(ref: DocumentReference, data: object): Promise<void> {
  return live.write([{ kind: 'update', path: ref.path, data: data as Data }]);
}
export function deleteDoc(ref: DocumentReference): Promise<void> {
  return live.write([{ kind: 'delete', path: ref.path }]);
}
export async function addDoc(coll: CollectionReference, data: object): Promise<DocumentReference> {
  const ref = doc(coll);
  await setDoc(ref, data);
  return ref;
}

export class WriteBatch {
  protected writes: Write[] = [];
  set(ref: DocumentReference, data: object, opts?: { merge?: boolean }): this {
    this.writes.push({ kind: 'set', path: ref.path, data: data as Data, merge: opts?.merge });
    return this;
  }
  update(ref: DocumentReference, data: object): this {
    this.writes.push({ kind: 'update', path: ref.path, data: data as Data });
    return this;
  }
  delete(ref: DocumentReference): this {
    this.writes.push({ kind: 'delete', path: ref.path });
    return this;
  }
  commit(): Promise<void> {
    return this.writes.length ? live.write(this.writes) : Promise.resolve();
  }
}
export const writeBatch = (_db: Db) => new WriteBatch();

export class Transaction extends WriteBatch {
  reads = new Map<string, number>();
  async get(ref: DocumentReference): Promise<DocumentSnapshot> {
    const snap = await getDoc(ref);
    this.reads.set(ref.path, snap.version);
    return snap;
  }
  async commitChecked(): Promise<void> {
    if (!this.writes.length) return;
    await live.write(this.writes, [...this.reads.entries()].map(([path, version]) => ({ path, version })));
  }
}

/** Runs `fn` again (up to 5 times) when something it read changed before its writes arrived. */
export async function runTransaction<T>(_db: Db, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const tx = new Transaction();
    const result = await fn(tx);
    try {
      await tx.commitChecked();
      return result;
    } catch (err) {
      if (!(err instanceof StoreError && err.code === 'aborted') || attempt >= 4) throw err;
    }
  }
}

// Listeners

export function onSnapshot(ref: DocumentReference, next: (snap: DocumentSnapshot) => void, onError?: (err: Error) => void): () => void;
export function onSnapshot(q: Query, next: (snap: QuerySnapshot) => void, onError?: (err: Error) => void): () => void;
export function onSnapshot(target: DocumentReference | Query, next: (snap: any) => void, onError?: (err: Error) => void): () => void {
  let server: StoredDoc[] | null = null;
  let last = new Map<string, string>();
  let lastKey = '';
  let stopped = false;

  const scope = target instanceof DocumentReference ? (p: string) => p === target.path : (p: string) => inQueryScope(p, target.spec);

  const emit = () => {
    if (stopped || server === null) return;
    const { docs, pendingPaths } = withPending(server, scope);
    const hasPendingWrites = pendingPaths.size > 0;
    if (target instanceof DocumentReference) {
      const d = docs.find((x) => x.path === target.path) || null;
      const key = JSON.stringify([d ? encode(d.data) : null, hasPendingWrites]);
      if (key === lastKey) return;
      lastKey = key;
      next(new DocumentSnapshot(target, d, { fromCache: false, hasPendingWrites }));
      return;
    }
    // The server already applied the query; pending writes may add, change or remove documents.
    const result = pendingPaths.size ? runQuery(docs, target.spec) : server;
    const now = new Map(result.map((d) => [d.path, JSON.stringify(encode(d.data))]));
    const key = JSON.stringify([[...now.entries()], hasPendingWrites]);
    if (key === lastKey) return;
    lastKey = key;
    const snaps = result.map((d) => new QueryDocumentSnapshot(new DocumentReference(d.path), d, { fromCache: false, hasPendingWrites: pendingPaths.has(d.path) }));
    const changes: DocumentChange[] = [];
    for (const s of snaps) {
      const before = last.get(s.ref.path);
      if (before === undefined) changes.push({ type: 'added', doc: s });
      else if (before !== now.get(s.ref.path)) changes.push({ type: 'modified', doc: s });
    }
    for (const p of last.keys()) {
      if (!now.has(p)) changes.push({ type: 'removed', doc: new QueryDocumentSnapshot(new DocumentReference(p), null) });
    }
    last = now;
    next(new QuerySnapshot(snaps, changes, { fromCache: false, hasPendingWrites }));
  };

  const unsub = live.subscribe({
    path: target instanceof DocumentReference ? target.path : undefined,
    q: target instanceof DocumentReference ? undefined : target.spec,
    onServer: (docs) => {
      server = docs;
      emit();
    },
    onError: (err) => {
      stopped = true;
      onError?.(err);
    },
  });
  const local = () => emit();
  live.localListeners.add(local);
  return () => {
    stopped = true;
    live.localListeners.delete(local);
    unsub();
  };
}
