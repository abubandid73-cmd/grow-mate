// The app's database connection end to end: the real client (src/services/db.ts) over a real WebSocket to
// server/live.ts, plus the rules that were firestore.rules (cases from scripts/e2e/rules.test.cjs).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import http from 'http';
import { WebSocket as WsWebSocket } from 'ws';
import { Store, useStore, FieldValue } from './store';
import { attachLive, commitAs } from './live';
import { createSession } from './auth';
import { canRead } from './rules';
import type { Write } from '../src/shared/docstore';

(globalThis as any).WebSocket = WsWebSocket;

const store = useStore(new Store(':memory:'));
let server: http.Server;
let wss: ReturnType<typeof attachLive>;
let client: typeof import('../src/services/db');

const A = 'alice';
const B = 'bob';
const C = 'carol';
const X = 'xavier';
const now = new Date().toISOString();

const allowed = (uid: string, writes: Write[]) => {
  try {
    commitAs(store, uid, writes, []);
    return true;
  } catch (err: any) {
    if (err.code !== 'permission-denied') throw err;
    return false;
  }
};
const set = (path: string, data: any, merge = false): Write => ({ kind: 'set', path, data, merge });
const update = (path: string, data: any): Write => ({ kind: 'update', path, data });
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));

beforeAll(async () => {
  const app = express();
  server = http.createServer(app);
  wss = attachLive(server, store);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as any).port;
  client = await import('../src/services/db');
  client.configureDb(`http://127.0.0.1:${port}`);
  client.setDbSession(await createSession(A, 'test'));
});

afterAll(() => {
  client.setDbSession(null);
  server.close();
});

