import { describe, expect, it } from 'vitest';
import { pairRequestId, resolveEvent } from './push';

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
    expect('content' in ok && ok.content.body).toContain('Aziz');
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
    expect('content' in msg && msg.content.body).toBe('salom');
    expect(await resolveEvent(db, A, 'message', B, { messageId: 'm2' })).toEqual({ error: 'NO_SUCH_MESSAGE' });
  });

  it('rejects pushing to yourself', async () => {
    expect(await resolveEvent(fakeDb(users), A, 'request', A, {})).toEqual({ error: 'BAD_TARGET' });
  });
});
