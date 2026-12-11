import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadSessions, saveSessions } from './sessionStore';

type S = { expiresAt: number; code?: string };

const dirs: string[] = [];
function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'growmate-sessions-'));
  dirs.push(dir);
  return path.join(dir, 'nested', 'auth-sessions.json');
}

afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe('session store', () => {
  it('keeps live sessions and the poll offset across a save and load', () => {
    const file = tempFile();
    const now = 1_000_000;
    saveSessions<S, S>(file, {
      sessions: [['tg_live', { expiresAt: now + 60_000, code: '123456' }]],
      google: [['gg_live', { expiresAt: now + 60_000 }]],
      pollOffset: 42,
    });

    const loaded = loadSessions<S, S>(file, now);
    expect(loaded.sessions).toEqual([['tg_live', { expiresAt: now + 60_000, code: '123456' }]]);
    expect(loaded.google).toEqual([['gg_live', { expiresAt: now + 60_000 }]]);
    expect(loaded.pollOffset).toBe(42);
  });

  it('drops sessions that expired while the server was down', () => {
    const file = tempFile();
    saveSessions<S, S>(file, {
      sessions: [
        ['tg_old', { expiresAt: 500 }],
        ['tg_new', { expiresAt: 5_000 }],
      ],
      google: [['gg_old', { expiresAt: 500 }]],
      pollOffset: 7,
    });

    const loaded = loadSessions<S, S>(file, 1_000);
    expect(loaded.sessions.map(([id]) => id)).toEqual(['tg_new']);
    expect(loaded.google).toEqual([]);
  });

  it('writes the file readable by its owner only', () => {
    const file = tempFile();
    saveSessions<S, S>(file, { sessions: [], google: [], pollOffset: 0 });
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
  });

  it('starts empty when the file is missing or broken', () => {
    const file = tempFile();
    expect(loadSessions<S, S>(file)).toEqual({ sessions: [], google: [], pollOffset: 0 });

    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '{not json');
    expect(loadSessions<S, S>(file)).toEqual({ sessions: [], google: [], pollOffset: 0 });
  });
});
