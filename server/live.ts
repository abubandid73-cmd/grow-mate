/**
 * The app's live connection to our database (replaces the Firestore SDK's connection to Google).
 *
 * One WebSocket per app at /api/live. Messages are JSON; values use the encoding of src/shared/docstore.ts.
 *   app → server: {t:'auth', token}
 *                 {t:'get', id, path}            {t:'query', id, q}
 *                 {t:'sub', id, path | q}        {t:'unsub', id}
 *                 {t:'commit', id, writes, pre}  {t:'ping'}
 *   server → app: {t:'auth', ok, uid}  {t:'res', id, ...}  {t:'snap', id, doc | docs}  {t:'err', id, code, message}  {t:'pong'}
 *
 * Every read and write is checked with server/rules.ts. Subscriptions are re-checked on every change,
 * because access can change too (a partnership ends, someone leaves a group).
 */
import type { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import {
  Data,
  QuerySpec,
  StoreError,
  StoredDoc,
  Timestamp,
  Write,
  applyWrite,
  decode,
  encode,
  inQueryScope,
  isCollectionPath,
  isDocPath,
  splitPath,
} from '../src/shared/docstore';
import { Change, Store, getStore } from './store';
import { canRead, canWrite } from './rules';
import { userForToken } from './auth';

const MAX_SUBS = 200;
const MAX_MESSAGE = 2 * 1024 * 1024;

interface Sub {
  path?: string;
  q?: QuerySpec;
  /** What was sent last, to send again only when it changed. */
  last: string;
}

export interface WireDoc {
  path: string;
  data: unknown;
  version: number;
  updateTime: number;
  createTime: number;
}

const wire = (d: StoredDoc): WireDoc => ({
  path: d.path,
  data: encode(d.data),
  version: d.version || 0,
  updateTime: d.updateTime,
  createTime: d.createTime,
});

/** Rejects paths and queries the app has no business sending (underscore collections are server-only). */
function checkPath(p: string, kind: 'doc' | 'collection'): string {
  const parts = splitPath(p);
  if (!parts.length || parts.some((x) => x.startsWith('_') || x.length > 300) || p.length > 1000) {
    throw new StoreError('invalid-argument', 'bad path');
  }
  const clean = parts.join('/');
  if (kind === 'doc' ? !isDocPath(clean) : !isCollectionPath(clean)) throw new StoreError('invalid-argument', `not a ${kind} path`);
  return clean;
}

function checkQuery(q: QuerySpec): QuerySpec {
  if (!q || typeof q.collection !== 'string') throw new StoreError('invalid-argument', 'bad query');
  const collection = q.group ? q.collection : checkPath(q.collection, 'collection');
  if (q.group && (!/^[a-z0-9_]+$/i.test(collection) || collection.startsWith('_'))) throw new StoreError('invalid-argument', 'bad group');
  return {
    collection,
    group: !!q.group,
    where: (q.where || []).map((w) => ({ field: String(w.field), op: w.op, value: decode(w.value) })),
    orderBy: (q.orderBy || []).map((o) => ({ field: String(o.field), dir: o.dir === 'desc' ? 'desc' : 'asc' })),
    limit: typeof q.limit === 'number' ? q.limit : undefined,
    limitToLast: typeof q.limitToLast === 'number' ? q.limitToLast : undefined,
  };
}

/** The documents of a query that this person may see (Firestore refused such queries outright; we leave them out). */
function readQuery(store: Store, uid: string, q: QuerySpec): StoredDoc[] {
  // Limits apply after leaving out what they may not see, so the app still gets up to `limit` documents.
  const all = store.query({ ...q, limit: undefined, limitToLast: undefined });
  const visible = all.filter((d) => canRead(store, uid, 'list', d.path, d.data));
  if (q.limit !== undefined) return visible.slice(0, q.limit);
  if (q.limitToLast !== undefined) return visible.slice(Math.max(0, visible.length - q.limitToLast));
  return visible;
}

function readDoc(store: Store, uid: string, p: string): StoredDoc | null {
  const d = store.read(p);
  if (!canRead(store, uid, 'get', p, d?.data || null)) throw new StoreError('permission-denied', `read ${p}`);
  return d;
}

/** Checks every write against the rules, as they would apply one after another, then commits them. */
export function commitAs(store: Store, uid: string, writes: Write[], pre: { path: string; version: number }[]): void {
  const now = Timestamp.now();
  const pending = new Map<string, Data | null>();
  for (const w of writes) {
    const before = pending.has(w.path) ? pending.get(w.path)! : store.read(w.path)?.data || null;
    const after = applyWrite(before, w, now);
    const sent = w.kind === 'delete' ? null : w.data;
    if (!canWrite({ uid, path: w.path, before, after, sent, store })) {
      throw new StoreError('permission-denied', `${w.kind} ${w.path}`);
    }
    pending.set(w.path, after);
  }
  store.commit(writes, pre);
}

function parseWrites(raw: unknown): Write[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 500) throw new StoreError('invalid-argument', 'bad writes');
  return raw.map((w: any) => {
    const p = checkPath(String(w?.path || ''), 'doc');
    if (w.kind === 'delete') return { kind: 'delete', path: p };
    const data = decode(w.data) as Data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new StoreError('invalid-argument', 'bad data');
    if (w.kind === 'update') return { kind: 'update', path: p, data };
    if (w.kind === 'set') return { kind: 'set', path: p, data, merge: !!w.merge };
    throw new StoreError('invalid-argument', 'bad write kind');
  });
}

