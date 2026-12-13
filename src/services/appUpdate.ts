import { App as CapApp } from '@capacitor/app';
import { Capacitor, CapacitorHttp, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { SITE_URL } from './inviteCode';
import { AppUpdate, parseUpdate } from './appUpdateInfo';

/**
 * "A new version is out": the app is installed from the site, so nothing else tells people.
 * `site/version.json` names the newest APK. A Google Play build must not point to an APK
 * elsewhere (Play policy): build it with VITE_STORE=play and this stays quiet.
 */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const SNOOZE_MS = 24 * 60 * 60 * 1000;
const SNOOZE_KEY = 'growmate_update_snooze';
const APK_URL = `${SITE_URL}/GrowMate.apk`;

const env = (import.meta as any).env || {};

async function findUpdate(): Promise<AppUpdate | null> {
  if (env.VITE_STORE === 'play') return null;
  if (Capacitor.isNativePlatform()) {
    const build = Number((await CapApp.getInfo()).build);
    // Native HTTP: the site sends no CORS headers for a page on https://localhost.
    const res = await CapacitorHttp.get({ url: `${SITE_URL}/version.json?t=${Date.now()}`, connectTimeout: 10_000, readTimeout: 10_000 });
    return res.status === 200 ? parseUpdate(res.data, build) : null;
  }
  // Dev server only, for scripts/e2e: ?testBuild=<installed build>&testUpdate=<version.json text>
  const q = new URLSearchParams(window.location.search);
  return env.DEV && q.get('testUpdate') ? parseUpdate(q.get('testUpdate'), Number(q.get('testBuild'))) : null;
}

/** Android side: android/app/src/main/java/uz/growmate/app/AppUpdaterPlugin.java */
interface AppUpdaterPlugin {
  update(o: { build: number }): Promise<{ status: 'opened' | 'ready' | 'denied' | 'unavailable' }>;
  addListener(event: 'progress', fn: (e: { percent: number }) => void): Promise<PluginListenerHandle>;
}
const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');

export type InstallResult = 'opened' | 'ready' | 'denied' | 'failed' | 'browser';

/** Downloads the update inside the app and opens the install screen; else through the browser. */
export async function installUpdate(u: AppUpdate, onProgress: (percent: number) => void): Promise<InstallResult> {
  if (!Capacitor.isNativePlatform()) {
    openInBrowser();
    return 'browser';
  }
  const sub = await AppUpdater.addListener('progress', (e) => onProgress(e.percent));
  try {
    const { status } = await AppUpdater.update({ build: u.build });
    if (status !== 'unavailable') return status;
    openInBrowser();
    return 'browser';
  } catch {
    return 'failed';
  } finally {
    void sub.remove();
  }
}

export function openInBrowser(): void {
  window.open(APK_URL, '_blank');
}

/** "Later" hides this version for a day; a newer or a required one still shows. */
export function snoozeUpdate(u: AppUpdate): void {
  localStorage.setItem(SNOOZE_KEY, JSON.stringify({ build: u.build, until: Date.now() + SNOOZE_MS }));
}

function isSnoozed(u: AppUpdate): boolean {
  if (u.required) return false;
  try {
    const s = JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}');
    return s.build === u.build && Date.now() < s.until;
  } catch {
    return false;
  }
}

/** Checks at start and when the app comes back to the screen. Never throws; offline means no news. */
export function watchForUpdate(onUpdate: (u: AppUpdate | null) => void): () => void {
  let lastCheck = 0;
  let found: AppUpdate | null = null;
  const check = async () => {
    if (Date.now() - lastCheck > CHECK_EVERY_MS) {
      try {
        found = await findUpdate();
        lastCheck = Date.now();
      } catch {
        return;
      }
    }
    onUpdate(found && !isSnoozed(found) ? found : null);
  };
  void check();
  if (!Capacitor.isNativePlatform()) return () => {};
  const sub = CapApp.addListener('appStateChange', ({ isActive }) => isActive && void check());
  return () => {
    sub.then((h) => h.remove());
  };
}
