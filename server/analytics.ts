import crypto from 'crypto';
import { Express, Request, Response } from 'express';
import { FieldValue, Firestore, getFirestore } from 'firebase-admin/firestore';
import { AuthedRequest, getAdminApp, requireAuth } from './firebaseAdmin';
import { rateLimit } from './rateLimit';
import { analysisMessage, handleAgentCallback, handleAgentCommand, loadAgentUsers, startLiveFeed, summarize } from './adminAgent';
import { BotCommand, botRunning, sendBotMessage, setBotCallbackHandler, setBotCommandHandler } from './telegramBot';
import { usageDay } from './tiers';

/**
 * Product analytics, kept on our own server (no third party).
 *
 *  - The app sends what people do (POST /api/events): `analytics_events/{id}` one per event,
 *    `analytics_users/{uid}` the days the person used the app. Apps have no access (rules).
 *  - The numbers that matter are computed from the real data as well (users, check-ins,
 *    partner requests, the phones' last opening), so they also cover the time before the app
 *    sent events.
 *  - Admins get them in Telegram: /stats any time and a report every morning at 09:00 Tashkent.
 *    A chat becomes admin with `/admin <ADMIN_CLAIM_CODE>`; the list is in `admin/telegram`.
 *    GET /api/admin/stats gives the same as JSON with `Authorization: Bearer <ADMIN_STATS_TOKEN>`.
 *
 * Every read is a full scan: fine for thousands of users, worth daily rollups beyond that.
 */

const DAY_MS = 86_400_000;

// --- Events from the app ---

export const EVENT_NAMES = [
  'app_open',
  'sign_up',
  'goal_setup_done',
  'goal_post_created',
  'task_created',
  'task_completed',
  'ai_plan',
  'match_viewed',
  'request_sent',
  'partner_connected',
  'checkin',
  'team_joined',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

/** Props are for counting only: short codes, never what people wrote. */
const PROP_KEYS = new Set(['provider', 'source', 'proof', 'first', 'kind']);
const MAX_EVENTS = 50;
const MAX_AGE_DAYS = 14;

export interface CleanEvent {
  name: EventName;
  at: string;
  day: string;
  props: Record<string, string | number | boolean>;
}

export function cleanEvents(raw: unknown, now = Date.now()): CleanEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: CleanEvent[] = [];
  for (const e of raw.slice(0, MAX_EVENTS)) {
    if (!e || typeof e !== 'object') continue;
    const { name, at, props } = e as { name?: unknown; at?: unknown; props?: unknown };
    if (!EVENT_NAMES.includes(name as EventName)) continue;
    let ms = typeof at === 'string' ? Date.parse(at) : NaN;
    if (Number.isNaN(ms) || ms > now) ms = now;
    if (now - ms > MAX_AGE_DAYS * DAY_MS) continue;
    const clean: CleanEvent['props'] = {};
    if (props && typeof props === 'object') {
      for (const [k, v] of Object.entries(props as Record<string, unknown>)) {
        if (!PROP_KEYS.has(k)) continue;
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) clean[k] = v;
        else if (typeof v === 'string' && /^[\w.-]{1,24}$/.test(v)) clean[k] = v;
      }
    }
    out.push({ name: name as EventName, at: new Date(ms).toISOString(), day: usageDay(ms), props: clean });
  }
  return out;
}

export interface EventMeta {
  v?: string;
  lang?: string;
  platform?: string;
}

const short = (v: unknown, re: RegExp) => (typeof v === 'string' && re.test(v) ? v : null);

