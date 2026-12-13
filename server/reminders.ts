import { Firestore, getFirestore } from 'firebase-admin/firestore';
import { getAdminApp } from './firebaseAdmin';
import { PushContent, pushToTokens } from './push';

/**
 * Evening reminder: "you have not checked in today". Each phone keeps its own choice in
 * `users/{uid}/devices/{token}` (reminderOn, reminderTime, tzOffset, lang). Phones on app
 * versions before 1.14 have no such fields and are never reminded.
 *
 * Devices are followed with one live listener, so a check every minute costs no reads;
 * only people whose time has come are looked up. At most one reminder per person per day.
 */

/** A reminder missed by a server restart still goes out this many minutes late, not later. */
const GRACE_MIN = 30;
/** No nagging: phones where the app was not opened for this long are left alone. */
const INACTIVE_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

type Lang = 'uz' | 'ru' | 'en';

export interface ReminderDevice {
  uid: string;
  token: string;
  reminderOn?: boolean;
  /** Local time on that phone, "HH:MM". */
  reminderTime?: string;
  /** Minutes east of UTC (Tashkent: 300). */
  tzOffset?: number;
  lang?: string;
  /** Last time the app was opened on that phone. */
  updatedAt?: string;
}

/** The phone's local date when its reminder is due right now, else null. */
export function dueDate(d: ReminderDevice, now: number): string | null {
  if (d.reminderOn !== true || typeof d.tzOffset !== 'number') return null;
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(d.reminderTime || '');
  if (!time) return null;
  const seen = Date.parse(d.updatedAt || '');
  if (Number.isNaN(seen) || now - seen > INACTIVE_DAYS * DAY_MS) return null;
  const local = new Date(now + d.tzOffset * 60_000);
  const late = local.getUTCHours() * 60 + local.getUTCMinutes() - (Number(time[1]) * 60 + Number(time[2]));
  return late >= 0 && late < GRACE_MIN ? local.toISOString().slice(0, 10) : null;
}

export function dayBefore(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);
}

/** `partner`: first name of a partner who already checked in today. */
export function reminderText(lang: string | undefined, partner: string, onStreak: boolean): { title: string; body: string } {
  const l: Lang = lang === 'ru' || lang === 'en' ? lang : 'uz';
  const title = { uz: '🌱 Bugun check-in qilmadingiz', ru: '🌱 Сегодня ещё нет чек-ина', en: '🌱 No check-in yet today' }[l];
  if (partner) {
    return {
      title,
      body: {
        uz: `${partner} bugungi ishini belgiladi. Endi navbat sizga!`,
        ru: `${partner} уже с чек-ином. Теперь ваша очередь!`,
        en: `${partner} has checked in. Your turn!`,
      }[l],
    };
  }
  if (onStreak) {
    return {
      title,
      body: {
        uz: 'Ketma-ket kunlaringiz uzilib qolmasin. Bir daqiqa kifoya.',
        ru: 'Не прерывайте серию. Хватит одной минуты.',
        en: 'Keep your streak going. One minute is enough.',
      }[l],
    };
  }
  return {
    title,
    body: {
      uz: 'Bugun nima qildingiz? Kichik qadam ham hisob.',
      ru: 'Что вы сделали сегодня? Маленький шаг тоже считается.',
      en: 'What did you do today? Small steps count.',
    }[l],
  };
}

async function hasCheckIn(db: Firestore, uid: string, date: string): Promise<boolean> {
  return (await db.doc(`users/${uid}/checkins/${date}`).get()).exists;
}

/** First name of an accepted partner who checked in on `date`, or ''. */
async function partnerWhoCheckedIn(db: Firestore, uid: string, date: string): Promise<string> {
  const requests = db.collection('connection_requests');
  const [sent, received] = await Promise.all([
    requests.where('fromUid', '==', uid).get(),
    requests.where('toUid', '==', uid).get(),
  ]);
  const partners = [
    ...sent.docs.filter((d) => d.get('status') === 'accepted').map((d) => String(d.get('toUid'))),
    ...received.docs.filter((d) => d.get('status') === 'accepted').map((d) => String(d.get('fromUid'))),
  ];
  for (const p of partners) {
    if (await hasCheckIn(db, p, date)) {
      const name = (await db.doc(`users/${p}`).get()).get('name');
      if (name) return String(name).split(' ')[0];
    }
  }
  return '';
}

