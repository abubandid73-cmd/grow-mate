import { describe, expect, it } from 'vitest';
import { CheckIn, ProofType } from '../types';
import {
  addDays,
  computeTrust,
  isOnTime,
  matchScore,
  streak,
  weekdayIndex,
  weekStart,
  TRUST_MAX,
} from './growth';

const ci = (date: string, proofType: ProofType = 'photo', minutes = 30): CheckIn => ({
  uid: 'u1',
  date,
  items: [{ title: 'Listening test', minutes, skill: 'Listening' }],
  plannedCount: 3,
  proofType,
  mood: 'good',
  createdAt: `${date}T12:00:00`,
});

const everyDay = [0, 1, 2, 3, 4, 5, 6];

describe('dates', () => {
  it('treats Monday as the first weekday', () => {
    expect(weekdayIndex('2026-12-07')).toBe(0);
    expect(weekdayIndex('2026-12-13')).toBe(6);
    expect(weekStart('2026-12-10')).toBe('2026-12-07');
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('isOnTime', () => {
  it('rejects backdated check-ins', () => {
    expect(isOnTime(ci('2026-12-08'))).toBe(true);
    expect(isOnTime({ ...ci('2026-12-05'), createdAt: '2026-12-08T09:00:00' })).toBe(false);
  });
});

describe('computeTrust', () => {
  it('starts everyone at 100', () => {
    const t = computeTrust([], { plannedWeekdays: everyDay, weeklyTargetMinutes: 0, trustSince: '2026-12-09' }, '2026-12-09');
    expect(t.score).toBe(100);
    expect(t.events).toHaveLength(0);
  });

  it('adds 1 per proven check-in and nothing for check-ins without proof', () => {
    const t = computeTrust(
      [ci('2026-12-08', 'audio'), ci('2026-12-09', 'none')],
      { plannedWeekdays: everyDay, weeklyTargetMinutes: 0, trustSince: '2026-12-08' },
      '2026-12-09'
    );
    expect(t.score).toBe(101);
  });

  it('takes 3 for each planned day without a check-in, but not for today', () => {
    const t = computeTrust(
      [],
      { plannedWeekdays: everyDay, weeklyTargetMinutes: 0, trustSince: '2026-12-07' },
      '2026-12-09'
    );
    expect(t.events.filter((e) => e.kind === 'missed_day')).toHaveLength(2);
    expect(t.score).toBe(94);
  });

  it('ignores unplanned days', () => {
    const t = computeTrust(
      [],
      { plannedWeekdays: [0, 2, 4], weeklyTargetMinutes: 0, trustSince: '2026-12-07' },
      '2026-12-09'
    );
    expect(t.events.map((e) => e.date)).toEqual(['2026-12-07']);
  });

  it('rewards a full week and a met weekly goal once the week ends', () => {
    const week = Array.from({ length: 7 }, (_, i) => ci(addDays('2026-11-30', i), 'none', 60));
    const t = computeTrust(
      week,
      { plannedWeekdays: everyDay, weeklyTargetMinutes: 300, trustSince: '2026-11-30' },
      '2026-12-07'
    );
    expect(t.events.map((e) => e.kind).sort()).toEqual(['full_week', 'weekly_goal']);
    expect(t.score).toBe(105);
  });

  it('never exceeds the cap', () => {
    const many = Array.from({ length: 80 }, (_, i) => ci(addDays('2026-09-01', i), 'audio', 60));
    const t = computeTrust(
      many,
      { plannedWeekdays: everyDay, weeklyTargetMinutes: 60, trustSince: '2026-09-01' },
      addDays('2026-09-01', 79)
    );
    expect(t.score).toBe(TRUST_MAX);
  });
});

describe('streak', () => {
  it('counts consecutive shared days ending yesterday when today is still open', () => {
    const me = new Set(['2026-12-06', '2026-12-07', '2026-12-08']);
    const partner = new Set(['2026-12-07', '2026-12-08', '2026-12-09']);
    expect(streak('2026-12-09', me, partner)).toBe(2);
    expect(streak('2026-12-09', partner)).toBe(3);
  });

  it('is 0 when yesterday was missed', () => {
    expect(streak('2026-12-09', new Set(['2026-12-07']))).toBe(0);
  });
});

describe('matchScore', () => {
  const base = {
    area: 'ielts' as const,
    levelFrom: '6.0',
    levelTo: '7.0',
    timeSlot: 'morning' as const,
    pace: 'medium' as const,
    plannedWeekdays: everyDay,
    weeklyTargetMinutes: 420,
    trustSince: '2026-12-01',
  };

  it('never matches different goal areas', () => {
    expect(matchScore({ growth: base }, { growth: { ...base, area: 'sport' } })).toBe(0);
  });

  it('scores an identical profile in the same city highest', () => {
    const me = { growth: base, location: 'Toshkent' };
    const twin = matchScore(me, { growth: base, location: 'Toshkent', trust: 100 });
    const far = matchScore(me, {
      growth: { ...base, levelFrom: '4.5', timeSlot: 'evening', pace: 'intense' },
      location: 'Samarqand',
      trust: 100,
    });
    expect(twin).toBe(90);
    expect(far).toBeLessThan(twin);
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-12-10T12:00:00').getTime();
  it('counts minutes, hours and days back', async () => {
    const { timeAgo } = await import('./format');
    expect(timeAgo('2026-12-10T11:59:40', 'uz', now)).toBe('Hozir');
    expect(timeAgo('2026-12-10T11:55:00', 'uz', now)).toBe('5 daqiqa oldin');
    expect(timeAgo('2026-12-10T09:00:00', 'en', now)).toBe('3 h ago');
    expect(timeAgo('2026-12-09T08:00:00', 'uz', now)).toBe('Kecha');
    expect(timeAgo('2026-12-01T08:00:00', 'uz', now)).toBe('1-dekabr');
  });
});

describe('trust a check-in gives', () => {
  it('is what the score really gets: 1 for proof, once a day, never past the top', async () => {
    const { trustGain, computeTrust, TRUST_MAX } = await import('./growth');
    expect(trustGain('none', false, 100)).toBe(0);
    expect(['screen', 'photo', 'audio'].map((p) => trustGain(p as any, false, 100))).toEqual([1, 1, 1]);
    expect(trustGain('audio', true, 100)).toBe(0);
    expect(trustGain('photo', false, TRUST_MAX)).toBe(0);
    const profile = { plannedWeekdays: [0, 1, 2, 3, 4, 5, 6], weeklyTargetMinutes: 0, trustSince: '2026-12-15' };
    const day = (proofType: string) => [{ uid: 'a', date: '2026-12-15', items: [], plannedCount: 1, proofType, mood: 'good', createdAt: '2026-12-15T10:00:00' }] as any;
    for (const proof of ['none', 'screen', 'photo', 'audio']) {
      expect(computeTrust(day(proof), profile, '2026-12-15').score - 100).toBe(trustGain(proof as any, false, 100));
    }
  });
});