describe('rules', () => {
  it('private account data is the owner\'s only', () => {
    const state = { sections: { tasks: '[]' }, updatedAt: now };
    expect(allowed(A, [set(`users/${A}/private/state`, state)])).toBe(true);
    expect(canRead(store, A, 'get', `users/${A}/private/state`, state)).toBe(true);
    expect(canRead(store, B, 'get', `users/${A}/private/state`, state)).toBe(false);
    expect(allowed(B, [set(`users/${A}/private/state`, state)])).toBe(false);
    expect(allowed(A, [set(`users/${A}/private/more`, state)])).toBe(false);
    expect(allowed(A, [set(`users/${A}/private/state`, { ...state, x: 1 })])).toBe(false);
  });

  it('partner groups', () => {
    const G = 'grp__t1';
    const group = { roomId: G, kind: 'group', name: 'IELTS', ownerId: A, memberIds: [A, B, C], memberNames: {}, createdAt: now, lastMessage: '', lastAuthorId: 'system', updatedAt: now };
    expect(allowed(A, [set(`chat_rooms/${G}`, group)])).toBe(true);
    expect(allowed(X, [set('chat_rooms/grp__t2', { ...group, roomId: 'grp__t2', ownerId: A, memberIds: [A, X] })])).toBe(false);
    expect(allowed(X, [set('chat_rooms/grp__t3', { ...group, roomId: 'grp__t3', ownerId: X, memberIds: [A, B] })])).toBe(false);
    expect(allowed(X, [set('chat_rooms/grp__t4', { ...group, roomId: 'grp__t4', ownerId: X, memberIds: [X] })])).toBe(false);
    expect(allowed(X, [set('chat_rooms/grp__t5', { ...group, roomId: 'grp__t5', ownerId: X, memberIds: [X, A], admin: true })])).toBe(false);
    const room = store.read(`chat_rooms/${G}`)!.data;
    expect(canRead(store, B, 'get', `chat_rooms/${G}`, room)).toBe(true);
    expect(canRead(store, X, 'get', `chat_rooms/${G}`, room)).toBe(false);
    expect(canRead(store, X, 'list', `chat_rooms/${G}`, room)).toBe(false);

    const msg = (id: string, by: string) => ({ id, authorId: by, authorName: by, text: 'salom', createdAt: now });
    expect(allowed(B, [set(`chat_rooms/${G}/messages/m1`, msg('m1', B))])).toBe(true);
    expect(allowed(X, [set(`chat_rooms/${G}/messages/m2`, msg('m2', X))])).toBe(false);
    expect(allowed(B, [set(`chat_rooms/${G}`, { lastMessage: 'hi', lastAuthorId: B, updatedAt: now, roomId: G }, true)])).toBe(true);
    expect(allowed(B, [update(`chat_rooms/${G}`, { memberIds: [A, B, C, X] })])).toBe(false);
    expect(allowed(B, [update(`chat_rooms/${G}`, { name: 'hack' })])).toBe(false);
    expect(allowed(B, [set(`chat_rooms/${G}`, { lastAuthorId: C }, true)])).toBe(false);
    expect(allowed(B, [update(`chat_rooms/${G}`, { memberIds: FieldValue.arrayRemove(C) })])).toBe(false);
    expect(allowed(C, [update(`chat_rooms/${G}`, { memberIds: FieldValue.arrayRemove(C) })])).toBe(true);
    expect(canRead(store, C, 'list', `chat_rooms/${G}/messages/m1`, null)).toBe(false);
  });

  it('direct messages and open goal groups', () => {
    const DM = `dm__${A}__${B}`;
    const msg = (id: string, by: string) => ({ id, authorId: by, authorName: by, text: 'salom', createdAt: now });
    expect(allowed(A, [set(`chat_rooms/${DM}/messages/d1`, msg('d1', A))])).toBe(true);
    expect(allowed(A, [set(`chat_rooms/${DM}`, { roomId: DM, lastMessage: 'salom', lastAuthorId: A, updatedAt: now }, true)])).toBe(true);
    expect(canRead(store, B, 'get', `chat_rooms/${DM}`, null)).toBe(true);
    expect(canRead(store, X, 'get', `chat_rooms/${DM}`, null)).toBe(false);
    expect(canRead(store, X, 'list', `chat_rooms/${DM}/messages/d1`, null)).toBe(false);
    expect(allowed(X, [set(`chat_rooms/post_group__p1/messages/g1`, msg('g1', X))])).toBe(true);
    expect(allowed(A, [set(`chat_rooms/${DM}/messages/d2`, { ...msg('d2', B) })])).toBe(false);
  });

  it('invites', () => {
    const invite = { uid: A, createdAt: now };
    expect(allowed(A, [set('invites/ABCD2345', invite)])).toBe(true);
    expect(canRead(store, X, 'get', 'invites/ABCD2345', invite)).toBe(true);
    expect(canRead(store, X, 'list', 'invites/ABCD2345', invite)).toBe(false);
    expect(allowed(X, [set('invites/ABCD2345', { uid: X, createdAt: now })])).toBe(false);
    expect(allowed(X, [set('invites/ABCD2346', invite)])).toBe(false);
    expect(allowed(A, [set('invites/abc', invite)])).toBe(false);
  });

  it('phones (devices)', () => {
    const save = (extra: any) => allowed(A, [set(`users/${A}/devices/tok1`, { token: 'tok1', platform: 'android', updatedAt: now, ...extra })]);
    expect(save({})).toBe(true);
    expect(save({ reminderOn: true, reminderTime: '21:30', tzOffset: 300, lang: 'ru' })).toBe(true);
    expect(save({ reminderTime: '25:00' })).toBe(false);
    expect(save({ lang: 'xx' })).toBe(false);
    expect(save({ admin: true })).toBe(false);
    expect(allowed(B, [set(`users/${A}/devices/tok1`, { token: 'tok1', platform: 'android', updatedAt: now })])).toBe(false);
  });

  it('partnerships decide who sees check-ins, and who may verify', () => {
    const req = `req__${A}__${B}`;
    const checkin = { uid: A, date: '2026-12-18', items: [], plannedCount: 1, proofType: 'photo', mood: 'good', createdAt: now, serverCreatedAt: FieldValue.serverTimestamp() };
    expect(allowed(A, [set(`users/${A}/checkins/2026-12-18`, checkin)])).toBe(true);
    expect(allowed(A, [set(`users/${A}/checkins/2026-12-17`, { ...checkin, date: '2026-12-17', serverCreatedAt: new Date() })])).toBe(false);
    expect(allowed(A, [set(`users/${A}/checkins/2026-12-16`, { ...checkin, date: '2026-12-16', verifiedBy: A })])).toBe(false);
    expect(canRead(store, B, 'get', `users/${A}/checkins/2026-12-18`, null)).toBe(false);

    expect(allowed(B, [set(`connection_requests/${req}`, { fromUid: B, toUid: A, status: 'pending' })])).toBe(true);
    expect(allowed(B, [set(`connection_requests/${req}`, { fromUid: B, toUid: A, status: 'accepted' })])).toBe(false);
    expect(allowed(A, [set(`connection_requests/${req}`, { fromUid: B, toUid: A, status: 'accepted' })])).toBe(true);
    expect(canRead(store, B, 'get', `users/${A}/checkins/2026-12-18`, null)).toBe(true);
    expect(canRead(store, X, 'get', `users/${A}/checkins/2026-12-18`, null)).toBe(false);

    expect(allowed(B, [update(`users/${A}/checkins/2026-12-18`, { verifiedBy: B, verifiedAt: now })])).toBe(true);
    expect(allowed(X, [update(`users/${A}/checkins/2026-12-18`, { verifiedBy: X, verifiedAt: now })])).toBe(false);
    expect(allowed(A, [update(`users/${A}/checkins/2026-12-18`, { verifiedBy: A })])).toBe(false);
    // B's confirmation above is stored; only the owner may take it away, and only away.
    expect(allowed(X, [update(`users/${A}/checkins/2026-12-18`, { verifiedBy: FieldValue.delete(), verifiedAt: FieldValue.delete() })])).toBe(false);
    expect(allowed(A, [update(`users/${A}/checkins/2026-12-18`, { verifiedAt: 'later' })])).toBe(false);
    expect(allowed(A, [update(`users/${A}/checkins/2026-12-18`, { verifiedBy: FieldValue.delete(), verifiedAt: FieldValue.delete() })])).toBe(true);
    expect(allowed(A, [{ kind: 'delete', path: `users/${A}/checkins/2026-12-18` }])).toBe(false);
  });

  it('nobody reads or writes server-only collections', () => {
    expect(canRead(store, A, 'get', '_sessions/x', { uid: A })).toBe(false);
    expect(allowed(A, [set('_identities/google:1', { uid: A })])).toBe(false);
    expect(allowed(A, [set('challenges/c1', { title: 'x' })])).toBe(false);
  });
});

