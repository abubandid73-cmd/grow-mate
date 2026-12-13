import { describe, expect, it } from 'vitest';
import { dayBefore, dueDate, reminderText, ReminderDevice, runReminders } from './reminders';

const NOW = Date.parse('2026-12-13T15:00:00Z'); // 20:00 in Tashkent
const MIN = 60_000;
const phone = (extra: Partial<ReminderDevice> = {}): ReminderDevice => ({
  uid: 'me', token: 't1', reminderOn: true, reminderTime: '20:00', tzOffset: 300, lang: 'uz',
  updatedAt: '2026-12-12T10:00:00Z', ...extra,
});

/** Stand-in for the Admin Firestore with get, create and one-field equality queries. */
function fakeDb(docs: Record<string, Record<string, any>>) {
  const snap = (path: string) => ({ exists: path in docs, get: (k: string) => docs[path]?.[k] });
  return {
    doc: (path: string) => ({
      get: async () => snap(path),
      create: async (data: Record<string, any>) => {
        if (path in docs) throw Object.assign(new Error('exists'), { code: 6 });
        docs[path] = data;
      },
    }),
    collection: (name: string) => ({
      where: (field: string, _op: string, value: unknown) => ({
        get: async () => ({
          docs: Object.keys(docs).filter((p) => p.startsWith(`${name}/`) && docs[p][field] === value).map(snap),
        }),
      }),
    }),
  } as any;
}

function sender() {
  const sent: { tokens: string[]; title: string; body: string; screen: string }[] = [];
  const send = async (_db: any, _uid: string, tokens: string[], c: any) => {
    sent.push({ tokens, ...c });
    return tokens.length;
  };
  return { sent, send };
}

describe('dueDate', () => {
  it('is due from the chosen local time, for half an hour', () => {
    expect(dueDate(phone(), NOW - MIN)).toBeNull();
    expect(dueDate(phone(), NOW)).toBe('2026-12-13');
    expect(dueDate(phone(), NOW + 29 * MIN)).toBe('2026-12-13');
    expect(dueDate(phone(), NOW + 30 * MIN)).toBeNull();
  });

  it('uses the local date of the phone, not the UTC one', () => {
    expect(dueDate(phone({ reminderTime: '20:00', tzOffset: -300 }), Date.parse('2026-12-14T01:00:00Z'))).toBe('2026-12-13');
  });

  it('skips phones that are off, old, idle or broken', () => {
    expect(dueDate(phone({ reminderOn: false }), NOW)).toBeNull();
    expect(dueDate({ uid: 'me', token: 't', updatedAt: '2026-12-12T10:00:00Z' }, NOW)).toBeNull();
    expect(dueDate(phone({ updatedAt: '2026-11-01T10:00:00Z' }), NOW)).toBeNull();
    expect(dueDate(phone({ reminderTime: '99:99' }), NOW)).toBeNull();
  });
});

describe('runReminders', () => {
  it('reminds once a day, even after a restart', async () => {
    const db = fakeDb({});
    const { sent, send } = sender();
    const handled = new Set<string>();
    expect(await runReminders(db, [phone()], NOW, handled, send)).toBe(1);
    expect(await runReminders(db, [phone()], NOW + MIN, handled, send)).toBe(0);
    expect(await runReminders(db, [phone()], NOW + 2 * MIN, new Set(), send)).toBe(0);
    expect(sent).toHaveLength(1);
    expect(sent[0].screen).toBe('checkin');
  });

  it('leaves people who checked in alone', async () => {
    const { sent, send } = sender();
    await runReminders(fakeDb({ 'users/me/checkins/2026-12-13': {} }), [phone()], NOW, new Set(), send);
    expect(sent).toHaveLength(0);
  });

  it('names a partner who checked in, but not a former one', async () => {
    const docs = (status: string) => ({
      'connection_requests/r1': { fromUid: 'bek', toUid: 'me', status },
      'users/bek': { name: 'Bek Aliyev' },
      'users/bek/checkins/2026-12-13': {},
    });
    const a = sender();
    await runReminders(fakeDb(docs('accepted')), [phone()], NOW, new Set(), a.send);
    expect(a.sent[0].body).toContain('Bek ');
    const b = sender();
    await runReminders(fakeDb(docs('ended')), [phone()], NOW, new Set(), b.send);
    expect(b.sent[0].body).not.toContain('Bek');
  });

  it('sends only to the phones that are due, each in its language', async () => {
    const { sent, send } = sender();
    const phones = [phone(), phone({ token: 't2', lang: 'ru' }), phone({ token: 't3', reminderOn: false })];
    await runReminders(fakeDb({}), phones, NOW, new Set(), send);
    expect(sent.map((s) => s.tokens)).toEqual([['t1'], ['t2']]);
    expect(sent[1].title).toContain('Сегодня');
  });

  it('one failing person does not stop the others, and is retried', async () => {
    const db = fakeDb({});
    const doc = db.doc;
    let broken = true;
    db.doc = (p: string) => {
      if (broken && p.startsWith('users/bad/')) throw new Error('network');
      return doc(p);
    };
    const { sent, send } = sender();
    const handled = new Set<string>();
    const phones = [phone({ uid: 'bad', token: 'b' }), phone()];
    expect(await runReminders(db, phones, NOW, handled, send)).toBe(1);
    broken = false;
    expect(await runReminders(db, phones, NOW + MIN, handled, send)).toBe(1);
    expect(sent.map((s) => s.tokens[0])).toEqual(['t1', 'b']);
  });
});

describe('texts', () => {
  it('mentions the streak only when there is one', () => {
    expect(reminderText('uz', '', true).body).toContain('uzilib');
    expect(reminderText('uz', '', false).body).not.toContain('uzilib');
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
  });
});