export type SendPush = (db: Firestore, uid: string, tokens: string[], content: PushContent) => Promise<number>;

/**
 * Reminds everyone who is due now and has not checked in. `handled` remembers who is done for
 * the day, so the rest of the grace period costs nothing. Returns how many people were reminded.
 */
export async function runReminders(
  db: Firestore,
  devices: ReminderDevice[],
  now: number,
  handled: Set<string>,
  send: SendPush
): Promise<number> {
  const due = new Map<string, { uid: string; date: string; devices: ReminderDevice[] }>();
  for (const d of devices) {
    const date = dueDate(d, now);
    if (!date) continue;
    const key = `${d.uid}:${date}`;
    if (handled.has(key)) continue;
    const entry = due.get(key) || { uid: d.uid, date, devices: [] };
    entry.devices.push(d);
    due.set(key, entry);
  }

  let reminded = 0;
  for (const [key, { uid, date, devices: phones }] of due) {
    try {
      if (!(await hasCheckIn(db, uid, date))) {
        const partner = await partnerWhoCheckedIn(db, uid, date);
        const onStreak = !partner && (await hasCheckIn(db, uid, dayBefore(date)));
        // create() fails when today's reminder already went out (e.g. before a restart).
        const isNew = await db
          .doc(`push_log/reminder:${uid}:${date}`)
          .create({ sentAt: new Date(now).toISOString(), to: uid, kind: 'reminder' })
          .then(() => true)
          .catch((err) => {
            if (err?.code === 6) return false; // ALREADY_EXISTS
            throw err;
          });
        if (isNew) {
          handled.add(key);
          const byLang = new Map<string, string[]>();
          for (const p of phones) byLang.set(p.lang || 'uz', [...(byLang.get(p.lang || 'uz') || []), p.token]);
          for (const [lang, tokens] of byLang) {
            await send(db, uid, tokens, { ...reminderText(lang, partner, onStreak), screen: 'checkin' });
          }
          reminded += 1;
        }
      }
      handled.add(key);
    } catch (err) {
      // Not marked as handled unless already logged: the next minute tries again.
      console.error(`[reminders] ${uid} failed:`, err);
    }
  }
  return reminded;
}

/** Runs only where REMINDERS_ENABLED=1 (the server), so a local API never pushes to real people. */
export function startReminders(): void {
  if (process.env.REMINDERS_ENABLED !== '1' || !getAdminApp()) {
    console.log('[reminders] off');
    return;
  }
  const db = getFirestore(getAdminApp()!);
  let devices: ReminderDevice[] = [];
  const handled = new Set<string>();
  let running = false;

  const listen = () => {
    db.collectionGroup('devices').onSnapshot(
      (snap) => {
        devices = snap.docs.map((d) => ({ ...d.data(), uid: d.ref.parent.parent!.id, token: d.id }));
      },
      (err) => {
        console.error('[reminders] listener stopped, retrying in a minute:', err);
        setTimeout(listen, 60_000);
      }
    );
  };
  listen();

  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const now = Date.now();
      const old = new Date(now - 3 * DAY_MS).toISOString().slice(0, 10);
      for (const key of handled) if (key.slice(-10) < old) handled.delete(key);
      const n = await runReminders(db, devices, now, handled, (d, uid, tokens, content) =>
        pushToTokens(d, uid, tokens, content, { ttlMs: 2 * 60 * 60 * 1000 })
      );
      if (n) console.log(`[reminders] reminded ${n}`);
    } finally {
      running = false;
    }
  }, 60_000);
  console.log('[reminders] on');
}