class Connection {
  uid: string | null = null;
  subs = new Map<string, Sub>();
  alive = true;

  constructor(private ws: WebSocket, private store: Store) {}

  send(msg: unknown) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  async handle(msg: any) {
    const id = String(msg?.id ?? '');
    try {
      if (msg.t === 'ping') return this.send({ t: 'pong' });
      if (msg.t === 'auth') {
        const user = await userForToken(String(msg.token || ''));
        this.uid = user?.uid || null;
        return this.send({ t: 'auth', ok: !!user, uid: this.uid });
      }
      if (!this.uid) throw new StoreError('unauthenticated', 'sign in first');
      const uid = this.uid;
      switch (msg.t) {
        case 'get': {
          const d = readDoc(this.store, uid, checkPath(String(msg.path || ''), 'doc'));
          return this.send({ t: 'res', id, doc: d ? wire(d) : null });
        }
        case 'query':
          return this.send({ t: 'res', id, docs: readQuery(this.store, uid, checkQuery(msg.q)).map(wire) });
        case 'sub': {
          if (this.subs.size >= MAX_SUBS) throw new StoreError('invalid-argument', 'too many subscriptions');
          const sub: Sub = msg.q ? { q: checkQuery(msg.q), last: '' } : { path: checkPath(String(msg.path || ''), 'doc'), last: '' };
          this.subs.set(id, sub);
          return this.refresh(id, sub);
        }
        case 'unsub':
          this.subs.delete(id);
          return;
        case 'commit': {
          const pre = Array.isArray(msg.pre) ? msg.pre.map((p: any) => ({ path: checkPath(String(p.path), 'doc'), version: Number(p.version) || 0 })) : [];
          commitAs(this.store, uid, parseWrites(msg.writes), pre);
          return this.send({ t: 'res', id, ok: true });
        }
        default:
          throw new StoreError('invalid-argument', `unknown message ${msg.t}`);
      }
    } catch (err) {
      const code = err instanceof StoreError ? err.code : 'unavailable';
      if (!(err instanceof StoreError)) console.error('[live]', err);
      this.send({ t: 'err', id, code, message: (err as Error).message });
    }
  }

  /** Sends a subscription's current result if it changed; drops it (with an error) once access is gone. */
  refresh(id: string, sub: Sub) {
    const uid = this.uid!;
    let body: { doc?: WireDoc | null; docs?: WireDoc[] };
    try {
      if (sub.path) {
        const d = readDoc(this.store, uid, sub.path);
        body = { doc: d ? wire(d) : null };
      } else {
        body = { docs: readQuery(this.store, uid, sub.q!).map(wire) };
      }
    } catch (err) {
      this.subs.delete(id);
      const code = err instanceof StoreError ? err.code : 'unavailable';
      return this.send({ t: 'err', id, code, message: (err as Error).message });
    }
    const text = JSON.stringify(body);
    if (text === sub.last) return;
    sub.last = text;
    this.send({ t: 'snap', id, ...body });
  }

  onChanges(changes: Change[]) {
    if (!this.uid) return;
    // Partnerships and group membership decide access to other documents, so those changes refresh everything.
    const accessChanged = changes.some((c) => /^connection_requests\/[^/]+$|^chat_rooms\/[^/]+$/.test(c.path));
    for (const [id, sub] of this.subs) {
      const touched = sub.path ? changes.some((c) => c.path === sub.path) : changes.some((c) => inQueryScope(c.path, sub.q!));
      if (touched || accessChanged) this.refresh(id, sub);
    }
  }
}

export function attachLive(server: Server, store: Store = getStore()): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/api/live', maxPayload: MAX_MESSAGE });
  const conns = new Set<Connection>();
  store.onChange((changes) => {
    for (const c of conns) {
      try {
        c.onChanges(changes);
      } catch (err) {
        console.error('[live] refresh failed', err);
      }
    }
  });
  wss.on('connection', (ws) => {
    const conn = new Connection(ws, store);
    conns.add(conn);
    // Messages are handled in order, one at a time, so a commit and the reads after it stay in order.
    let chain = Promise.resolve();
    ws.on('message', (raw) => {
      let msg: unknown;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      chain = chain.then(() => conn.handle(msg));
    });
    ws.on('pong', () => (conn.alive = true));
    ws.on('close', () => conns.delete(conn));
    ws.on('error', () => conns.delete(conn));
  });
  // Drops connections that stopped answering (phones that lost the network without closing).
  const timer = setInterval(() => {
    for (const ws of wss.clients) {
      const conn = [...conns].find((c) => (c as any).ws === ws);
      if (conn && !conn.alive) {
        ws.terminate();
        continue;
      }
      if (conn) conn.alive = false;
      ws.ping();
    }
  }, 30_000);
  wss.on('close', () => clearInterval(timer));
  return wss;
}