export async function recordEvents(db: Firestore, uid: string, events: CleanEvent[], meta: EventMeta, now = Date.now()) {
  if (!events.length) return;
  const v = short(meta.v, /^\d{1,3}(\.\d{1,3}){1,2}$/);
  const lang = short(meta.lang, /^(uz|ru|en)$/);
  const platform = short(meta.platform, /^(android|ios|web)$/);
  const batch = db.batch();
  for (const e of events) {
    batch.create(db.collection('analytics_events').doc(), { uid, ...e, v });
  }
  batch.set(
    db.doc(`analytics_users/${uid}`),
    {
      days: FieldValue.arrayUnion(...new Set(events.map((e) => e.day))),
      lastSeen: new Date(now).toISOString(),
      ...(v ? { v } : {}),
      ...(lang ? { lang } : {}),
      ...(platform ? { platform } : {}),
    },
    { merge: true }
  );
  await batch.commit();
}

// --- The numbers ---

export interface StatsInput {
  now: number;
  users: { uid: string; createdAt: number | null }[];
  checkins: { uid: string; date: string; proof: boolean; verified: boolean }[];
  requests: { fromUid: string; toUid: string; status: string; createdAt: number | null }[];
  /** analytics_users/{uid}.days */
  activeDays: Record<string, string[]>;
  /** Last opening of the app on any of the person's phones (users/{uid}/devices). */
  lastSeen: Record<string, number>;
  /** analytics_events of the last 7 days. */
  events: { name: string; day: string }[];
}

export interface Ratio {
  n: number;
  of: number;
}

export interface Stats {
  today: string;
  users: { total: number; today: number; week: number; prevWeek: number };
  active: { today: number; week: number; month: number };
  checkins: { today: number; week: number; weekPeople: number; withProof: Ratio; verified: Ratio };
  partners: { pairs: number; livePairs: number; pending: number; sentWeek: number; accepted: Ratio };
  funnel: { signedUp: number; looked: number; partnered: number; checkedIn: number; habit: number };
  retention: { d1: Ratio; d7: Ratio; d30: Ratio };
  days: { day: string; newUsers: number; active: number; checkins: number }[];
  events: Record<string, number>;
}

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

