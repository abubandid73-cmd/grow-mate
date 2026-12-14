import { describe, expect, it } from 'vitest';
import { REGION_NAMES, canonicalRegion, regionLabel } from './regions';
import { matchScore } from './growth';

describe('regions', () => {
  it('shows old English names in the language of the app', () => {
    expect(regionLabel('Fergana', 'uz')).toBe("Farg'ona");
    expect(regionLabel('Fergana', 'ru')).toBe('Фергана');
    expect(regionLabel('Farg‘ona', 'en')).toBe('Fergana');
  });
  it('leaves other text alone', () => {
    expect(regionLabel('Chilonzor', 'uz')).toBe('Chilonzor');
    expect(regionLabel(undefined, 'uz')).toBe('');
    expect(canonicalRegion(' Chilonzor ')).toBe('Chilonzor');
  });
  it('offers all 14 regions, each in its saved spelling', () => {
    expect(new Set(REGION_NAMES).size).toBe(14);
    for (const r of REGION_NAMES) {
      expect(canonicalRegion(r)).toBe(r);
      expect(canonicalRegion(regionLabel(r, 'ru'))).toBe(r);
      expect(canonicalRegion(regionLabel(r, 'en'))).toBe(r);
    }
  });
  it('puts a city from the old list into its region', () => {
    expect(canonicalRegion('Nukus')).toBe("Qoraqalpog'iston");
    expect(canonicalRegion('Qarshi')).toBe('Qashqadaryo');
  });
  it('keeps Tashkent city and Tashkent region apart', () => {
    expect(canonicalRegion('Toshkent shahri')).toBe('Toshkent');
    expect(canonicalRegion('Toshkent viloyati')).toBe('Toshkent viloyati');
    expect(canonicalRegion('Farg‘ona viloyati')).toBe("Farg'ona");
  });
  it('counts Tashkent and Toshkent as the same place when matching', () => {
    const growth = { area: 'sport', timeSlot: 'morning', pace: 'medium', plannedWeekdays: [], weeklyTargetMinutes: 60 } as any;
    const me = { growth, location: 'Toshkent' };
    expect(matchScore(me, { growth, location: 'Tashkent' })).toBe(matchScore(me, { growth, location: 'Toshkent' }));
  });
});
