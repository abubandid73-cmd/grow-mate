import { describe, expect, it } from 'vitest';
import { AREAS } from './areas';
import { planText } from './planTexts';
import { PARTNER_TOPICS, buildWeeklyPlan } from './weeklyPlan';

// Uzbek words that would show a line was forgotten.
const UZBEK = /o'|g'|[‘’]|\b(ta|va|bilan|uchun|har|kuni|sherik|haftalik|daq)\b/i;

describe('plan texts', () => {
  it('every template plan, level, skill and topic is in Russian and English', () => {
    const texts = new Set<string>();
    for (const a of AREAS) {
      a.skills.forEach((s) => texts.add(s));
      if (a.levels[0].startsWith('Bosh')) a.levels.forEach((l) => texts.add(l));
      const plan = buildWeeklyPlan(
        { area: a.id, levelFrom: a.levels[0], levelTo: a.levels[a.levels.length - 1], timeSlot: 'morning', pace: 'medium', weakArea: a.skills[0],
          plannedWeekdays: [0, 1, 2], weeklyTargetMinutes: 180, trustSince: '2026-12-14' } as any,
        '2026-12-14'
      );
      plan.weeks!.forEach((w) => [w.title, ...w.items].forEach((x) => texts.add(x)));
      if (a.id !== 'ielts') PARTNER_TOPICS[a.id].forEach((x) => texts.add(x));
    }
    expect(texts.size).toBeGreaterThan(100);
    const missing = [...texts].filter((x) => UZBEK.test(planText(x, 'en')) || (planText(x, 'ru') === x && !/^(Listening|Reading|Writing|Speaking)/.test(x)
      && !/^Code review/.test(x)));
    expect(missing).toEqual([]);
  });
  it("leaves a person's own words and Uzbek alone", () => {
    expect(planText('Mening vazifam', 'ru')).toBe('Mening vazifam');
    expect(planText("O'rta", 'uz')).toBe("O'rta");
    expect(planText("Grammatika: qo'shimcha 2 ta mashq", 'en')).toBe('Grammar: 2 extra exercises');
  });
});