export function computeStats(input: StatsInput): Stats {
  const today = usageDay(input.now);
  const weekStart = addDays(today, -6);
  const monthStart = addDays(today, -29);
  const signup = new Map(input.users.map((u) => [u.uid, u.createdAt === null ? null : usageDay(u.createdAt)]));

  // A day counts as active when the person opened the app, sent an event, checked in or signed up.
  const active = new Map<string, Set<string>>();
  for (const u of input.users) active.set(u.uid, new Set(signup.get(u.uid) ? [signup.get(u.uid)!] : []));
  const mark = (uid: string, day: string) => active.get(uid)?.add(day);
  for (const [uid, days] of Object.entries(input.activeDays)) days.forEach((d) => mark(uid, d));
  for (const [uid, ms] of Object.entries(input.lastSeen)) mark(uid, usageDay(ms));
  for (const c of input.checkins) mark(c.uid, c.date);

  const activeSince = (from: string) => [...active.values()].filter((s) => [...s].some((d) => d >= from && d <= today)).length;
  const newOn = (from: string, to: string) => [...signup.values()].filter((d) => d !== null && d >= from && d <= to).length;

  const known = (c: { uid: string }) => signup.has(c.uid);
  const checkins = input.checkins.filter((c) => known(c) && c.date <= today);
  const week = checkins.filter((c) => c.date >= weekStart);
  const checkedInThisWeek = new Set(week.map((c) => c.uid));
  const weekCount = new Map<string, number>();
  week.forEach((c) => weekCount.set(c.uid, (weekCount.get(c.uid) || 0) + 1));

  const requests = input.requests.filter((r) => signup.has(r.fromUid) && signup.has(r.toUid));
  const current = requests.filter((r) => r.status === 'accepted');
  const partnered = new Set(current.flatMap((r) => [r.fromUid, r.toUid]));
  const decidedWindow = requests.filter(
    (r) => r.createdAt !== null && input.now - r.createdAt <= 30 * DAY_MS && input.now - r.createdAt >= DAY_MS
  );

  const retained = (from: number, to: number, minAge: number): Ratio => {
    let n = 0;
    let of = 0;
    for (const [uid, start] of signup) {
      if (!start || daysBetween(start, today) < minAge) continue;
      of += 1;
      if ([...active.get(uid)!].some((d) => daysBetween(start, d) >= from && daysBetween(start, d) <= to)) n += 1;
    }
    return { n, of };
  };

  const events: Record<string, number> = {};
  for (const e of input.events) if (e.day >= weekStart) events[e.name] = (events[e.name] || 0) + 1;

  return {
    today,
    users: {
      total: input.users.length,
      today: newOn(today, today),
      week: newOn(weekStart, today),
      prevWeek: newOn(addDays(today, -13), addDays(today, -7)),
    },
    active: { today: activeSince(today), week: activeSince(weekStart), month: activeSince(monthStart) },
    checkins: {
      today: checkins.filter((c) => c.date === today).length,
      week: week.length,
      weekPeople: checkedInThisWeek.size,
      withProof: { n: week.filter((c) => c.proof).length, of: week.length },
      verified: { n: week.filter((c) => c.verified).length, of: week.length },
    },
    partners: {
      pairs: current.length,
      livePairs: current.filter((r) => checkedInThisWeek.has(r.fromUid) && checkedInThisWeek.has(r.toUid)).length,
      pending: requests.filter((r) => r.status === 'pending').length,
      sentWeek: requests.filter((r) => r.createdAt !== null && input.now - r.createdAt <= 7 * DAY_MS).length,
      accepted: { n: decidedWindow.filter((r) => r.status === 'accepted' || r.status === 'ended').length, of: decidedWindow.length },
    },
    funnel: {
      signedUp: input.users.length,
      looked: new Set(requests.flatMap((r) => [r.fromUid, r.toUid])).size,
      partnered: partnered.size,
      checkedIn: new Set(checkins.map((c) => c.uid)).size,
      habit: [...weekCount.values()].filter((n) => n >= 3).length,
    },
    // D1: came back the next day. D7 / D30: still came back a week / a month later.
    retention: { d1: retained(1, 1, 2), d7: retained(7, Infinity, 7), d30: retained(30, Infinity, 30) },
    days: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(weekStart, i);
      return {
        day,
        newUsers: newOn(day, day),
        active: [...active.values()].filter((s) => s.has(day)).length,
        checkins: checkins.filter((c) => c.date === day).length,
      };
    }),
    events,
  };
}

// --- The Telegram text ---

const pct = (r: Ratio) => (r.of ? `${Math.round((r.n / r.of) * 100)}%` : '—');
const pctOf = (n: number, of: number) => pct({ n, of });

const EVENT_LABELS: Partial<Record<EventName, string>> = {
  app_open: 'ilova ochildi',
  goal_setup_done: 'maqsad tanlandi',
  goal_post_created: 'maqsad e’loni',
  ai_plan: 'AI reja',
  match_viewed: 'mos odamlar ko‘rildi',
  request_sent: 'sherik so‘rovi',
  partner_connected: 'sherik qabul qilindi',
  checkin: 'check-in',
  team_joined: 'jamoaga qo‘shildi',
  task_completed: 'vazifa bajarildi',
};

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const dayLabel = (day: string) => `${Number(day.slice(8))}-${MONTHS[Number(day.slice(5, 7)) - 1]}`;

