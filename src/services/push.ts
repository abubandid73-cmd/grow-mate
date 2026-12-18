import { Capacitor } from '@capacitor/core';
import { db, deleteDoc, doc, setDoc } from './db';
import { callApi } from './auth';
import {
  NotifyScreen,
  askNotificationPermission,
  checkNotificationsNow,
  onNotificationOpen,
  setNotifyLanguage,
  setReminder,
} from './notifier';
import { reminderText } from './reminderText';

/**
 * Notifications on the phone (see ./notifier.ts: no Google push; the phone asks our server every
 * ~15 minutes, and the evening reminder is an alarm on the phone).
 *
 * This phone is also listed under `users/{uid}/devices/{installId}` (language, last opening): the
 * team's statistics count active phones from it. The id is random and stays with the installation.
 */

export type PushScreen = NotifyScreen;

let currentUid = '';
let stopOpenListener: (() => void) | null = null;

const INSTALL_KEY = 'growmate_install_id';
function installId(): string {
  let id = localStorage.getItem(INSTALL_KEY);
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(INSTALL_KEY, id);
  }
  return id;
}

/** Evening check-in reminder on this phone. */
export interface ReminderPrefs {
  on: boolean;
  /** Local time, "HH:MM". */
  time: string;
  lang: 'uz' | 'ru' | 'en';
  /** Today's check-in is done: the reminder skips today. */
  checkedInToday: boolean;
  /** The partner's first name when they already checked in today (the reminder says so). */
  partnerDone: string;
  onStreak: boolean;
}
let reminder: ReminderPrefs = { on: false, time: '20:00', lang: 'uz', checkedInToday: false, partnerDone: '', onStreak: false };

async function saveDevice(): Promise<void> {
  if (!currentUid || !Capacitor.isNativePlatform()) return;
  const id = installId();
  await setDoc(doc(db, 'users', currentUid, 'devices', id), {
    token: id,
    platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'android',
    updatedAt: new Date().toISOString(),
    reminderOn: reminder.on,
    reminderTime: reminder.time,
    tzOffset: -new Date().getTimezoneOffset(),
    lang: reminder.lang,
  }).catch((err) => console.warn('[push] could not save this phone', err));
}

/** Remembers the reminder choice and sets the phone's alarm to match. */
export function setReminderPrefs(prefs: ReminderPrefs): void {
  const changedChoice = prefs.on !== reminder.on || prefs.time !== reminder.time || prefs.lang !== reminder.lang;
  reminder = prefs;
  const text = reminderText(prefs.lang, prefs.partnerDone, prefs.onStreak);
  // On later days the partner's news is stale: the phone falls back to the plain words until the app opens again.
  const plain = reminderText(prefs.lang, '', prefs.onStreak);
  setReminder({ on: prefs.on, time: prefs.time, title: text.title, body: text.body, plainBody: plain.body, skipToday: prefs.checkedInToday });
  setNotifyLanguage(prefs.lang);
  if (changedChoice) void saveDevice();
}

/** Asks for permission, lists this phone and follows taps on notifications. `thread`: the chat to open. */
export async function enablePush(uid: string, onOpen: (screen: PushScreen, thread?: string) => void): Promise<void> {
  if (!Capacitor.isNativePlatform() || !uid) return;
  currentUid = uid;
  stopOpenListener?.();
  stopOpenListener = onNotificationOpen(onOpen);
  await saveDevice();
  await askNotificationPermission().catch(() => false);
  checkNotificationsNow();
}

/** Forget this phone for the signed-in user (logout / account deletion). */
export async function disablePush(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const uid = currentUid;
  currentUid = '';
  stopOpenListener?.();
  stopOpenListener = null;
  setReminder({ on: false, time: reminder.time, title: '', body: '', plainBody: '', skipToday: false });
  if (uid) await deleteDoc(doc(db, 'users', uid, 'devices', installId())).catch(() => {});
}

/** Ask the server to tell the other person about this event. Best effort; never throws. */
export function notifyPartner(
  kind: 'request' | 'accepted' | 'checkin' | 'message',
  otherUid: string,
  extra: { date?: string; messageId?: string } = {}
): void {
  if (!otherUid) return;
  callApi('/api/notify', { kind, otherUid, ...extra }).catch(() => {});
}

/** Ask the server to tell the other members about a partner-group message. Best effort. */
export function notifyGroup(roomId: string, messageId: string): void {
  if (!roomId.startsWith('grp__') || !messageId) return;
  callApi('/api/notify', { kind: 'group', roomId, messageId }).catch(() => {});
}
