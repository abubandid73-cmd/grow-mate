import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseUpdate } from './appUpdateInfo';

const info = { build: 20, version: '1.18', minBuild: 10, notes: { uz: 'a', ru: 'b', en: 'c' } };

describe('parseUpdate', () => {
  it('reports only a newer build', () => {
    expect(parseUpdate(info, 19)).toMatchObject({ version: '1.18', required: false });
    expect(parseUpdate(JSON.stringify(info), 19)?.build).toBe(20);
    expect(parseUpdate(info, 20)).toBeNull();
    expect(parseUpdate(info, 21)).toBeNull();
  });

  it('is required below minBuild', () => {
    expect(parseUpdate(info, 9)?.required).toBe(true);
    expect(parseUpdate(info, 10)?.required).toBe(false);
  });

  it('ignores broken answers', () => {
    for (const bad of [null, '', '<html>', {}, { build: '20', version: '1' }]) expect(parseUpdate(bad, 1)).toBeNull();
    expect(parseUpdate(info, NaN)).toBeNull();
  });
});

describe('a release', () => {
  it('has the same version in the app, version.json and on the site', () => {
    const gradle = readFileSync('android/app/build.gradle', 'utf8');
    const build = Number(/versionCode (\d+)/.exec(gradle)![1]);
    const version = /versionName "([^"]+)"/.exec(gradle)![1];
    const live = JSON.parse(readFileSync('site/version.json', 'utf8'));
    expect([live.build, live.version]).toEqual([build, version]);
    expect(live.minBuild).toBeLessThanOrEqual(live.build);
    const page = readFileSync('site/index.html', 'utf8');
    for (const word of ['Versiya', 'Версия', 'Version']) expect(page).toMatch(new RegExp(`${word} ${version.replace('.', '\\.')}[ ,]`));
  });
});