export function statsMessage(s: Stats): string {
  const f = s.funnel;
  const step = (label: string, n: number) => `  ${label}: <b>${n}</b> (${pctOf(n, f.signedUp)})`;
  const r = s.retention;
  const ret = (label: string, x: Ratio) => `${label} <b>${pct(x)}</b> (${x.n}/${x.of})`;
  const table = [
    'kun     yangi faol check-in',
    ...s.days.map((d) => `${d.day.slice(5)}   ${String(d.newUsers).padStart(5)} ${String(d.active).padStart(4)} ${String(d.checkins).padStart(8)}`),
  ].join('\n');
  const used = Object.entries(s.events)
    .filter(([name]) => EVENT_LABELS[name as EventName])
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => `${EVENT_LABELS[name as EventName]} ${n}`)
    .join(' · ');

  return [
    `📊 <b>Grow Mate</b> · ${dayLabel(s.today)}`,
    '',
    `👥 Foydalanuvchilar: <b>${s.users.total}</b>`,
    `  yangi: bugun +${s.users.today} · 7 kunda +${s.users.week} (oldingi 7 kunda +${s.users.prevWeek})`,
    `🔥 Faol: bugun <b>${s.active.today}</b> · 7 kunda <b>${s.active.week}</b> · 30 kunda <b>${s.active.month}</b>`,
    '',
    `⭐ <b>Asosiy ko‘rsatkich</b>: tirik juftliklar <b>${s.partners.livePairs}</b> / ${s.partners.pairs} (${pctOf(s.partners.livePairs, s.partners.pairs)})`,
    '  (ikkala sherik ham oxirgi 7 kunda check-in qilgan)',
    '',
    `✅ Check-in: bugun <b>${s.checkins.today}</b> · 7 kunda <b>${s.checkins.week}</b> (${s.checkins.weekPeople} kishi)`,
    `  isbot bilan ${pct(s.checkins.withProof)} · sherik tasdiqlagan ${pct(s.checkins.verified)}`,
    `🤝 Sherik so‘rovlari: 7 kunda ${s.partners.sentWeek} · javob kutayotgan ${s.partners.pending} · qabul qilinadi ${pct(s.partners.accepted)}`,
    '',
    '🪜 <b>Voronka</b> (hamma foydalanuvchilar)',
    step('ro‘yxatdan o‘tgan', f.signedUp),
    step('sherik qidirgan', f.looked),
    step('hozir sherigi bor', f.partnered),
    step('kamida 1 check-in', f.checkedIn),
    step('7 kunda 3+ check-in', f.habit),
    '',
    `🔁 <b>Qaytish</b>: ${ret('ertasi kuni', r.d1)} · ${ret('7+ kundan keyin', r.d7)} · ${ret('30+ kundan keyin', r.d30)}`,
    '',
    `<pre>${table}</pre>`,
    ...(used ? ['', `📱 Ilovada (7 kun): ${used}`] : []),
  ].join('\n');
}

// --- Reading Firestore ---

const toMs = (v: unknown): number | null => {
  if (v && typeof (v as { toMillis?: unknown }).toMillis === 'function') return (v as { toMillis: () => number }).toMillis();
  if (typeof v === 'string') {
    const ms = Date.parse(v);
    return Number.isNaN(ms) ? null : ms;
  }
  return null;
};

export async function loadStatsInput(db: Firestore, now = Date.now()): Promise<StatsInput> {
  const since = new Date(now - 8 * DAY_MS).toISOString();
  const [users, checkins, requests, analyticsUsers, devices, events] = await Promise.all([
    db.collection('users').select('createdAt').get(),
    db.collectionGroup('checkins').select('uid', 'date', 'proofType', 'verifiedBy').get(),
    db.collection('connection_requests').select('fromUid', 'toUid', 'status', 'createdAt').get(),
    db.collection('analytics_users').select('days').get(),
    db.collectionGroup('devices').select('updatedAt').get(),
    db.collection('analytics_events').where('at', '>=', since).select('name', 'day').get(),
  ]);
  const lastSeen: Record<string, number> = {};
  for (const d of devices.docs) {
    const uid = d.ref.parent.parent?.id;
    const ms = toMs(d.get('updatedAt'));
    if (uid && ms !== null && ms <= now) lastSeen[uid] = Math.max(lastSeen[uid] || 0, ms);
  }
  return {
    now,
    users: users.docs.map((d) => ({ uid: d.id, createdAt: toMs(d.get('createdAt')) })),
    checkins: checkins.docs.map((d) => ({
      uid: String(d.get('uid') || d.ref.parent.parent?.id || ''),
      date: String(d.get('date') || d.id),
      proof: !['none', undefined, null, ''].includes(d.get('proofType')),
      verified: Boolean(d.get('verifiedBy')),
    })),
    requests: requests.docs.map((d) => ({
      fromUid: String(d.get('fromUid') || ''),
      toUid: String(d.get('toUid') || ''),
      status: String(d.get('status') || ''),
      createdAt: toMs(d.get('createdAt')),
    })),
    activeDays: Object.fromEntries(analyticsUsers.docs.map((d) => [d.id, (d.get('days') as string[]) || []])),
    lastSeen,
    events: events.docs.map((d) => ({ name: String(d.get('name')), day: String(d.get('day')) })),
  };
}

