import { describe, expect, it } from 'vitest';
import { referralText } from './referrals';
import { tierForFriends, usageDay } from './tiers';
import { geminiModels, ultraModels } from './aiPlan';

describe('tiers', () => {
  it('opens PRO at 3 friends and ULTRA at 10', () => {
    expect([0, 2, 3, 9, 10, 50].map(tierForFriends)).toEqual(['free', 'free', 'pro', 'pro', 'ultra', 'ultra']);
  });
  it('a day ends at midnight in Tashkent', () => {
    expect(usageDay(Date.parse('2026-12-14T18:59:00Z'))).toBe('2026-12-14');
    expect(usageDay(Date.parse('2026-12-14T19:00:00Z'))).toBe('2026-12-15');
  });
  it('tells how far the next tier is', () => {
    expect(referralText('Bek', 1).uz.body).toContain('PRO uchun: 1/3');
    expect(referralText('Bek', 3, 'pro').en.title).toContain('PRO unlocked');
    expect(referralText('Bek', 5).ru.body).toContain('До ULTRA: 5/10');
    expect(referralText('Bek', 10, 'ultra').uz.title).toContain('ULTRA');
    expect(referralText('Bek', 12).en.body).not.toContain('/');
  });
  it('ULTRA asks the stronger model first and keeps the rest', () => {
    const models = ultraModels('');
    expect(models[0]).toBe('gemini-3.5-flash');
    expect([...models].sort()).toEqual([...geminiModels()].sort());
    expect(ultraModels('best-one')[0]).toBe('best-one');
  });
});
