import { AIPlanWeek, GrowthProfile } from '../types';
import { callApi } from './firebase';
import { areaById, PACES } from './areas';
import { planDurationWeeks } from './weeklyPlan';

export type PlanLanguage = 'uz' | 'ru' | 'en';

/** Everything the plan depends on; when it changes, the plan is made again. */
export function planProfileKey(growth: GrowthProfile, language: PlanLanguage): string {
  return JSON.stringify([
    growth.area,
    growth.levelFrom || '',
    growth.levelTo || '',
    growth.pace,
    [...growth.plannedWeekdays].sort(),
    growth.weakArea || '',
    language,
  ]);
}

/**
 * Asks the server for a plan written by the AI. Only the goal profile is sent.
 * Resolves to 'off' when the server has no AI set up, and to null when the AI did not answer;
 * the template plan stays in both cases.
 */
export async function requestAiWeeks(
  growth: GrowthProfile,
  language: PlanLanguage
): Promise<AIPlanWeek[] | 'off' | null> {
  const minutesPerDay = PACES.find((p) => p.id === growth.pace)?.minutesPerDay || 60;
  const daysPerWeek = Math.max(1, growth.plannedWeekdays.length);
  const hours = Math.round((minutesPerDay * daysPerWeek) / 60);
  try {
    const data = await callApi('/api/ai/weekly-plan', {
      area: growth.area,
      areaLabel: areaById(growth.area).label[language],
      levelFrom: growth.levelFrom,
      levelTo: growth.levelTo,
      pace: growth.pace,
      minutesPerDay,
      daysPerWeek,
      weakArea: growth.weakArea,
      durationWeeks: planDurationWeeks(growth),
      language,
    });
    if (!Array.isArray(data?.weeks) || data.weeks.length === 0) return null;
    return data.weeks.map((w: { title: string; items: string[] }) => ({ title: w.title, items: w.items, hours }));
  } catch (err) {
    return (err as Error)?.message === 'AI_NOT_CONFIGURED' ? 'off' : null;
  }
}
