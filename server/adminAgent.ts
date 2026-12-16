import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { FieldValue, Firestore } from 'firebase-admin/firestore';
import { addDays } from './analytics';
import { BotCallback, BotButton, answerBotCallback, sendBotFile, sendBotMessage } from './telegramBot';
import { usageDay } from './tiers';

/**
 * The admins' agent in Telegram: who joins, what each person does, and what that means.
 *
 *  - A new person: a message at once (name, sign-in, city, goal), with a button to their card.
 *  - Every check-in: who, how many tasks and minutes, proof, mood (/jonli_off silences these).
 *  - /odamlar: everyone, by how alive they are; a button opens one person's card.
 *  - /qidir <ism>: find a person by name.
 *  - /tahlil: who is new, who is slipping away, who is doing well; also every morning after /stats.
 *
 * What people wrote (task titles) and their proofs (photos, screenshots, voice) are shown only with
 * ADMIN_CONTENT=1 in the server .env: the privacy page (server/legalPages.ts) then tells users so.
 */

const DAY_MS = 86_400_000;

export const contentOn = () => process.env.ADMIN_CONTENT?.trim() === '1';

// --- What we know about one person ---

export interface AgentCheckin {
  date: string;
  items: { title: string; minutes: number }[];
  proofType: string;
  mood: string;
  verified: boolean;
}

export interface AgentUser {
  uid: string;
  name: string;
  createdAt: number | null;
  location?: string;
  age?: number;
  growth?: { area?: string; levelFrom?: string; levelTo?: string; pace?: string; plannedWeekdays?: number[] };
  trust?: number;
  tier: string;
  invited: number;
  checkins: AgentCheckin[];
  /** Days with any sign of use (analytics_users.days). */
  activeDays: string[];
  /** Last opening of the app on any phone, or last event. */
  lastSeen: number | null;
  v?: string;
  lang?: string;
  platform?: string;
  /** analytics_events of the last 14 days. */
  events: { name: string; day: string }[];
  partners: string[];
  sentPending: number;
  receivedPending: number;
}

export type Status = 'new' | 'active' | 'fading' | 'gone';

