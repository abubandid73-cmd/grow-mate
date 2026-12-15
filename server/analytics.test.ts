import { describe, expect, it } from 'vitest';
import { cleanEvents, computeStats, statsMessage, StatsInput } from './analytics';

// 2026-12-15 12:00 in Tashkent.
const NOW = Date.parse('2026-12-15T07:00:00Z');
const at = (day: string, hour = 12) => Date.parse(`${day}T${String(hour - 5).padStart(2, '0')}:00:00Z`);

const base = (over: Partial<StatsInput> = {}): StatsInput => ({
  now: NOW,
  users: [],
  checkins: [],
  requests: [],
  activeDays: {},
  lastSeen: {},
  events: [],
  ...over,
});

describe('cleanEvents', () => {
  it('keeps known events and safe props only', () => {
    const out = cleanEvents(
      [
        { name: 'checkin', at: '2026-12-15T06:00:00Z', props: { proof: 'photo', first: true, title: 'My secret goal' } },
        { name: 'hack', at: '2026-12-15T06:00:00Z' },
        { name: 'request_sent', props: { source: 'has spaces and is long' } },
        null,
      ],
      NOW
    );
    expect(out.map((e) => e.name)).toEqual(['checkin', 'request_sent']);
    expect(out[0].props).toEqual({ proof: 'photo', first: true });
    expect(out[0].day).toBe('2026-12-15');
    expect(out[1].props).toEqual({});
  });

  it('puts future times at now, drops events older than two weeks and caps the batch', () => {
    const out = cleanEvents(
      [
        { name: 'app_open', at: '2030-01-01T00:00:00Z' },
        { name: 'app_open', at: '2026-11-01T00:00:00Z' },
      ],
      NOW
    );
    expect(out).toHaveLength(1);
    expect(out[0].at).toBe(new Date(NOW).toISOString());
    expect(cleanEvents(Array(80).fill({ name: 'app_open' }), NOW)).toHaveLength(50);
    expect(cleanEvents('nope', NOW)).toEqual([]);
  });

  it('dates by Tashkent time', () => {
    // 20:30 UTC on the 14th is 01:30 on the 15th in Tashkent.
    expect(cleanEvents([{ name: 'app_open', at: '2026-12-14T20:30:00Z' }], NOW)[0].day).toBe('2026-12-15');
  });
});

describe('computeStats', () => {
  it('counts users, activity, check-ins and live pairs', () => {
    const s = computeStats(
      base({
        users: [
          { uid: 'a', createdAt: at('2026-12-01') },
          { uid: 'b', createdAt: at('2026-12-10') },
          { uid: 'c', createdAt: at('2026-12-15') },
          { uid: 'd', createdAt: at('2026-12-14') },
        ],
        checkins: [
          { uid: 'a', date: '2026-12-15', proof: true, verified: true },
          { uid: 'a', date: '2026-12-14', proof: false, verified: false },
          { uid: 'a', date: '2026-12-13', proof: false, verified: false },
          { uid: 'b', date: '2026-12-12', proof: true, verified: false },
          { uid: 'gone', date: '2026-12-15', proof: true, verified: false },
        ],
        requests: [
          { fromUid: 'a', toUid: 'b', status: 'accepted', createdAt: at('2026-12-10') },
          { fromUid: 'c', toUid: 'd', status: 'pending', createdAt: at('2026-12-15', 10) },
          { fromUid: 'd', toUid: 'a', status: 'rejected', createdAt: at('2026-12-14', 9) },
          { fromUid: 'a', toUid: 'gone', status: 'accepted', createdAt: at('2026-12-10') },
        ],
        lastSeen: { d: at('2026-12-15', 8) },
      })
    );
    expect(s.users).toEqual({ total: 4, today: 1, week: 3, prevWeek: 0 }); // a (1 Dec) is before 2-8 Dec
    expect(s.active).toEqual({ today: 3, week: 4, month: 4 });
    expect(s.checkins.today).toBe(1);
    expect(s.checkins.week).toBe(4);
    expect(s.checkins.weekPeople).toBe(2);
    expect(s.checkins.withProof).toEqual({ n: 2, of: 4 });
    expect(s.checkins.verified).toEqual({ n: 1, of: 4 });
    expect(s.partners.pairs).toBe(1); // the deleted account's pair does not count
    expect(s.partners.livePairs).toBe(1);
    expect(s.partners.pending).toBe(1);
    expect(s.partners.sentWeek).toBe(3);
    // Requests 1-30 days old: a-b accepted, d-a rejected (c-d is too new).
    expect(s.partners.accepted).toEqual({ n: 1, of: 2 });
    expect(s.funnel).toEqual({ signedUp: 4, looked: 4, partnered: 2, checkedIn: 2, habit: 1 });
    expect(s.days.at(-1)).toEqual({ day: '2026-12-15', newUsers: 1, active: 3, checkins: 1 });
  });

  it('measures coming back after signup', () => {
    const s = computeStats(
      base({
        users: [
          { uid: 'old', createdAt: at('2026-11-01') },
          { uid: 'week', createdAt: at('2026-12-05') },
          { uid: 'new', createdAt: at('2026-12-14') },
        ],
        activeDays: {
          old: ['2026-11-02', '2026-12-10'],
          week: ['2026-12-06'],
        },
      })
    );
    // D1 needs the next day to be over: "new" signed up yesterday and is not counted yet.
    expect(s.retention.d1).toEqual({ n: 2, of: 2 });
    expect(s.retention.d7).toEqual({ n: 1, of: 2 });
    expect(s.retention.d30).toEqual({ n: 1, of: 1 });
  });

  it('works with no data at all', () => {
    const s = computeStats(base());
    expect(s.users.total).toBe(0);
    const text = statsMessage(s);
    expect(text).toContain('Foydalanuvchilar: <b>0</b>');
    expect(text).toContain('—');
  });
});

describe('statsMessage', () => {
  it('fits in one Telegram message and names the main number', () => {
    const s = computeStats(
      base({
        users: Array.from({ length: 300 }, (_, i) => ({ uid: `u${i}`, createdAt: at('2026-12-01') })),
        events: [
          { name: 'checkin', day: '2026-12-15' },
          { name: 'ai_plan', day: '2026-12-14' },
          { name: 'app_open', day: '2026-12-01' },
        ],
      })
    );
    const text = statsMessage(s);
    expect(text.length).toBeLessThan(4096);
    expect(text).toContain('tirik juftliklar');
    expect(text).toContain('check-in 1');
    expect(text).toContain('AI reja 1');
    expect(text).not.toContain('ilova ochildi'); // older than 7 days
  });
});