describe('the app client', () => {
  it('writes, reads and listens, seeing its own write before the server answers', async () => {
    const { doc, setDoc, getDoc, onSnapshot, updateDoc, db, arrayUnion } = client;
    const ref = doc(db, 'users', A);
    const seen: any[] = [];
    const stop = onSnapshot(ref, (snap) => seen.push({ name: snap.get('name'), pending: snap.metadata.hasPendingWrites }));
    await wait(100);
    const write = setDoc(ref, { uid: A, name: 'Alice', tags: [] });
    // Shown at once, before the answer (which can come quickly: the server runs in this process).
    expect(seen.at(-1)).toEqual({ name: 'Alice', pending: true });
    await write;
    await wait(100);
    expect(seen.at(-1)).toEqual({ name: 'Alice', pending: false });
    await updateDoc(ref, { tags: arrayUnion('ielts') });
    expect((await getDoc(ref)).data()).toEqual({ uid: A, name: 'Alice', tags: ['ielts'] });
    stop();
  });

  it('refuses what the rules refuse', async () => {
    const { doc, setDoc, getDoc, db } = client;
    await expect(setDoc(doc(db, 'users', B), { uid: B, name: 'not me' })).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(getDoc(doc(db, 'users', B, 'private', 'state'))).rejects.toMatchObject({ code: 'permission-denied' });
  });

  it('live queries follow other people\'s writes and access changes', async () => {
    const { collection, query, where, onSnapshot, db } = client;
    store.commit([{ kind: 'set', path: `users/${C}/checkins/2026-12-18`, data: { uid: C, date: '2026-12-18' } }]);
    let ids: string[] = ['?'];
    let error: any = null;
    const stop = onSnapshot(
      query(collection(db, 'users', C, 'checkins'), where('date', '>=', '2026-12-01')),
      (snap) => (ids = snap.docs.map((d) => d.id)),
      (err) => (error = err)
    );
    await wait(100);
    // Not partners: nothing to see (Firestore refused the whole listener; we leave the documents out).
    expect(ids).toEqual([]);

    store.commit([{ kind: 'set', path: `connection_requests/req__${A}__${C}`, data: { fromUid: A, toUid: C, status: 'accepted' } }]);
    await wait(100);
    expect(error).toBeNull();
    expect(ids).toEqual(['2026-12-18']);
    store.commit([{ kind: 'set', path: `users/${C}/checkins/2026-12-19`, data: { uid: C, date: '2026-12-19' } }]);
    await wait(100);
    expect(ids).toEqual(['2026-12-18', '2026-12-19']);
    store.commit([{ kind: 'update', path: `connection_requests/req__${A}__${C}`, data: { status: 'ended' } }]);
    await wait(100);
    expect(ids).toEqual([]);
    expect(error).toBeNull();
    stop();
  });

  it('runs transactions and retries them after a conflict', async () => {
    const { doc, runTransaction, db, setDoc } = client;
    const ref = doc(db, 'users', A, 'private', 'state');
    await setDoc(ref, { sections: { n: '0' }, updatedAt: now });
    let runs = 0;
    await runTransaction(db, async (tx) => {
      runs++;
      const n = Number((await tx.get(ref)).get('sections.n'));
      if (runs === 1) store.commit([{ kind: 'set', path: ref.path, data: { sections: { n: '10' }, updatedAt: now } }]);
      tx.set(ref, { sections: { n: String(n + 1) }, updatedAt: now });
    });
    expect(runs).toBe(2);
    expect(store.read(ref.path)!.data.sections).toEqual({ n: '11' });
  });

  it('keeps writes made offline and sends them after reconnecting', async () => {
    const { doc, setDoc, db } = client;
    const port = (server.address() as any).port;
    // Drop every connection, and refuse new ones for a moment.
    wss.close();
    for (const ws of wss.clients) ws.terminate();
    server.close();
    const p = setDoc(doc(db, 'users', A, 'checkins', '2026-12-20'), {
      uid: A, date: '2026-12-20', items: [], plannedCount: 0, proofType: 'none', mood: 'ok', createdAt: now, serverCreatedAt: client.serverTimestamp(),
    });
    await wait(200);
    expect(store.read(`users/${A}/checkins/2026-12-20`)).toBeNull();
    server = http.createServer(express());
    wss = attachLive(server, store);
    await new Promise<void>((r) => server.listen(port, '127.0.0.1', r));
    client.wakeDb();
    await p;
    expect(store.read(`users/${A}/checkins/2026-12-20`)?.data.uid).toBe(A);
  }, 20_000);
});
