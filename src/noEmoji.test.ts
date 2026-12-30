import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { withoutEmoji } from './services/format';

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

it('the app and its pushes use icons, not emoji', () => {
  const own = [...files('src'), 'server/push.ts', 'server/referrals.ts'].filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes('noEmoji'));
  const found = own.filter((f) => /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/u.test(readFileSync(f, 'utf8')));
  expect(found).toEqual([]);
});

it('emoji written by older versions are taken out, words and marks stay', () => {
  expect(withoutEmoji('🎉 "IELTS" klubiga xush kelibsiz! 🚀')).toBe('"IELTS" klubiga xush kelibsiz!');
  expect(withoutEmoji('So‘rov: 1/3 · Bek → Ali')).toBe('So‘rov: 1/3 · Bek → Ali');
});
