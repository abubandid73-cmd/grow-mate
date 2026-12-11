import { describe, expect, it } from 'vitest';
import { buildPrompt, geminiModels, parsePlanAnswer, parsePlanRequest } from './aiPlan';

const valid = {
  area: 'ielts',
  areaLabel: 'IELTS',
  levelFrom: '5.5',
  levelTo: '7',
  pace: 'medium',
  minutesPerDay: 60,
  daysPerWeek: 5,
  weakArea: 'Writing',
  durationWeeks: 4,
  language: 'uz',
};

describe('parsePlanRequest', () => {
  it('accepts a normal goal profile', () => {
    expect(parsePlanRequest(valid)).toMatchObject({ area: 'ielts', durationWeeks: 4, language: 'uz' });
  });

  it('refuses unknown areas and out-of-range numbers', () => {
    expect(parsePlanRequest({ ...valid, area: 'hacking' })).toBeNull();
    expect(parsePlanRequest({ ...valid, durationWeeks: 99 })).toBeNull();
    expect(parsePlanRequest({ ...valid, minutesPerDay: 5 })).toBeNull();
    expect(parsePlanRequest({ ...valid, daysPerWeek: 0 })).toBeNull();
    expect(parsePlanRequest(null)).toBeNull();
  });

  it('trims long free text and falls back to Uzbek for unknown languages', () => {
    const p = parsePlanRequest({ ...valid, weakArea: 'x'.repeat(500), language: 'de' })!;
    expect(p.weakArea).toHaveLength(80);
    expect(p.language).toBe('uz');
  });
});

describe('buildPrompt', () => {
  it('asks for the exact number of weeks in the user language', () => {
    const prompt = buildPrompt(parsePlanRequest({ ...valid, language: 'ru' })!);
    expect(prompt).toContain('exactly 4 weeks');
    expect(prompt).toContain('русский');
    expect(prompt).toContain('Weak spot: Writing');
  });
});

describe('parsePlanAnswer', () => {
  const week = (n: number) => ({ title: `Hafta ${n}`, items: ['a', 'b', 'c'] });

  it('keeps a well-formed answer, cut to the asked length', () => {
    const weeks = parsePlanAnswer(JSON.stringify({ weeks: [week(1), week(2), week(3)] }), 2);
    expect(weeks).toEqual([week(1), week(2)]);
  });

  it('caps items per week at five', () => {
    const weeks = parsePlanAnswer(JSON.stringify({ weeks: [{ title: 'T', items: ['1', '2', '3', '4', '5', '6', '7'] }] }), 1);
    expect(weeks?.[0].items).toHaveLength(5);
  });

  it('rejects broken, short or empty answers', () => {
    expect(parsePlanAnswer('not json', 1)).toBeNull();
    expect(parsePlanAnswer(JSON.stringify({ weeks: [week(1)] }), 2)).toBeNull();
    expect(parsePlanAnswer(JSON.stringify({ weeks: [{ title: '', items: ['a', 'b'] }] }), 1)).toBeNull();
    expect(parsePlanAnswer(JSON.stringify({ weeks: [{ title: 'T', items: ['only one'] }] }), 1)).toBeNull();
  });
});

describe('geminiModels', () => {
  it('reads a comma-separated list, best first', () => {
    expect(geminiModels(' a-model , b-model,, ')).toEqual(['a-model', 'b-model']);
  });

  it('falls back to the built-in chain', () => {
    expect(geminiModels('')).toEqual(geminiModels(undefined));
    expect(geminiModels(undefined).length).toBeGreaterThan(1);
  });
});
