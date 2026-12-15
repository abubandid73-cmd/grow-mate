import { canonicalRegion } from './regions';
import { CheckIn, GrowthProfile, Pace, ProofType, TrustEvent } from '../types';

export const TRUST_START = 100;
export const TRUST_MAX = 150;

/**
 * What a check-in adds to the trust score: one point for a day with proof, once a day, up to the
 * maximum. Shown before sending, so the screen never promises more than the score gets.
 */
export function trustGain(proof: ProofType, earlierProofToday: boolean, score: number): number {
  return proof !== 'none' && !earlierProofToday && score < TRUST_MAX ? TRUST_RULES.proof : 0;
}
export const TRUST_RULES = {
  proof: 1,
  full_week: 3,
  weekly_goal: 2,
  missed_day: -3,
} as const;

export const MATCH_REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_HISTORY_DAYS = 366;

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
}

/** 0 = Monday … 6 = Sunday */
export function weekdayIndex(key: string): number {
  return (parseKey(key).getDay() + 6) % 7;
}

export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

export function weekDays(key: string): string[] {
  const start = weekStart(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** A check-in only counts when it was created on the day it claims; backdated ones are ignored. */
export function isOnTime(c: CheckIn): boolean {
  const created = new Date(c.createdAt);
  return !Number.isNaN(created.getTime()) && toDateKey(created) === c.date;
}

export function checkInMinutes(c: CheckIn): number {
  return c.items.reduce((sum, it) => sum + Math.max(0, it.minutes || 0), 0);
}

function byDate(checkIns: CheckIn[]): Map<string, CheckIn> {
  const map = new Map<string, CheckIn>();
  checkIns.filter(isOnTime).forEach((c) => map.set(c.date, c));
  return map;
}

export interface TrustSummary {
  score: number;
  events: TrustEvent[];
  weekDelta: number;
}

export function computeTrust(
  checkIns: CheckIn[],
  profile: Pick<GrowthProfile, 'plannedWeekdays' | 'weeklyTargetMinutes' | 'trustSince'>,
  today: string
): TrustSummary {
  const days = byDate(checkIns);
  const earliest = addDays(today, -MAX_HISTORY_DAYS);
  const since = profile.trustSince > earliest ? profile.trustSince : earliest;
  const planned = new Set(profile.plannedWeekdays);
  const events: TrustEvent[] = [];

  days.forEach((c, date) => {
    if (date < since || date > today) return;
    if (c.proofType !== 'none') {
      events.push({
        id: `proof-${date}`,
        kind: 'proof',
        delta: TRUST_RULES.proof,
        date,
        proofType: c.proofType,
      });
    }
  });

  // Today is not over yet, so only days up to yesterday can be missed.
  for (let d = since; d < today; d = addDays(d, 1)) {
    if (planned.has(weekdayIndex(d)) && !days.has(d)) {
      events.push({ id: `missed-${d}`, kind: 'missed_day', delta: TRUST_RULES.missed_day, date: d });
    }
  }

  // Weeks are judged once they have fully ended, and only if they started on or after `since`.
  for (let start = weekStart(since); addDays(start, 6) < today; start = addDays(start, 7)) {
    if (start < since) continue;
    const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    const end = week[6];
    if (week.every((d) => days.has(d))) {
      events.push({ id: `week-${start}`, kind: 'full_week', delta: TRUST_RULES.full_week, date: end });
    }
    const minutes = week.reduce((sum, d) => sum + (days.has(d) ? checkInMinutes(days.get(d)!) : 0), 0);
    if (profile.weeklyTargetMinutes > 0 && minutes >= profile.weeklyTargetMinutes) {
      events.push({ id: `goal-${start}`, kind: 'weekly_goal', delta: TRUST_RULES.weekly_goal, date: end });
    }
  }

  events.sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));
  let score = TRUST_START;
  for (const e of events) {
    score = Math.min(TRUST_MAX, Math.max(0, score + e.delta));
  }

  const thisWeek = weekStart(today);
  const weekDelta = events.filter((e) => e.date >= thisWeek).reduce((sum, e) => sum + e.delta, 0);

  return { score, events: events.reverse(), weekDelta };
}

/** Consecutive days, ending today (or yesterday if today has no check-in yet), on which every set has a check-in. */
export function streak(today: string, ...dateSets: Set<string>[]): number {
  if (dateSets.length === 0) return 0;
  const all = (d: string) => dateSets.every((s) => s.has(d));
  let d = all(today) ? today : addDays(today, -1);
  let count = 0;
  while (all(d) && count <= MAX_HISTORY_DAYS) {
    count += 1;
    d = addDays(d, -1);
  }
  return count;
}

export function onTimeDates(checkIns: CheckIn[]): Set<string> {
  return new Set(checkIns.filter(isOnTime).map((c) => c.date));
}

export function minutesByDay(checkIns: CheckIn[], days: string[]): number[] {
  const map = byDate(checkIns);
  return days.map((d) => (map.has(d) ? checkInMinutes(map.get(d)!) : 0));
}

export function skillBreakdown(checkIns: CheckIn[], days: string[]): { skill: string; minutes: number }[] {
  const map = byDate(checkIns);
  const totals = new Map<string, number>();
  days.forEach((d) => {
    map.get(d)?.items.forEach((it) => {
      const key = it.skill || it.title;
      totals.set(key, (totals.get(key) || 0) + Math.max(0, it.minutes || 0));
    });
  });
  return [...totals.entries()]
    .map(([skill, minutes]) => ({ skill, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
}

const IELTS_SKILLS = ['Listening', 'Reading', 'Writing', 'Speaking'];

/** Groups task titles into a skill bucket so analytics can sum time per skill. */
export function skillForTitle(title: string): string | undefined {
  const lower = title.toLowerCase();
  return IELTS_SKILLS.find((s) => lower.includes(s.toLowerCase()));
}

const PACE_ORDER: Pace[] = ['light', 'medium', 'intense'];

export interface MatchCandidate {
  growth?: GrowthProfile;
  location?: string;
  trust?: number;
}

/** 0–100. Candidates working on a different goal area are never a match. */
export function matchScore(me: MatchCandidate, other: MatchCandidate): number {
  if (!me.growth || !other.growth || me.growth.area !== other.growth.area) return 0;
  const a = me.growth;
  const b = other.growth;

  const fromA = parseFloat(a.levelFrom || '');
  const fromB = parseFloat(b.levelFrom || '');
  let level = 20;
  if (!Number.isNaN(fromA) && !Number.isNaN(fromB)) {
    const diff = Math.abs(fromA - fromB);
    level = diff <= 0.5 ? 30 : diff <= 1 ? 20 : 8;
  }

  const time = a.timeSlot === b.timeSlot ? 25 : 8;
  const paceGap = Math.abs(PACE_ORDER.indexOf(a.pace) - PACE_ORDER.indexOf(b.pace));
  const pace = paceGap === 0 ? 20 : paceGap === 1 ? 10 : 0;
  const place =
    me.location && other.location && canonicalRegion(me.location).toLowerCase() === canonicalRegion(other.location).toLowerCase() ? 15 : 5;
  const trust = Math.round((Math.max(0, Math.min(TRUST_MAX, other.trust ?? TRUST_START) - TRUST_START) / 50) * 10);

  return Math.min(100, level + time + pace + place + trust);
}

export function isRequestExpired(createdAt: string, now: number): boolean {
  const t = Date.parse(createdAt);
  return !Number.isNaN(t) && now - t > MATCH_REQUEST_TTL_MS;
}
