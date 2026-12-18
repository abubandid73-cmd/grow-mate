import { describe, expect, it } from 'vitest';
import { FieldValue, Store, StoreError, Timestamp } from './store';

const fresh = () => new Store(':memory:');

describe('store', () => {
  it('sets, merges, updates and deletes like Firestore', async () => {
    const db = fresh();
    const ref = db.collection('users').doc('a');
    await ref.set({ name: 'Aziz', growth: { area: 'ielts', level: 1 }, tags: ['x'] });
    await ref.set({ growth: { level: 2 } }, { merge: true });
    expect((await ref.get()).data()).toEqual({ name: 'Aziz', growth: { area: 'ielts', level: 2 }, tags: ['x'] });

    await ref.update({ 'growth.area': 'sat', tags: FieldValue.arrayUnion('x', 'y'), n: FieldValue.increment(2) });
    expect((await ref.get()).data()).toEqual({ name: 'Aziz', growth: { area: 'sat', level: 2 }, tags: ['x', 'y'], n: 2 });

    await ref.update({ tags: FieldValue.arrayRemove('x'), name: FieldValue.delete() });
    expect((await ref.get()).data()).toEqual({ growth: { area: 'sat', level: 2 }, tags: ['y'], n: 2 });

    await ref.set({ only: true });
    expect((await ref.get()).data()).toEqual({ only: true });

    await ref.delete();
    expect((await ref.get()).exists).toBe(false);
    await expect(ref.update({ a: 1 })).rejects.toMatchObject({ code: 'not-found' });
  });

  it('stores server timestamps as Timestamps', async () => {
    const db = fresh();
    const ref = db.doc('users/a/checkins/2026-12-18');
    await ref.set({ at: FieldValue.serverTimestamp() });
    const at = (await ref.get()).get('at');
    expect(at).toBeInstanceOf(Timestamp);
    expect(Math.abs(at.toMillis() - Date.now())).toBeLessThan(2000);
  });

  it('queries with where, orderBy and limits, and collection groups', async () => {
    const db = fresh();
    for (const [uid, date, mins] of [['a', '2026-12-01', 10], ['a', '2026-12-03', 30], ['b', '2026-12-02', 20], ['b', '2026-11-20', 5]] as const) {
      await db.doc(`users/${uid}/checkins/${date}`).set({ uid, date, mins });
    }
    const a = await db.collection('users/a/checkins').where('date', '>=', '2026-12-02').get();
    expect(a.docs.map((d) => d.id)).toEqual(['2026-12-03']);
    const group = await db.collectionGroup('checkins').where('date', '>=', '2026-12-01').orderBy('mins', 'desc').limit(2).get();
    expect(group.docs.map((d) => d.ref.path)).toEqual(['users/a/checkins/2026-12-03', 'users/b/checkins/2026-12-02']);
    const last = await db.collectionGroup('checkins').orderBy('date').limitToLast(1).get();
    expect(last.docs[0].id).toBe('2026-12-03');
    await db.doc('rooms/r').set({ memberIds: ['a', 'b'] });
    expect((await db.collection('rooms').where('memberIds', 'array-contains', 'b').get()).size).toBe(1);
    expect((await db.collection('rooms').where('memberIds', 'array-contains', 'c').get()).size).toBe(0);
  });

  it('lists documents that only hold subcollections, and collections', async () => {
    const db = fresh();
    await db.doc('users/a/private/state').set({ x: 1 });
    await db.doc('users/b').set({ y: 1 });
    expect((await db.collection('users').listDocuments()).map((r) => r.id)).toEqual(['a', 'b']);
    expect((await db.doc('users/a').listCollections()).map((c) => c.id)).toEqual(['private']);
    expect((await db.listCollections()).map((c) => c.id)).toEqual(['users']);
  });

  it('retries a transaction when what it read changed', async () => {
    const db = fresh();
    const ref = db.doc('counters/c');
    await ref.set({ n: 0 });
    let runs = 0;
    await db.runTransaction(async (tx) => {
      runs++;
      const n = (await tx.get(ref)).get('n');
      if (runs === 1) await ref.set({ n: 100 }); // someone else writes in between
      tx.set(ref, { n: n + 1 });
    });
    expect(runs).toBe(2);
    expect((await ref.get()).get('n')).toBe(101);
  });

  it('create fails when the document exists', async () => {
    const db = fresh();
    await db.doc('a/b').create({ x: 1 });
    await expect(db.doc('a/b').create({ x: 2 })).rejects.toBeInstanceOf(StoreError);
  });

  it('tells live listeners what changed', async () => {
    const db = fresh();
    const seen: string[][] = [];
    const stop = db.collectionGroup('checkins').onSnapshot((snap) => {
      seen.push(snap.docChanges().map((c) => `${c.type}:${c.doc.id}`));
    });
    await new Promise((r) => setTimeout(r, 0));
    await db.doc('users/a/checkins/d1').set({ x: 1 });
    await db.doc('users/a/checkins/d1').update({ x: 2 });
    await db.doc('users/a').set({ name: 'not a check-in' });
    await db.doc('users/a/checkins/d1').delete();
    stop();
    await db.doc('users/a/checkins/d2').set({ x: 1 });
    expect(seen).toEqual([[], ['added:d1'], ['modified:d1'], ['removed:d1']]);
  });

  it('keeps data in a file between restarts', async () => {
    const fs = await import('fs');
    const os = await import('os');
    const path = await import('path');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gm-store-')), 'x.db');
    const one = new Store(file);
    await one.doc('users/a').set({ at: Timestamp.fromMillis(1000), list: [1, 'a'] });
    one.close();
    const two = new Store(file);
    const snap = await two.doc('users/a').get();
    expect(snap.get('at').toMillis()).toBe(1000);
    expect(snap.get('list')).toEqual([1, 'a']);
    await two.doc('users/b').set({});
    expect(two.versionOf('users/b')).toBeGreaterThan(two.versionOf('users/a'));
    two.close();
  });
});