export async function currentStats(db: Firestore, now = Date.now()): Promise<Stats> {
  return computeStats(await loadStatsInput(db, now));
}

// --- Admins in Telegram ---

const adminDoc = (db: Firestore) => db.doc('admin/telegram');

async function adminChats(db: Firestore): Promise<number[]> {
  const ids = (await adminDoc(db).get()).get('chatIds');
  return Array.isArray(ids) ? ids.filter((n): n is number => typeof n === 'number') : [];
}

const sameSecret = (a: string, b: string) => {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
};

const claimTries = new Map<number, { count: number; resetAt: number }>();

export async function handleAdminCommand(db: Firestore, cmd: BotCommand): Promise<void> {
  const [command, ...args] = cmd.text.split(/\s+/);
  const name = command.toLowerCase().replace(/@.*$/, '');

  if (name === '/admin') {
    const now = Date.now();
    const tries = claimTries.get(cmd.chatId);
    const entry = !tries || now > tries.resetAt ? { count: 0, resetAt: now + 3_600_000 } : tries;
    entry.count += 1;
    claimTries.set(cmd.chatId, entry);
    const code = process.env.ADMIN_CLAIM_CODE?.trim() || '';
    if (entry.count > 5 || code.length < 8 || !sameSecret(args[0] || '', code)) {
      await sendBotMessage(cmd.chatId, 'Kod noto‘g‘ri.');
      return;
    }
    await adminDoc(db).set({ chatIds: FieldValue.arrayUnion(cmd.chatId) }, { merge: true });
    await sendBotMessage(
      cmd.chatId,
      `✅ Siz endi Grow Mate admini siz.\n\n${ADMIN_HELP}`
    );
    return;
  }

  const admins = await adminChats(db);
  if (!admins.includes(cmd.chatId)) {
    // The admin commands are no secret; saying so beats silence (an admin who has not claimed yet).
    if (ADMIN_COMMANDS.has(name)) await sendBotMessage(cmd.chatId, 'Bu buyruq faqat adminlar uchun. Admin bo‘lish: /admin KOD');
    return;
  }

  if (name === '/yordam' || name === '/help') {
    await sendBotMessage(cmd.chatId, ADMIN_HELP);
  } else if (name === '/stats') {
    await sendBotMessage(cmd.chatId, '⏳ Hisoblanmoqda…');
    await sendBotMessage(cmd.chatId, statsMessage(await currentStats(db)));
  } else if (name === '/report_off' || name === '/report_on') {
    const on = name === '/report_on';
    await adminDoc(db).set({ muted: on ? FieldValue.arrayRemove(cmd.chatId) : FieldValue.arrayUnion(cmd.chatId) }, { merge: true });
    await sendBotMessage(cmd.chatId, on ? 'Ertalabki hisobot yoqildi.' : 'Ertalabki hisobot o‘chirildi. Qayta yoqish: /report_on');
  } else {
    await handleAgentCommand(db, cmd.chatId, name, args);
  }
}

const ADMIN_COMMANDS = new Set([
  '/stats', '/yordam', '/help', '/report_off', '/report_on', '/odamlar', '/users', '/qidir', '/tahlil', '/jonli_off', '/jonli_on',
]);

