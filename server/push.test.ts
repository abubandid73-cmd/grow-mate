import { describe, expect, it } from 'vitest';
import { pairRequestId, pruneInboxes, pushToUser, readInbox, resolveEvent, resolveGroupMessage } from './push';
import { Store } from './store';

/** Minimal stand-in for the Admin Firestore: only `doc(path).get()`. */
function fakeDb(docs: Record<string, Record<string, unknown>>) {
  return {
    doc(path: string) {
      return {
        async get() {
          const data = docs[path];
          return { exists: Boolean(data), data: () => data, get: (k: string) => data?.[k] };
        },
      };
    },
  } as any;
}

const A = 'aaa';
const B = 'bbb';
const req = `connection_requests/${pairRequestId(A, B)}`;
const users = { [`users/${A}`]: { name: 'Aziz Nur' }, [`users/${B}`]: { name: 'Bek' } };

describe('resolveEvent', () => {
  it('pushes a pending request only from its real sender', async () => {
    const db = fakeDb({ ...users, [req]: { status: 'pending', fromUid: A, toUid: B, createdAt: 't1' } });
    const ok = await resolveEvent(db, A, 'request', B, {});
    expect('content' in ok && ok.content.text.uz.body).toContain('Aziz');
    expect(await resolveEvent(db, B, 'request', A, {})).toEqual({ error: 'NO_SUCH_REQUEST' });
  });

  it('announces acceptance only by the recipient of an accepted request', async () => {
    const db = fakeDb({ ...users, [req]: { status: 'accepted', fromUid: A, toUid: B, updatedAt: 't2' } });
    expect('content' in (await resolveEvent(db, B, 'accepted', A, {}))).toBe(true);
    expect(await resolveEvent(db, A, 'accepted', B, {})).toEqual({ error: 'NOT_ACCEPTED_BY_YOU' });
  });

  it('refuses check-ins and messages between non-partners', async () => {
    const db = fakeDb({ ...users, [req]: { status: 'pending', fromUid: A, toUid: B } });
    expect(await resolveEvent(db, A, 'checkin', B, { date: '2026-12-10' })).toEqual({ error: 'NOT_PARTNERS' });
    expect(await resolveEvent(db, A, 'message', B, { messageId: 'm1' })).toEqual({ error: 'NOT_PARTNERS' });
  });

  it('needs the check-in and the message to exist and be yours', async () => {
    const db = fakeDb({
      ...users,
      [req]: { status: 'accepted', fromUid: A, toUid: B },
      [`users/${A}/checkins/2026-12-10`]: { uid: A },
      [`chat_rooms/dm__${A}__${B}/messages/m1`]: { authorId: A, text: 'salom' },
      [`chat_rooms/dm__${A}__${B}/messages/m2`]: { authorId: B, text: 'hey' },
    });
    expect('content' in (await resolveEvent(db, A, 'checkin', B, { date: '2026-12-10' }))).toBe(true);
    expect(await resolveEvent(db, A, 'checkin', B, { date: '2026-12-09' })).toEqual({ error: 'NO_SUCH_CHECKIN' });
    const msg = await resolveEvent(db, A, 'message', B, { messageId: 'm1' });
    expect('content' in msg && msg.content.text.ru.body).toBe('salom');
    expect(await resolveEvent(db, A, 'message', B, { messageId: 'm2' })).toEqual({ error: 'NO_SUCH_MESSAGE' });
  });

  it('rejects pushing to yourself', async () => {
    expect(await resolveEvent(fakeDb(users), A, 'request', A, {})).toEqual({ error: 'BAD_TARGET' });
  });
});

describe('push targets', () => {
  it('opens the sender\'s chat when a message or check-in push is tapped', async () => {
    const db = fakeDb({
      ...users,
      [req]: { status: 'accepted', fromUid: A, toUid: B },
      [`users/${A}/checkins/2026-12-10`]: { uid: A },
      [`chat_rooms/dm__${A}__${B}/messages/m1`]: { authorId: A, text: 'salom' },
    });
    const msg = await resolveEvent(db, A, 'message', B, { messageId: 'm1' });
    expect('content' in msg && msg.content.thread).toBe(A);
    const checkin = await resolveEvent(db, A, 'checkin', B, { date: '2026-12-10' });
    expect('content' in checkin && checkin.content.thread).toBe(A);
  });
});

describe('resolveGroupMessage', () => {
  const C = 'ccc';
  const room = 'grp__abc123';
  const db = fakeDb({
    ...users,
    [`chat_rooms/${room}`]: { name: 'Ingliz', memberIds: [A, B, C] },
    [`chat_rooms/${room}/messages/m1`]: { authorId: A, text: 'salom hammaga' },
    [`chat_rooms/${room}/messages/m2`]: { authorId: B, text: 'hey' },
  });

  it('pushes a member\'s own message to every other member', async () => {
    const ev = await resolveGroupMessage(db, A, room, 'm1');
    expect('to' in ev && ev.to).toEqual([B, C]);
    expect('content' in ev && ev.content).toMatchObject({ text: { uz: { title: 'Ingliz', body: 'Aziz: salom hammaga' } }, thread: room });
  });

  it('refuses outsiders, other people\'s messages and bad room ids', async () => {
    expect(await resolveGroupMessage(db, 'zzz', room, 'm1')).toEqual({ error: 'NOT_A_MEMBER' });
    expect(await resolveGroupMessage(db, A, room, 'm2')).toEqual({ error: 'NO_SUCH_MESSAGE' });
    expect(await resolveGroupMessage(db, A, 'dm__aaa__bbb', 'm1')).toEqual({ error: 'BAD_ROOM' });
    expect(await resolveGroupMessage(db, A, 'grp__x/../y', 'm1')).toEqual({ error: 'BAD_ROOM' });
  });
});

describe('push languages', () => {
  it('says each event in Uzbek, Russian and English, with the name', async () => {
    const pending = fakeDb({ ...users, [req]: { status: 'pending', fromUid: A, toUid: B } });
    const accepted = fakeDb({ ...users, [req]: { status: 'accepted', fromUid: B, toUid: A }, [`users/${A}/checkins/2026-12-10`]: { uid: A } });
    for (const ev of [
      await resolveEvent(pending, A, 'request', B, {}),
      await resolveEvent(accepted, A, 'accepted', B, {}),
      await resolveEvent(accepted, A, 'checkin', B, { date: '2026-12-10' }),
    ]) {
      if (!('content' in ev)) throw new Error(ev.error);
      const { uz, ru, en } = ev.content.text;
      expect(new Set([uz.title, ru.title, en.title]).size).toBe(3);
      for (const t of [uz, ru, en]) expect(t.body).toContain('Aziz');
      expect(ru.body).toMatch(/[а-я]/);
    }
  });

  it('leaves notifications in the inbox, in each phone\'s language, and prunes old ones', async () => {
    const db = new Store(':memory:');
    const text = { uz: { title: 'Salom', body: 'u' }, ru: { title: 'Привет', body: 'r' }, en: { title: 'Hi', body: 'e' } };
    await pushToUser(db, A, { text, screen: 'chat', thread: B });
    const [item] = await readInbox(db, A, 0, 'ru');
    expect(item).toMatchObject({ title: 'Привет', body: 'r', screen: 'chat', thread: B });
    expect(await readInbox(db, A, item.at, 'ru')).toEqual([]);
    expect(await readInbox(db, B, 0, 'uz')).toEqual([]);
    expect(await pruneInboxes(db, Date.now() + 4 * 24 * 3600_000)).toBe(1);
    expect(await readInbox(db, A, 0, 'uz')).toEqual([]);
  });
});