export interface UserSummary {
  user: AgentUser;
  status: Status;
  joined: string | null;
  daysSinceJoin: number | null;
  lastActive: string | null;
  daysSilent: number | null;
  activeDays7: number;
  activeDaysTotal: number;
  checkins7: number;
  checkinsTotal: number;
  minutes7: number;
  streak: number;
  proofShare: number | null;
  verifiedShare: number | null;
  tasksDone14: number;
  aiPlans14: number;
  insights: string[];
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

export function summarize(user: AgentUser, now = Date.now()): UserSummary {
  const today = usageDay(now);
  const joined = user.createdAt === null ? null : usageDay(user.createdAt);
  const checkins = user.checkins.filter((c) => c.date <= today).sort((a, b) => a.date.localeCompare(b.date));

  const days = new Set(user.activeDays.filter((d) => d <= today));
  if (joined) days.add(joined);
  if (user.lastSeen !== null && user.lastSeen <= now) days.add(usageDay(user.lastSeen));
  checkins.forEach((c) => days.add(c.date));
  for (const e of user.events) if (e.day <= today) days.add(e.day);
  const sorted = [...days].sort();
  const lastActive = sorted.length ? sorted[sorted.length - 1] : null;
  const daysSilent = lastActive ? daysBetween(lastActive, today) : null;
  const weekStart = addDays(today, -6);
  const week = checkins.filter((c) => c.date >= weekStart);

  // Check-ins in a row, ending today or yesterday (today may still come).
  const dates = new Set(checkins.map((c) => c.date));
  let streak = 0;
  for (let d = dates.has(today) ? today : addDays(today, -1); dates.has(d); d = addDays(d, -1)) streak += 1;

  const daysSinceJoin = joined ? daysBetween(joined, today) : null;
  const status: Status =
    daysSinceJoin !== null && daysSinceJoin <= 2 ? 'new' : daysSilent === null || daysSilent >= 7 ? 'gone' : daysSilent >= 3 ? 'fading' : 'active';

  const ratio = (n: number, of: number) => (of ? n / of : null);
  const s: UserSummary = {
    user,
    status,
    joined,
    daysSinceJoin,
    lastActive,
    daysSilent,
    activeDays7: sorted.filter((d) => d >= weekStart).length,
    activeDaysTotal: sorted.length,
    checkins7: week.length,
    checkinsTotal: checkins.length,
    minutes7: week.reduce((n, c) => n + c.items.reduce((m, it) => m + (Number(it.minutes) || 0), 0), 0),
    streak,
    proofShare: ratio(checkins.filter((c) => c.proofType && c.proofType !== 'none').length, checkins.length),
    verifiedShare: ratio(checkins.filter((c) => c.verified).length, checkins.length),
    tasksDone14: user.events.filter((e) => e.name === 'task_completed').length,
    aiPlans14: user.events.filter((e) => e.name === 'ai_plan').length,
    insights: [],
  };
  s.insights = insightsFor(s, checkins);
  return s;
}

/** Plain words about what the numbers mean for this person, most important first. */
function insightsFor(s: UserSummary, checkins: AgentCheckin[]): string[] {
  const out: string[] = [];
  const u = s.user;
  const onlyJoinDay = s.activeDaysTotal <= 1 && (s.daysSinceJoin ?? 0) >= 2;
  if (onlyJoinDay) out.push('🚪 Ro‘yxatdan o‘tgan kunidan keyin qaytmagan.');
  else if (s.status === 'gone') out.push(`😴 ${s.daysSilent} kundan beri kirmagan: ketib qolgan.`);
  else if (s.status === 'fading') out.push(`⚠️ ${s.daysSilent} kundan beri kirmagan: hozir eslatish kerak.`);

  if (!u.growth?.area) out.push('🧭 Maqsad tanlamagan: boshlang‘ich sozlashda to‘xtagan.');
  if (!u.partners.length) {
    if (u.sentPending) out.push(`⏳ Sherik so‘rovi javobsiz turibdi (${u.sentPending}).`);
    else if (u.growth?.area) out.push('🤝 Sherigi yo‘q va so‘rov yubormagan.');
  }
  if (u.receivedPending) out.push(`📨 Unga kelgan ${u.receivedPending} ta sherik so‘roviga javob bermagan.`);
  if (u.partners.length && s.checkins7 === 0 && (s.daysSinceJoin ?? 0) >= 3) out.push('🔕 Sherigi bor, lekin 7 kunda check-in qilmagan.');

  if (s.streak >= 5) out.push(`🔥 ${s.streak} kun ketma-ket check-in!`);
  else if (s.checkins7 >= 3) out.push('💪 Odat shakllanmoqda: 7 kunda 3+ check-in.');

  const planned = u.growth?.plannedWeekdays?.length || 0;
  if (planned && (s.daysSinceJoin ?? 0) >= 7 && s.checkins7 < planned) {
    out.push(`📉 Rejada haftasiga ${planned} kun, amalda ${s.checkins7} ta check-in.`);
  }
  if (s.checkinsTotal >= 3 && s.proofShare !== null && s.proofShare < 0.2) out.push('📷 Check-in qiladi, lekin deyarli isbot qo‘shmaydi.');
  const lastMoods = checkins.slice(-3).map((c) => c.mood);
  if (lastMoods.length === 3 && lastMoods.every((m) => m === 'hard')) out.push('😣 Oxirgi 3 check-in’da kayfiyat “qiyin”: qo‘llab-quvvatlash kerak.');
  if (s.user.invited >= 1) out.push(`🎁 ${s.user.invited} ta do‘stini taklif qilgan.`);
  return out;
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

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/**
 * Everyone at once: full scans, like the /stats numbers. Fine for thousands of people; past that,
 * a card should read only its own person.
 */
export async function loadAgentUsers(db: Firestore, now = Date.now()): Promise<AgentUser[]> {
  const since = new Date(now - 15 * DAY_MS).toISOString();
  const [users, checkins, requests, analyticsUsers, devices, events, referrals] = await Promise.all([
    db.collection('users').select('name', 'createdAt', 'location', 'age', 'growth', 'trust', 'tier', 'isPro').get(),
    db.collectionGroup('checkins').select('uid', 'date', 'items', 'proofType', 'mood', 'verifiedBy').get(),
    db.collection('connection_requests').select('fromUid', 'toUid', 'status').get(),
    db.collection('analytics_users').get(),
    db.collectionGroup('devices').select('updatedAt').get(),
    db.collection('analytics_events').where('at', '>=', since).select('uid', 'name', 'day').get(),
    db.collection('referral_status').get(),
  ]);

  const names = new Map(users.docs.map((d) => [d.id, str(d.get('name')) || 'Ismsiz']));
  const byUid = new Map<string, AgentUser>();
  for (const d of users.docs) {
    const growth = d.get('growth');
    const ref = referrals.docs.find((r) => r.id === d.id);
    byUid.set(d.id, {
      uid: d.id,
      name: names.get(d.id)!,
      createdAt: toMs(d.get('createdAt')),
      location: str(d.get('location')),
      age: typeof d.get('age') === 'number' ? d.get('age') : undefined,
      growth: growth && typeof growth === 'object' ? growth : undefined,
      trust: typeof d.get('trust') === 'number' ? d.get('trust') : undefined,
      tier: str(ref?.get('tier')) || str(d.get('tier')) || (d.get('isPro') === true ? 'pro' : 'free'),
      invited: Number(ref?.get('count') || 0),
      checkins: [],
      activeDays: [],
      lastSeen: null,
      events: [],
      partners: [],
      sentPending: 0,
      receivedPending: 0,
    });
  }

  for (const c of checkins.docs) {
    const uid = String(c.get('uid') || c.ref.parent.parent?.id || '');
    const items = Array.isArray(c.get('items')) ? (c.get('items') as unknown[]) : [];
    byUid.get(uid)?.checkins.push({
      date: String(c.get('date') || c.id),
      items: items.map((it) => ({
        title: String((it as { title?: unknown })?.title || ''),
        minutes: Number((it as { minutes?: unknown })?.minutes) || 0,
      })),
      proofType: String(c.get('proofType') || 'none'),
      mood: String(c.get('mood') || ''),
      verified: Boolean(c.get('verifiedBy')),
    });
  }
  for (const r of requests.docs) {
    const from = byUid.get(String(r.get('fromUid')));
    const to = byUid.get(String(r.get('toUid')));
    const status = String(r.get('status'));
    if (!from || !to) continue;
    if (status === 'accepted') {
      from.partners.push(to.name);
      to.partners.push(from.name);
    } else if (status === 'pending') {
      from.sentPending += 1;
      to.receivedPending += 1;
    }
  }
  for (const a of analyticsUsers.docs) {
    const u = byUid.get(a.id);
    if (!u) continue;
    u.activeDays = (a.get('days') as string[]) || [];
    u.lastSeen = toMs(a.get('lastSeen'));
    u.v = str(a.get('v'));
    u.lang = str(a.get('lang'));
    u.platform = str(a.get('platform'));
  }
  for (const d of devices.docs) {
    const u = byUid.get(d.ref.parent.parent?.id || '');
    const ms = toMs(d.get('updatedAt'));
    if (u && ms !== null && ms <= now) u.lastSeen = Math.max(u.lastSeen || 0, ms);
  }
  for (const e of events.docs) byUid.get(String(e.get('uid')))?.events.push({ name: String(e.get('name')), day: String(e.get('day')) });
  return [...byUid.values()];
}

export interface Proof {
  date: string;
  dataUrl: string;
}

/** The person's latest proofs, newest first. */
export async function loadProofs(db: Firestore, uid: string, count = 5): Promise<Proof[]> {
  // The ids are the days: list them (no data read), then read only the newest few.
  const refs = (await db.collection(`users/${uid}/proofs`).listDocuments()).sort((a, b) => b.id.localeCompare(a.id)).slice(0, count);
  if (!refs.length) return [];
  const snaps = await db.getAll(...refs);
  return snaps.map((d) => ({ date: d.id, dataUrl: String(d.get('dataUrl') || '') })).filter((p) => p.dataUrl.startsWith('data:'));
}

// --- Words ---

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
const dayLabel = (day: string) => `${Number(day.slice(8))}-${MONTHS[Number(day.slice(5, 7)) - 1]}`;
const STATUS_ICON: Record<Status, string> = { new: '🆕', active: '🟢', fading: '🟡', gone: '🔴' };
const STATUS_WORD: Record<Status, string> = { new: 'yangi', active: 'faol', fading: 'sustlashmoqda', gone: 'ketgan' };
const AREA: Record<string, string> = {
  ielts: 'IELTS',
  coding: 'Dasturlash',
  sport: 'Sport',
  reading: 'Kitob o‘qish',
  language: 'Til o‘rganish',
  business: 'Biznes',
};
const PROOF: Record<string, string> = { none: 'isbotsiz', screen: 'skrinshot', photo: 'foto', audio: 'ovoz' };
const MOOD: Record<string, string> = { hard: '😣 qiyin', ok: '😐 o‘rtacha', good: '🙂 yaxshi', great: '🤩 a’lo' };
const TIER: Record<string, string> = { pro: ' · PRO', ultra: ' · ULTRA' };

const provider = (uid: string) => (uid.startsWith('tg_') ? 'Telegram' : 'Google');
const silent = (s: UserSummary) =>
  s.daysSilent === null ? 'hech qachon' : s.daysSilent === 0 ? 'bugun' : s.daysSilent === 1 ? 'kecha' : `${s.daysSilent} kun oldin`;
const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

export function goalLine(u: AgentUser): string {
  const g = u.growth;
  if (!g?.area) return 'maqsad tanlanmagan';
  const levels = g.levelFrom || g.levelTo ? ` (${esc(g.levelFrom || '?')} → ${esc(g.levelTo || '?')})` : '';
  return `${AREA[g.area] || esc(g.area)}${levels}`;
}

export function joinMessage(u: AgentUser, total: number): string {
  return [
    `🆕 <b>Yangi foydalanuvchi</b>: ${esc(u.name)}`,
    `${provider(u.uid)} orqali${u.location ? ` · ${esc(u.location)}` : ''}${u.age ? ` · ${u.age} yosh` : ''}`,
    `🎯 ${goalLine(u)}`,
    `👥 Endi jami: <b>${total}</b>`,
  ].join('\n');
}

export function checkinMessage(name: string, c: AgentCheckin, again: boolean, showContent: boolean): string {
  const minutes = c.items.reduce((n, it) => n + (Number(it.minutes) || 0), 0);
  const lines = [
    `✅ <b>${esc(name)}</b> ${again ? 'check-in’ni yangiladi' : 'check-in qildi'}`,
    `${c.items.length} ta vazifa · ${minutes} daq · ${PROOF[c.proofType] || esc(c.proofType)}${c.mood ? ` · ${MOOD[c.mood] || ''}` : ''}`,
  ];
  if (showContent) for (const it of c.items.slice(0, 10)) lines.push(`  • ${esc(it.title)}${it.minutes ? ` (${it.minutes} daq)` : ''}`);
  return lines.join('\n');
}

export function userCard(s: UserSummary, showContent: boolean): string {
  const u = s.user;
  const g = u.growth;
  const lines = [
    `${STATUS_ICON[s.status]} <b>${esc(u.name)}</b>${TIER[u.tier] || ''} · ${STATUS_WORD[s.status]}`,
    `${provider(u.uid)}${u.location ? ` · ${esc(u.location)}` : ''}${u.age ? ` · ${u.age} yosh` : ''}${u.platform ? ` · ${u.platform}` : ''}${u.v ? ` · ilova ${esc(u.v)}` : ''}`,
    `🎯 ${goalLine(u)}${g?.pace ? ` · sur’at: ${esc(g.pace)}` : ''}${g?.plannedWeekdays?.length ? ` · haftasiga ${g.plannedWeekdays.length} kun` : ''}`,
    '',
    `📅 Qo‘shilgan: ${s.joined ? `${dayLabel(s.joined)} (${s.daysSinceJoin} kun oldin)` : '—'}`,
    `👀 Oxirgi faollik: ${silent(s)}`,
    `🔥 Faol kunlar: 7 kunda <b>${s.activeDays7}</b> · jami ${s.activeDaysTotal}`,
    `✅ Check-in: 7 kunda <b>${s.checkins7}</b> (${s.minutes7} daq) · jami ${s.checkinsTotal} · ketma-ket ${s.streak}`,
    `📷 Isbot bilan ${pct(s.proofShare)} · sherik tasdiqlagan ${pct(s.verifiedShare)}${u.trust !== undefined ? ` · ishonch ${u.trust}` : ''}`,
    `🤝 Sherik: ${u.partners.length ? u.partners.map(esc).join(', ') : 'yo‘q'}${u.sentPending ? ` · yuborgan so‘rov ${u.sentPending}` : ''}${u.receivedPending ? ` · kelgan so‘rov ${u.receivedPending}` : ''}`,
    `📱 14 kunda: ${s.tasksDone14} vazifa bajarildi · AI reja ${s.aiPlans14} marta${u.invited ? ` · taklif qilgan ${u.invited}` : ''}`,
  ];

  const recent = [...u.checkins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  if (recent.length) {
    lines.push('', '<b>Oxirgi check-in’lar</b>');
    for (const c of recent) {
      const minutes = c.items.reduce((n, it) => n + (Number(it.minutes) || 0), 0);
      lines.push(`${dayLabel(c.date)}: ${c.items.length} vazifa, ${minutes} daq, ${PROOF[c.proofType] || c.proofType}${c.verified ? ', tasdiqlangan' : ''}`);
      if (showContent) for (const it of c.items.slice(0, 5)) lines.push(`   • ${esc(it.title)}`);
    }
  }
  if (s.insights.length) lines.push('', '🧠 <b>Tahlil</b>', ...s.insights);
  return lines.join('\n');
}

const ORDER: Record<Status, number> = { new: 0, active: 1, fading: 2, gone: 3 };

/** New first, then by how recently they were active. */
export function sortForList(list: UserSummary[]): UserSummary[] {
  return [...list].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || (a.daysSilent ?? 9999) - (b.daysSilent ?? 9999) || b.checkins7 - a.checkins7
  );
}

export const PAGE = 15;

export function listMessage(sorted: UserSummary[], page: number): { text: string; buttons: BotButton[][] } {
  const count = (st: Status) => sorted.filter((s) => s.status === st).length;
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const p = Math.min(Math.max(page, 0), pages - 1);
  const slice = sorted.slice(p * PAGE, (p + 1) * PAGE);
  const lines = [
    `👥 <b>Foydalanuvchilar</b>: ${sorted.length}`,
    `🆕 ${count('new')} · 🟢 ${count('active')} · 🟡 ${count('fading')} · 🔴 ${count('gone')}`,
    '',
    ...slice.map(
      (s, i) =>
        `${p * PAGE + i + 1}. ${STATUS_ICON[s.status]} <b>${esc(s.user.name)}</b> · ${silent(s)} · ${s.checkins7} check-in/7k${s.user.partners.length ? ' · 🤝' : ''}`
    ),
    '',
    pages > 1 ? `Sahifa ${p + 1}/${pages}. Kishini ko‘rish uchun pastdagi tugmani bosing.` : 'Kishini ko‘rish uchun pastdagi tugmani bosing.',
  ];
  const buttons: BotButton[][] = [];
  for (let i = 0; i < slice.length; i += 2) {
    buttons.push(slice.slice(i, i + 2).map((s) => ({ text: `${STATUS_ICON[s.status]} ${s.user.name.slice(0, 24)}`, data: `u:${s.user.uid}` })));
  }
  const nav: BotButton[] = [];
  if (p > 0) nav.push({ text: '⬅️ Oldingi', data: `p:${p - 1}` });
  if (p < pages - 1) nav.push({ text: 'Keyingi ➡️', data: `p:${p + 1}` });
  if (nav.length) buttons.push(nav);
  return { text: lines.join('\n'), buttons };
}

/** Who needs attention today: the agent's daily reading of everyone. */
export function analysisMessage(list: UserSummary[], now = Date.now()): string {
  const today = usageDay(now);
  const yesterday = addDays(today, -1);
  const names = (xs: UserSummary[], max = 8) =>
    xs.slice(0, max).map((s) => esc(s.user.name)).join(', ') + (xs.length > max ? ` va yana ${xs.length - max}` : '');

  const fresh = list.filter((s) => s.joined === today || s.joined === yesterday);
  const stars = [...list].filter((s) => s.checkins7 >= 3).sort((a, b) => b.checkins7 - a.checkins7 || b.streak - a.streak);
  // Was using the app (2+ active days or a partner), now 3–13 days quiet: still worth a nudge.
  const slipping = list
    .filter((s) => s.daysSilent !== null && s.daysSilent >= 3 && s.daysSilent <= 13 && (s.activeDaysTotal >= 2 || s.user.partners.length))
    .sort((a, b) => (a.daysSilent ?? 0) - (b.daysSilent ?? 0));
  const neverBack = list.filter((s) => s.activeDaysTotal <= 1 && (s.daysSinceJoin ?? 0) >= 2 && (s.daysSinceJoin ?? 99) <= 14);
  const noGoal = list.filter((s) => !s.user.growth?.area && s.status !== 'gone');
  const alone = list.filter((s) => s.user.growth?.area && !s.user.partners.length && s.status !== 'gone');
  const waiting = list.filter((s) => s.user.receivedPending > 0 && s.status !== 'gone');
  const hard = list.filter((s) => s.insights.some((i) => i.startsWith('😣')));

  const lines = [`🧠 <b>Tahlil</b> · ${dayLabel(today)}`, ''];
  const add = (icon: string, label: string, xs: UserSummary[], hint: string) => {
    if (xs.length) lines.push(`${icon} <b>${label}</b> (${xs.length}): ${names(xs)}`, `   ↳ ${hint}`);
  };
  add('🆕', 'Yangi qo‘shilganlar', fresh, 'birinchi check-in’gacha olib boring');
  add('⭐', 'Eng faollar', stars, '7 kunda 3+ check-in: ularning fikrini so‘rang');
  add('⚠️', 'Sustlashayotganlar', slipping, '3–13 kundan beri jim: shaxsan yozing yoki eslatma yuboring');
  add('🚪', 'Qaytmaganlar', neverBack, 'birinchi kunidan keyin kirmagan: boshlang‘ich qism nimadadir qiyin');
  add('🧭', 'Maqsad tanlamagan', noGoal, 'boshlang‘ich sozlashda to‘xtagan');
  add('🤝', 'Sherigi yo‘q', alone, 'mos sherik topishga yordam bering');
  add('📨', 'So‘rovga javob bermagan', waiting, 'ularga kelgan sherik so‘rovi kutib turibdi');
  add('😣', 'Qiyin kunlar', hard, 'oxirgi 3 check-in’da kayfiyat “qiyin”');
  if (lines.length === 2) lines.push('Hozircha alohida e’tibor kerak bo‘lgan odam yo‘q.');
  lines.push('', 'Hamma ro‘yxati: /odamlar · Qidirish: /qidir ism');
  return lines.join('\n');
}

// --- Proofs into Telegram ---

const run = (cmd: string, args: string[]) =>
  new Promise<boolean>((ok) => execFile(cmd, args, { timeout: 20_000 }, (err) => ok(!err)));

/** Sends one proof: photos as photos; voice as a voice note when ffmpeg can make it Ogg, else as a file. */
export async function sendProof(chatId: number, name: string, proof: Proof): Promise<boolean> {
  const m = /^data:([\w/+.-]+)(;[^,]*)?,(.*)$/s.exec(proof.dataUrl);
  if (!m) return false;
  const mime = m[1];
  const data = Buffer.from(m[3], (m[2] || '').includes('base64') ? 'base64' : 'utf8');
  const caption = `${esc(name)} · ${dayLabel(proof.date)}`;
  if (mime.startsWith('image/')) return sendBotFile(chatId, 'photo', data, `proof-${proof.date}.jpg`, mime, caption);

  const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') || mime.includes('aac') ? 'm4a' : mime.includes('mpeg') ? 'mp3' : 'webm';
  if (ext === 'ogg') return sendBotFile(chatId, 'voice', data, `proof-${proof.date}.ogg`, mime, caption);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gm-proof-'));
  try {
    const input = path.join(dir, `in.${ext}`);
    const output = path.join(dir, 'out.ogg');
    fs.writeFileSync(input, data);
    if (await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-vn', '-c:a', 'libopus', '-b:a', '32k', output])) {
      return sendBotFile(chatId, 'voice', fs.readFileSync(output), `proof-${proof.date}.ogg`, 'audio/ogg', caption);
    }
    return sendBotFile(chatId, 'document', data, `proof-${proof.date}.${ext}`, mime, caption);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// --- Commands and buttons ---

const adminDoc = (db: Firestore) => db.doc('admin/telegram');

async function everyone(db: Firestore) {
  const now = Date.now();
  return (await loadAgentUsers(db, now)).map((u) => summarize(u, now));
}

async function sendCard(db: Firestore, chatId: number, uid: string) {
  const s = (await everyone(db)).find((x) => x.user.uid === uid);
  if (!s) {
    await sendBotMessage(chatId, 'Bu foydalanuvchi topilmadi (hisobini o‘chirgan bo‘lishi mumkin).');
    return;
  }
  const show = contentOn();
  const buttons: BotButton[][] = [[{ text: '🔄 Yangilash', data: `u:${uid}` }]];
  if (show) buttons[0].unshift({ text: '📎 Isbotlar', data: `pf:${uid}` });
  await sendBotMessage(chatId, userCard(s, show), buttons);
}

/** Admin commands of the agent; true when the command was one of them. */
export async function handleAgentCommand(db: Firestore, chatId: number, name: string, args: string[]): Promise<boolean> {
  if (name === '/odamlar' || name === '/users') {
    const { text, buttons } = listMessage(sortForList(await everyone(db)), 0);
    await sendBotMessage(chatId, text, buttons);
  } else if (name === '/tahlil') {
    await sendBotMessage(chatId, analysisMessage(await everyone(db)));
  } else if (name === '/qidir') {
    const q = args.join(' ').trim().toLowerCase();
    if (!q) {
      await sendBotMessage(chatId, 'Ismni yozing: /qidir Ali');
      return true;
    }
    const found = sortForList(await everyone(db)).filter((s) => s.user.name.toLowerCase().includes(q) || s.user.uid.toLowerCase() === q);
    if (!found.length) await sendBotMessage(chatId, `“${esc(q)}” topilmadi.`);
    else if (found.length === 1) await sendCard(db, chatId, found[0].user.uid);
    else {
      const { text, buttons } = listMessage(found.slice(0, 30), 0);
      await sendBotMessage(chatId, text, buttons);
    }
  } else if (name === '/jonli_off' || name === '/jonli_on') {
    const on = name === '/jonli_on';
    await adminDoc(db).set({ liveMuted: on ? FieldValue.arrayRemove(chatId) : FieldValue.arrayUnion(chatId) }, { merge: true });
    await sendBotMessage(
      chatId,
      on ? 'Jonli xabarlar yoqildi: yangi odamlar va check-in’lar shu yerga keladi.' : 'Check-in xabarlari o‘chirildi (yangi odamlar haqida baribir xabar keladi). Qayta yoqish: /jonli_on'
    );
  } else {
    return false;
  }
  return true;
}

export async function handleAgentCallback(db: Firestore, cb: BotCallback): Promise<void> {
  const [kind, value = ''] = [cb.data.slice(0, cb.data.indexOf(':')), cb.data.slice(cb.data.indexOf(':') + 1)];
  await answerBotCallback(cb.id);
  if (kind === 'u') await sendCard(db, cb.chatId, value);
  else if (kind === 'p') {
    const { text, buttons } = listMessage(sortForList(await everyone(db)), Number(value) || 0);
    await sendBotMessage(cb.chatId, text, buttons);
  } else if (kind === 'pf') {
    if (!contentOn()) {
      await sendBotMessage(cb.chatId, 'Isbotlarni ko‘rish o‘chirilgan (ADMIN_CONTENT).');
      return;
    }
    const name = String((await db.doc(`users/${value}`).get()).get('name') || 'Foydalanuvchi');
    const proofs = await loadProofs(db, value);
    if (!proofs.length) await sendBotMessage(cb.chatId, `${esc(name)} hali isbot yubormagan.`);
    for (const p of proofs) {
      if (!(await sendProof(cb.chatId, name, p))) await sendBotMessage(cb.chatId, `${dayLabel(p.date)}: isbotni yuborib bo‘lmadi.`);
    }
  }
}

// --- Live: new people and check-ins as they happen ---

async function liveChats(db: Firestore, kind: 'join' | 'checkin'): Promise<number[]> {
  const snap = await adminDoc(db).get();
  const ids = ((snap.get('chatIds') as number[]) || []).filter((n) => typeof n === 'number');
  if (kind === 'join') return ids;
  const muted = (snap.get('liveMuted') as number[]) || [];
  return ids.filter((id) => !muted.includes(id));
}

/** A moment for the new profile to get its goal and city (shorter in scripts/e2e/agent.ts). */
const joinWaitMs = () => Number(process.env.AGENT_JOIN_WAIT_MS) || 90_000;

async function announceJoin(db: Firestore, uid: string) {
  const all = await loadAgentUsers(db);
  const u = all.find((x) => x.uid === uid);
  if (!u) return;
  const text = joinMessage(u, all.length);
  for (const chatId of await liveChats(db, 'join')) await sendBotMessage(chatId, text, [[{ text: '👤 Ko‘rish', data: `u:${uid}` }]]);
}

async function announceCheckin(db: Firestore, uid: string, c: AgentCheckin, again: boolean) {
  const chats = await liveChats(db, 'checkin');
  if (!chats.length) return;
  const name = String((await db.doc(`users/${uid}`).get()).get('name') || 'Foydalanuvchi');
  const show = contentOn();
  const text = checkinMessage(name, c, again, show);
  const proofUrl = show && c.proofType !== 'none' ? String((await db.doc(`users/${uid}/proofs/${c.date}`).get()).get('dataUrl') || '') : '';
  const proof = proofUrl.startsWith('data:') ? { date: c.date, dataUrl: proofUrl } : undefined;
  for (const chatId of chats) {
    await sendBotMessage(chatId, text, [[{ text: '👤 Profil', data: `u:${uid}` }]]);
    if (proof) await sendProof(chatId, name, proof);
  }
}

export function checkinFromDoc(data: FirebaseFirestore.DocumentData, id: string): AgentCheckin {
  const items = Array.isArray(data.items) ? data.items : [];
  return {
    date: String(data.date || id),
    items: items.map((it: { title?: unknown; minutes?: unknown }) => ({ title: String(it?.title || ''), minutes: Number(it?.minutes) || 0 })),
    proofType: String(data.proofType || 'none'),
    mood: String(data.mood || ''),
    verified: Boolean(data.verifiedBy),
  };
}

/** What a check-in says: a change here (not a partner's tick) is worth a message. */
const checkinKey = (c: AgentCheckin) => JSON.stringify([c.items, c.proofType]);

export function startLiveFeed(db: Firestore) {
  // New people. The first snapshot is everyone so far: only those who came while the server was down
  // (after the last one announced) are announced from it.
  let first = true;
  db.collection('users').onSnapshot(
    async (snap) => {
      if (!first && !snap.docChanges().some((ch) => ch.type === 'added')) return;
      const ref = adminDoc(db);
      const last = Number((await ref.get()).get('lastJoinMs') || 0);
      const fresh = snap
        .docChanges()
        .filter((ch) => ch.type === 'added')
        .map((ch) => ({ uid: ch.doc.id, ms: toMs(ch.doc.get('createdAt')) ?? Date.now() }))
        .filter((x) => (first ? last > 0 && x.ms > last : true))
        .sort((a, b) => a.ms - b.ms)
        .slice(-10);
      if (first && !last) await ref.set({ lastJoinMs: Date.now() }, { merge: true });
      first = false;
      for (const x of fresh) {
        setTimeout(() => {
          announceJoin(db, x.uid).catch((err) => console.error('[agent] join message failed', err));
        }, joinWaitMs()).unref();
        await ref.set({ lastJoinMs: Math.max(x.ms, last) }, { merge: true });
      }
    },
    (err) => console.error('[agent] users feed stopped', err)
  );

  // Check-ins: only today's and yesterday's count as news (a phone that was offline sends late).
  const seen = new Map<string, string>();
  let firstCheckins = true;
  db.collectionGroup('checkins').onSnapshot(
    (snap) => {
      const recent = new Set([usageDay(), addDays(usageDay(), -1)]);
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        const uid = String(ch.doc.get('uid') || ch.doc.ref.parent.parent?.id || '');
        const c = checkinFromDoc(ch.doc.data(), ch.doc.id);
        const id = `${uid}/${c.date}`;
        const key = checkinKey(c);
        const before = seen.get(id);
        seen.set(id, key);
        if (firstCheckins || before === key || !recent.has(c.date)) continue;
        announceCheckin(db, uid, c, before !== undefined).catch((err) => console.error('[agent] check-in message failed', err));
      }
      firstCheckins = false;
    },
    (err) => console.error('[agent] check-in feed stopped', err)
  );
}