const ADMIN_HELP = [
  '/stats: umumiy statistika',
  '/odamlar: hamma foydalanuvchilar, har birining kartasi',
  '/qidir ism: odamni ismi bo‘yicha topish',
  '/tahlil: kim yangi, kim sustlashyapti, kim faol',
  '/jonli_off, /jonli_on: check-in xabarlarini o‘chirish / yoqish',
  '/report_off, /report_on: ertalabki hisobot',
  '',
  'Yangi odam qo‘shilganda va har bir check-in’da xabar keladi. Har kuni 09:00 da (Toshkent) hisobot va tahlil keladi.',
].join('\n');

/** Every morning at 09:00 in Tashkent, once a day even across restarts. */
const REPORT_HOUR = 9;

async function sendDailyReport(db: Firestore, now = Date.now()) {
  const local = new Date(now + 5 * 3_600_000);
  if (local.getUTCHours() !== REPORT_HOUR) return;
  const day = usageDay(now);
  const ref = adminDoc(db);
  const send = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.get('lastReport') === day) return null;
    tx.set(ref, { lastReport: day }, { merge: true });
    const muted = (snap.get('muted') as number[]) || [];
    return ((snap.get('chatIds') as number[]) || []).filter((id) => !muted.includes(id));
  });
  if (!send?.length) return;
  const text = statsMessage(await currentStats(db, now));
  const analysis = analysisMessage((await loadAgentUsers(db, now)).map((u) => summarize(u, now)), now);
  for (const chatId of send) {
    await sendBotMessage(chatId, text);
    await sendBotMessage(chatId, analysis);
  }
}

export function startAnalyticsBot() {
  const app = getAdminApp();
  if (!app || !botRunning()) return;
  const db = getFirestore(app);
  setBotCommandHandler((cmd) => handleAdminCommand(db, cmd));
  setBotCallbackHandler(async (cb) => {
    if ((await adminChats(db)).includes(cb.chatId)) await handleAgentCallback(db, cb);
  });
  startLiveFeed(db);
  setInterval(() => {
    sendDailyReport(db).catch((err) => console.error('[analytics] daily report failed', err));
  }, 60_000).unref();
}

// --- HTTP ---

const eventsLimiter = rateLimit({ name: 'events', windowMs: 10 * 60 * 1000, max: 300 });
const statsLimiter = rateLimit({ name: 'admin_stats', windowMs: 10 * 60 * 1000, max: 30 });

export function registerAnalyticsRoutes(app: Express) {
  app.post('/api/events', eventsLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.firebaseUser!.uid;
    const events = cleanEvents(req.body?.events);
    try {
      await recordEvents(getFirestore(getAdminApp()!), uid, events, req.body || {});
      return res.json({ ok: true, saved: events.length });
    } catch (err) {
      console.error('[analytics] events not saved', err);
      return res.status(500).json({ error: 'EVENTS_FAILED' });
    }
  });

  app.get('/api/admin/stats', statsLimiter, async (req: Request, res: Response) => {
    const token = process.env.ADMIN_STATS_TOKEN?.trim() || '';
    const given = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (token.length < 16 || !sameSecret(given, token)) return res.status(404).json({ error: 'NOT_FOUND' });
    const adminApp = getAdminApp();
    if (!adminApp) return res.status(503).json({ error: 'AUTH_NOT_CONFIGURED' });
    try {
      return res.json(await currentStats(getFirestore(adminApp)));
    } catch (err) {
      console.error('[analytics] stats failed', err);
      return res.status(500).json({ error: 'STATS_FAILED' });
    }
  });
}

/** Account deletion (server/account.ts) takes this person's analytics with it. */
export async function deleteAnalytics(db: Firestore, uid: string) {
  const events = await db.collection('analytics_events').where('uid', '==', uid).get();
  await Promise.all([...events.docs.map((d) => d.ref.delete()), db.doc(`analytics_users/${uid}`).delete()]);
}
