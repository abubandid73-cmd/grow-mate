import fs from 'fs';
import path from 'path';

/**
 * A tiny JSON file that keeps short-lived login state (Telegram and Google relay sessions)
 * across server restarts, so a deploy in the middle of someone's login does not break it.
 * Written atomically (temp file + rename) and readable by the server's user only.
 */
export interface StoredSessions<T, G> {
  sessions: [string, T][];
  google: [string, G][];
  pollOffset: number;
}

export function defaultSessionFile(): string {
  return process.env.AUTH_SESSION_FILE?.trim() || path.resolve(process.cwd(), 'server/data/auth-sessions.json');
}

/** Reads the file; anything missing, unreadable or expired is dropped. */
export function loadSessions<T extends { expiresAt: number }, G extends { expiresAt: number }>(
  file: string,
  now = Date.now()
): StoredSessions<T, G> {
  const empty: StoredSessions<T, G> = { sessions: [], google: [], pollOffset: 0 };
  try {
    if (!fs.existsSync(file)) return empty;
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const alive = <V extends { expiresAt: number }>(list: unknown): [string, V][] =>
      Array.isArray(list)
        ? list.filter(
            (e): e is [string, V] =>
              Array.isArray(e) && typeof e[0] === 'string' && typeof e[1]?.expiresAt === 'number' && e[1].expiresAt > now
          )
        : [];
    return {
      sessions: alive<T>(raw?.sessions),
      google: alive<G>(raw?.google),
      pollOffset: Number.isInteger(raw?.pollOffset) && raw.pollOffset > 0 ? raw.pollOffset : 0,
    };
  } catch (err) {
    console.warn('[auth] Could not read saved login sessions, starting empty:', (err as Error)?.message || err);
    return empty;
  }
}

export function saveSessions<T, G>(file: string, data: StoredSessions<T, G>): void {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(tmp, file);
  } catch (err) {
    console.warn('[auth] Could not save login sessions:', (err as Error)?.message || err);
  }
}
