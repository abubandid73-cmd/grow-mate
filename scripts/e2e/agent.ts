// The admins' agent in the real bot code, against the local Firestore emulator (see README.md) and a
// pretend Telegram: commands and buttons go in as Telegram updates, what the bot sends is checked.
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/e2e/agent.ts
import express from 'express';
import { initializeApp } from 'firebase-admin/app';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { usageDay } from '../../server/tiers';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('only against the emulator');
const db = getFirestore(initializeApp({ projectId: 'demo-agent' }));
process.env.TELEGRAM_BOT_TOKEN = '123:fake';
process.env.ADMIN_CLAIM_CODE = 'secret-code-1';
process.env.AGENT_JOIN_WAIT_MS = '500';
process.env.ADMIN_CONTENT = '1';

// --- Pretend Telegram ---
interface Sent {
  method: string;
  chatId: number;
  text?: string;
  buttons?: { text: string; callback_data: string }[][];
  file?: string;
  caption?: string;
}
const sent: Sent[] = [];
const updates: unknown[] = [];
let updateId = 1;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url);
  if (!u.startsWith('https://api.telegram.org/')) return realFetch(url, init);
  const method = u.split('/').pop()!.split('?')[0];
  const reply = (result: unknown) => new Response(JSON.stringify({ ok: true, result }));
  if (method === 'getMe') return reply({ username: 'growmate_test_bot' });
  if (method === 'getUpdates') {
    await new Promise((r) => setTimeout(r, 50));
    return reply(updates.splice(0));
  }
  if (init?.body instanceof FormData) {
    const f = init.body;
    const file = (f.get('photo') || f.get('voice') || f.get('document')) as File;
    sent.push({ method, chatId: Number(f.get('chat_id')), file: `${file.type}:${file.name}:${file.size}`, caption: String(f.get('caption') || '') });
    return reply({});
  }
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  if (method === 'sendMessage') sent.push({ method, chatId: body.chat_id, text: body.text, buttons: body.reply_markup?.inline_keyboard });
  return reply({ message_id: sent.length });
}) as typeof fetch;

const ADMIN = 777;
const STRANGER = 888;
const say = (chatId: number, text: string) => updates.push({ update_id: updateId++, message: { chat: { id: chatId }, from: { id: chatId }, text } });
const press = (chatId: number, data: string) =>
  updates.push({ update_id: updateId++, callback_query: { id: `cb${updateId}`, from: { id: chatId }, data, message: { chat: { id: chatId }, message_id: 1 } } });
/** Waits until the bot has sent `count` more things (or gives up after a while). */
async function after<T>(action: () => T | Promise<T>, count = 1, ms = 8000): Promise<Sent[]> {
  const start = sent.length;
  await action();
  const until = Date.now() + ms;
  while (sent.length < start + count && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => setTimeout(r, 300));
  return sent.slice(start);
}

