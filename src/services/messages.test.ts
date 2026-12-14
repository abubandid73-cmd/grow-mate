import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { say, serverError } from './lang';

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) && !f.name.includes('.test.') ? [join(dir, f.name)] : []
  );

describe('messages', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('no toast or notification is written in one language only', () => {
    const found: string[] = [];
    for (const file of files('src')) {
      const text = readFileSync(file, 'utf8');
      // A literal right inside the call, or in a `cond ? 'a' : 'b'` there; translated ones start with t(.
      for (const m of text.matchAll(/(showToast|pushNotification)\(\s*(?:[\w.?!]+\s*\?\s*)?['"`][^\n]*/g)) {
        found.push(`${file}:${text.slice(0, m.index).split('\n').length} ${m[0]}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('messages made outside React follow the language of the app', () => {
    vi.stubGlobal('localStorage', { getItem: () => '"ru"' });
    expect(say('a', 'b', 'c')).toBe('b');
    expect(serverError('INCORRECT_CODE')).toMatch(/Неверный код/);
    expect(serverError('SOMETHING_NEW')).toBeUndefined();
  });

  it('every error of the server that a person can see has a text', () => {
    const codes = ['telegramBot', 'account', 'rateLimit', 'firebaseAdmin'].flatMap((f) =>
      [...readFileSync(`server/${f}.ts`, 'utf8').matchAll(/error: '([A-Z_]+)',\s*(?:retryAfter[^\n]*\s*)?message:/g)].map((m) => m[1])
    );
    expect(codes.length).toBeGreaterThan(5);
    expect(codes.filter((c) => !serverError(c))).toEqual([]);
  });
});
