/**
 * Notifications without Google's push service (FCM). On Android (android/.../NotifierPlugin.java):
 *  - every ~15 minutes the phone asks our server what is new (GET /api/inbox) and shows it, even with
 *    the app closed; Android may stretch that interval when the phone sleeps or saves battery;
 *  - the evening check-in reminder is an alarm on the phone itself, so it needs no internet.
 * Tapping a notification opens that screen (onNotificationOpen).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

export type NotifyScreen = 'matches' | 'chat' | 'home' | 'checkin';

interface NativeNotifier {
  setSession(o: { token: string; apiBase: string }): Promise<void>;
  clearSession(): Promise<void>;
  setLanguage(o: { lang: string }): Promise<void>;
  /** Asks the server now (the app was opened), instead of waiting for the next round. */
  checkNow(): Promise<void>;
  setReminder(o: { on: boolean; time: string; title: string; body: string; plainBody: string; skipToday: boolean }): Promise<void>;
  permission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
  /** The notification that opened the app, if any (then forgotten). */
  takeOpened(): Promise<{ screen?: string; thread?: string }>;
  addListener(event: 'opened', fn: (e: { screen?: string; thread?: string }) => void): Promise<{ remove: () => void }>;
}
const Native = registerPlugin<NativeNotifier>('Notifier');
const native = () => Capacitor.getPlatform() === 'android';

export function notifierSignedIn(token: string, apiBase: string): void {
  if (native()) void Native.setSession({ token, apiBase }).catch((err) => console.warn('[notifier]', err));
}

export function notifierSignedOut(): void {
  if (native()) void Native.clearSession().catch(() => {});
}

export function setNotifyLanguage(lang: 'uz' | 'ru' | 'en'): void {
  if (native()) void Native.setLanguage({ lang }).catch(() => {});
}

export function checkNotificationsNow(): void {
  if (native()) void Native.checkNow().catch(() => {});
}

/** Asks Android 13+ for permission to show notifications (once; Android remembers a refusal). */
export async function askNotificationPermission(): Promise<boolean> {
  if (!native()) return false;
  const { granted } = await Native.permission();
  if (granted) return true;
  return (await Native.requestPermission()).granted;
}

/** The evening reminder: daily at `time` ("HH:MM") unless today's check-in is done (`skipToday`). */
export function setReminder(r: { on: boolean; time: string; title: string; body: string; plainBody: string; skipToday: boolean }): void {
  if (native()) void Native.setReminder(r).catch((err) => console.warn('[notifier] reminder', err));
}

const isScreen = (s: unknown): s is NotifyScreen => s === 'matches' || s === 'chat' || s === 'home' || s === 'checkin';

/** Calls back when a notification is tapped, including the one that started the app. */
export function onNotificationOpen(fn: (screen: NotifyScreen, thread?: string) => void): () => void {
  if (!native()) return () => {};
  const handle = (e: { screen?: string; thread?: string }) => {
    if (isScreen(e.screen)) fn(e.screen, e.thread || undefined);
  };
  let remove: (() => void) | null = null;
  let stopped = false;
  void Native.addListener('opened', handle).then((l) => {
    if (stopped) l.remove();
    else remove = () => l.remove();
  });
  void Native.takeOpened().then(handle).catch(() => {});
  return () => {
    stopped = true;
    remove?.();
  };
}
