import { AIGeneratedPlan, GrowthProfile } from '../types';
import { callApi } from './firebase';
import { areaById, PACES } from './areas';

export type PlanLanguage = 'uz' | 'ru' | 'en';

export interface CoachTurn {
  role: 'user' | 'ai';
  text: string;
  /** A plan the coach proposed in this turn. */
  plan?: CoachPlan;
}

/** Messages left today; the server keeps the count (server/tiers.ts). */
export interface AiUsage {
  limit: number;
  left: number;
}

const toUsage = (u: any): AiUsage | undefined =>
  Number.isFinite(u?.limit) && Number.isFinite(u?.left) ? { limit: u.limit, left: u.left } : undefined;

export async function loadAiUsage(): Promise<AiUsage | undefined> {
  return toUsage(await callApi('/api/ai/usage', {}));
}

export interface CoachPlan {
  title: string;
  dailyMinutes: number;
  weeks: { title: string; items: string[] }[];
}

/** The goal profile a plan was made for; when it changes, the template plan is rebuilt. */
export function planProfileKey(growth: GrowthProfile): string {
  return JSON.stringify([
    growth.area,
    growth.levelFrom || '',
    growth.levelTo || '',
    growth.pace,
    [...growth.plannedWeekdays].sort(),
    growth.weakArea || '',
  ]);
}

/**
 * Sends the chat to the AI coach. Only the chat and the goal profile go to the server.
 * Resolves to 'off' when the server has no AI set up, to 'busy' when a limit is hit,
 * and to null when the AI did not answer.
 */
export async function askCoach(
  turns: CoachTurn[],
  growth: GrowthProfile | undefined,
  language: PlanLanguage
): Promise<{ reply: string; plan?: CoachPlan; usage?: AiUsage } | 'off' | 'busy' | null> {
  const minutesPerDay = growth ? PACES.find((p) => p.id === growth.pace)?.minutesPerDay : undefined;
  try {
    const data = await callApi('/api/ai/chat', {
      language,
      // A proposed plan is summed up in one line, so the coach knows what it sent without the whole plan.
      messages: turns.map((t) => ({
        role: t.role,
        text: t.plan ? `${t.text}\n[Plan sent: "${t.plan.title}", ${t.plan.weeks.length} weeks]` : t.text,
      })),
      profile: growth
        ? {
            areaLabel: areaById(growth.area).label[language],
            levelFrom: growth.levelFrom,
            levelTo: growth.levelTo,
            minutesPerDay,
            daysPerWeek: growth.plannedWeekdays.length || undefined,
            weakArea: growth.weakArea,
          }
        : undefined,
    });
    if (typeof data?.reply !== 'string' || !data.reply) return null;
    return { reply: data.reply, plan: data.plan, usage: toUsage(data.usage) };
  } catch (err) {
    const code = (err as Error)?.message;
    if (code === 'AI_NOT_CONFIGURED') return 'off';
    if (code === 'RATE_LIMITED') return 'busy';
    return null;
  }
}

const COACH_DRAFT_KEY = 'aiCoachDraft';

/** Leaves a message for the coach screen to send as soon as it opens. */
export function askCoachLater(text: string): void {
  sessionStorage.setItem(COACH_DRAFT_KEY, text);
}

/** The message left by askCoachLater, if any; it is handed out once. */
export function takeCoachDraft(): string {
  const text = sessionStorage.getItem(COACH_DRAFT_KEY) || '';
  sessionStorage.removeItem(COACH_DRAFT_KEY);
  return text;
}

/** Turns a plan the user accepted in the chat into the app's plan, starting today. */
export function planFromCoach(plan: CoachPlan, growth: GrowthProfile, today: string): AIGeneratedPlan {
  const days = Math.max(1, growth.plannedWeekdays.length);
  const hours = Math.round((plan.dailyMinutes * days) / 60);
  return {
    id: `plan-ai-${today}-${Date.now()}`,
    goalTitle: plan.title,
    summary: `${plan.weeks.length} haftalik reja, haftasiga ${hours} soat`,
    durationWeeks: plan.weeks.length,
    dailyMinutes: plan.dailyMinutes,
    paused: false,
    scheduleSlot: growth.timeSlot === 'evening' ? 'Evening' : growth.timeSlot === 'morning' ? 'Morning' : 'Flexible',
    routines: plan.weeks[0].items.slice(0, 3).map((title, i) => ({
      id: `r-${i}`,
      title,
      duration: `${Math.round(plan.dailyMinutes / 3)} min`,
      time: '',
      frequency: 'Daily',
      category: 'study',
      completed: false,
    })),
    area: growth.area,
    levelFrom: growth.levelFrom,
    levelTo: growth.levelTo,
    startedOn: today,
    weeks: plan.weeks.map((w) => ({ title: w.title, items: w.items, hours })),
    source: 'ai',
    profileKey: planProfileKey(growth),
  };
}
