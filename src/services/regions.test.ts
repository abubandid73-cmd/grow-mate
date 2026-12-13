import { describe, expect, it } from 'vitest';
import { canonicalRegion, regionLabel } from './regions';
import { matchScore } from './growth';
import { uzbekRegions } from './initialData';
import { CITIES } from './areas';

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
  it('every name in the pickers is the saved spelling', () => {
    for (const r of [...uzbekRegions, ...CITIES]) expect(canonicalRegion(r)).toBe(r);
  });
  it('counts Tashkent and Toshkent as the same place when matching', () => {
    const growth = { area: 'sport', timeSlot: 'morning', pace: 'medium', plannedWeekdays: [], weeklyTargetMinutes: 60 } as any;
    const me = { growth, location: 'Toshkent' };
    expect(matchScore(me, { growth, location: 'Tashkent' })).toBe(matchScore(me, { growth, location: 'Toshkent' }));
  });
});