let failures = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `\n      ${JSON.stringify(detail)?.slice(0, 600)}`}`);
  if (!ok) failures++;
};

const now = Date.now();
const DAY = 86_400_000;
const today = usageDay(now);
const daysAgo = (n: number) => usageDay(now - n * DAY);
const JPEG = `data:image/jpeg;base64,${Buffer.from('fake-jpeg-bytes').toString('base64')}`;
const WEBM = `data:audio/webm;codecs=opus;base64,${Buffer.from('fake-webm-bytes').toString('base64')}`;

(async () => {
  for (const c of ['users', 'connection_requests', 'analytics_events', 'analytics_users', 'admin', 'referral_status']) {
    await db.recursiveDelete(db.collection(c));
  }
  // Aziz: 10 days, partner of Bek, checks in with proof. Bek: 3 days. Dilnoza: came 8 days ago, never back.
  await db.doc('users/aziz').set({ name: 'Aziz', createdAt: Timestamp.fromMillis(now - 10 * DAY), location: 'Toshkent', growth: { area: 'ielts', levelFrom: '5.5', levelTo: '7', plannedWeekdays: [0, 1, 2, 3, 4] } });
  await db.doc('users/bek').set({ name: 'Bek', createdAt: Timestamp.fromMillis(now - 3 * DAY), growth: { area: 'coding' } });
  await db.doc('users/dilnoza').set({ name: 'Dilnoza', createdAt: Timestamp.fromMillis(now - 8 * DAY) });
  for (const n of [1, 2, 3]) {
    await db.doc(`users/aziz/checkins/${daysAgo(n)}`).set({ uid: 'aziz', date: daysAgo(n), proofType: 'photo', mood: 'good', items: [{ title: 'Reading test 3', minutes: 40 }] });
  }
  await db.doc(`users/aziz/proofs/${daysAgo(1)}`).set({ uid: 'aziz', date: daysAgo(1), dataUrl: JPEG });
  await db.doc(`users/aziz/proofs/${daysAgo(2)}`).set({ uid: 'aziz', date: daysAgo(2), dataUrl: WEBM });
  await db.doc('connection_requests/req__aziz__bek').set({ fromUid: 'aziz', toUid: 'bek', status: 'accepted' });
  await db.doc('analytics_users/bek').set({ days: [daysAgo(3), daysAgo(1)], v: '1.31', lang: 'uz', platform: 'android', lastSeen: new Date(now - DAY).toISOString() });

  const { registerTelegramAuthRoutes } = await import('../../server/telegramBot');
  const { startAnalyticsBot } = await import('../../server/analytics');
  registerTelegramAuthRoutes(express());
  await new Promise((r) => setTimeout(r, 300));
  startAnalyticsBot();
  await new Promise((r) => setTimeout(r, 1500)); // first snapshots

  // Not an admin yet: nothing.
  let out = await after(() => say(STRANGER, '/odamlar'), 1, 1500);
  check('a stranger gets only “admins only”', out.length === 1 && /faqat adminlar uchun/.test(out[0].text || '') && !/Foydalanuvchilar/.test(out[0].text || ''), out);
  out = await after(() => press(STRANGER, 'u:aziz'), 1, 1500);
  check('a stranger’s button press shows nothing', !out.some((s) => s.method === 'sendMessage'), out);

  out = await after(() => say(ADMIN, '/admin secret-code-1'));
  check('/admin lists the agent’s commands', /\/odamlar/.test(out[0]?.text || '') && /\/tahlil/.test(out[0]?.text || ''), out);

  out = await after(() => say(ADMIN, '/odamlar'));
  const list = out[0];
  check('/odamlar lists all three', /Foydalanuvchilar<\/b>: 3/.test(list?.text || ''), list?.text);
  check('/odamlar has a button per person', (list?.buttons || []).flat().map((b) => b.callback_data).sort().join() === 'u:aziz,u:bek,u:dilnoza', list?.buttons);

  out = await after(() => press(ADMIN, 'u:aziz'));
  const card = out[0]?.text || '';
  check('card: goal, partner, check-ins', /IELTS \(5\.5 → 7\)/.test(card) && /Sherik: Bek/.test(card) && /7 kunda <b>3<\/b>/.test(card), card);
  check('card: task titles with ADMIN_CONTENT=1', /Reading test 3/.test(card), card);
  check('card: proofs button', (out[0]?.buttons || []).flat().some((b) => b.callback_data === 'pf:aziz'), out[0]?.buttons);

  out = await after(() => press(ADMIN, 'pf:aziz'), 2);
  check('proofs: the photo as a photo', out.some((s) => s.method === 'sendPhoto' && s.file?.startsWith('image/jpeg')), out);
  check(
    'proofs: the voice (as a voice note with ffmpeg, else as a file)',
    out.some((s) => (s.method === 'sendVoice' && s.file?.startsWith('audio/ogg')) || (s.method === 'sendDocument' && s.file?.includes('.webm'))),
    out
  );

  out = await after(() => say(ADMIN, '/qidir dil'));
  check('/qidir finds one person and shows the card', /Dilnoza/.test(out[0]?.text || '') && /qaytmagan/.test(out[0]?.text || ''), out[0]?.text);

  out = await after(() => say(ADMIN, '/tahlil'));
  check('/tahlil: Aziz is among the most active, Dilnoza never came back', /Eng faollar<\/b> \(1\): Aziz/.test(out[0]?.text || '') && /Qaytmaganlar<\/b> \(1\): Dilnoza/.test(out[0]?.text || ''), out[0]?.text);

  // Live: a new person.
  out = await after(async () => {
    await db.doc('users/jasur').set({ name: 'Jasur', createdAt: Timestamp.now(), location: 'Buxoro' });
    await db.doc('users/jasur').set({ growth: { area: 'sport' } }, { merge: true });
  });
  check('a new person is announced with goal and total', /Yangi foydalanuvchi<\/b>: Jasur/.test(out[0]?.text || '') && /Sport/.test(out[0]?.text || '') && /<b>4<\/b>/.test(out[0]?.text || ''), out);

  // Live: Bek checks in with a photo.
  await db.doc(`users/bek/proofs/${today}`).set({ uid: 'bek', date: today, dataUrl: JPEG });
  out = await after(() => db.doc(`users/bek/checkins/${today}`).set({ uid: 'bek', date: today, proofType: 'photo', mood: 'great', items: [{ title: 'Leetcode 2 ta', minutes: 50 }] }), 2);
  check('a check-in is announced with its tasks', /Bek<\/b> check-in qildi/.test(out[0]?.text || '') && /Leetcode 2 ta/.test(out[0]?.text || ''), out);
  check('the check-in’s photo follows', out.some((s) => s.method === 'sendPhoto'), out);

  out = await after(() => db.doc(`users/bek/checkins/${today}`).update({ verifiedBy: 'aziz', verifiedAt: new Date().toISOString() }), 1, 1500);
  check('a partner’s tick is not news', out.length === 0, out);

  out = await after(() => db.doc(`users/bek/checkins/${today}`).update({ items: [{ title: 'Leetcode 3 ta', minutes: 70 }] }));
  check('a second check-in the same day is announced as an update', /check-in’ni yangiladi/.test(out[0]?.text || ''), out);

  out = await after(() => db.doc(`users/aziz/checkins/${daysAgo(9)}`).set({ uid: 'aziz', date: daysAgo(9), proofType: 'none', items: [] }), 1, 1500);
  check('an old day written late is not news', out.length === 0, out);

  // Silenced, and without content.
  await after(() => say(ADMIN, '/jonli_off'));
  out = await after(() => db.doc(`users/dilnoza/checkins/${today}`).set({ uid: 'dilnoza', date: today, proofType: 'none', items: [] }), 1, 1500);
  check('/jonli_off silences check-ins', out.length === 0, out);
  await after(() => say(ADMIN, '/jonli_on'));
  process.env.ADMIN_CONTENT = '';
  out = await after(() => db.doc(`users/aziz/checkins/${today}`).set({ uid: 'aziz', date: today, proofType: 'photo', items: [{ title: 'Secret title', minutes: 5 }] }));
  check('without ADMIN_CONTENT: no titles and no proof', out.length === 1 && !/Secret title/.test(out[0]?.text || ''), out);
  out = await after(() => press(ADMIN, 'u:aziz'));
  check('without ADMIN_CONTENT: card without titles or proofs button', !/Reading test 3/.test(out[0]?.text || '') && !(out[0]?.buttons || []).flat().some((b) => b.callback_data.startsWith('pf:')), out);
  out = await after(() => press(ADMIN, 'pf:aziz'));
  check('without ADMIN_CONTENT: the proofs button refuses', out.length === 1 && out[0].method === 'sendMessage' && /o‘chirilgan/.test(out[0].text || ''), out);

  console.log(failures ? `\n${failures} failed` : '\nall passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
