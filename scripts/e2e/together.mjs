// Everything between people, live on three open phones (see README.md): a partner request, a task, photo and
// voice proofs, confirming them, chat, and a club from its first day to its last.
//   node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/together.mjs [folder for shots]
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';
import { get } from './store.mjs';

const OUT = process.argv[2] || '/tmp/gm-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${String(detail).replace(/\s+/g, ' ').slice(0, 500)}` : ''}`);
  if (!ok) failures++;
};
const until = async (fn, ms = 8000) => { for (let i = 0; i < ms; i += 200) { if (await fn()) return true; await sleep(200); } return false; };
const sees = (p, text, ms) => until(async () => (await p.text()).includes(text), ms);
const gone = (p, text, ms) => until(async () => !(await p.text()).includes(text), ms);

const browser = await launch({ port: Number(process.env.CDP_PORT) || 9395 });
const all = [];
try {
  const signIn = async (uid, name) => {
    const p = await browser.newPhone(name, { width: 412, height: 914 });
    all.push(p);
    await p.eval('window.confirm = () => true');
    await p.onNewDocument('window.confirm = () => true');
    await p.goto(`${APP}?testUid=${uid}&testName=${name}`, 5000);
    return p;
  };
  const [aziz, bek, dil] = await Promise.all([signIn('aaa_me', 'Aziz'), signIn('zzz_bek', 'Bek'), signIn('u_dil', 'Dilnoza')]);
  const nav = (p, label, wait = 900) => p.eval(`document.querySelector('nav button[aria-label^="${label}"]').click()`).then(() => sleep(wait));
  const say = async (p, text) => { await p.type('input[placeholder="Xabar yozing..."]', text); await p.click('Yuborish', 0); };
  const back = (p) => p.click('Orqaga', 700);

  // 1. A request, seen at once on the other phone, and accepted.
  await nav(bek, 'Chat');
  await bek.click('Yana sherik topish', 1500);
  check('Bek is offered Dilnoza', await sees(bek, 'Dilnoza'), await bek.text());
  await bek.click("So'rov yuborish", 600);
  check('the request is on the server', await until(async () => (await get('connection_requests/req__u_dil__zzz_bek'))?.status === 'pending'));
  check('Dilnoza is told without reopening the app', await sees(dil, "Bek sizga so'rov yubordi", 5000), await dil.text());
  await nav(dil, 'Chat');
  await dil.click('Sherik topish', 1500);
  await dil.click('Qabul qilish', 2500);
  check('accepted', (await get('connection_requests/req__u_dil__zzz_bek'))?.status === 'accepted');
  await dil.reload(4500);
  await nav(dil, 'Chat');
  check('Dilnoza has a chat with Bek', await sees(dil, 'Bek'), await dil.text());
  await bek.reload(4500);

  // 2. A task for today, then a check-in with a big photo as proof.
  await nav(aziz, 'Bosh');
  await aziz.click('Vazifa', 1000);
  if (!(await aziz.eval(`!!document.querySelector('input[type=date]')`))) await aziz.click("Yangi vazifa", 900);
  await aziz.type('.fixed.inset-0 input[type=text]', 'Reading 2 ta matn');
  await aziz.click("Vazifani qo'shish", 1200);
  await aziz.eval(`document.querySelector('.fixed.inset-0 [aria-label="Yopish"]')?.click()`);
  await sleep(600);

  const attach = (p, color) => p.eval(`new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = 3000; c.height = 4000; const x = c.getContext('2d');
    x.fillStyle = '${color}'; x.fillRect(0, 0, 3000, 4000);
    for (let i = 0; i < 60000; i++) { x.fillStyle = 'rgba(' + [0, 0, 0].map(() => Math.random() * 255 | 0) + ',.25)'; x.fillRect(Math.random() * 3000, Math.random() * 4000, 9, 9); }
    c.toBlob((b) => { const d = new DataTransfer(); d.items.add(new File([b], 'a.jpg', { type: 'image/jpeg' })); const i = document.querySelector('input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); ok(b.size); }, 'image/jpeg', 0.95);
  })`);
  /** Main colour of the newest proof picture in the open chat. */
  const proofColor = (p) => p.eval(`(() => {
    const i = [...document.querySelectorAll('main img')].pop();
    if (!i?.naturalWidth) return '';
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1, 1);
    const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return r > g && r > b ? 'red' : b > r && b > g ? 'blue' : 'green';
  })()`);
  await nav(aziz, 'Check-in');
  check('today’s task is offered in the check-in', (await aziz.text()).includes('Reading 2 ta matn'), await aziz.text());
  await aziz.click('Reading 2 ta matn', 200);
  await aziz.click('Foto', 300);
  const size = await attach(aziz, '#d02020');
  await sleep(600);
  await aziz.click('Yuborish', 1000);
  const proof = () => get(`users/aaa_me/proofs/${today}`);
  check(`a ${(size / 1e6).toFixed(1)} MB photo is uploaded, made smaller`, await until(async () => (await proof())?.dataUrl?.length > 1000) && (await proof()).dataUrl.length < 950000);
  await until(async () => (await get(`users/aaa_me/checkins/${today}`))?.proofType === 'photo');
  await sleep(3500);
  await nav(aziz, 'Bosh');
  check('the task is done on Home', await sees(aziz, '1/1'), await aziz.text());

  await nav(bek, 'Chat');
  check('Bek’s chat list shows the check-in', await sees(bek, 'Check-in: Reading'), await bek.text());
  await bek.click('Aziz', 1500);
  check('Bek sees the photo', await until(async () => (await proofColor(bek)) === 'red'), await proofColor(bek));
  await bek.shot(`${OUT}/tg-1-proof.png`);
  await bek.click('Isbotni tasdiqlayman', 1200);
  check('confirmed on the server', (await get(`users/aaa_me/checkins/${today}`))?.verifiedBy === 'zzz_bek');
  await nav(aziz, 'Chat');
  await aziz.click('Bek', 1200);
  check('Aziz sees it confirmed', await sees(aziz, 'Tasdiqlandi'), await aziz.text());

  // 3. Chat, both phones open.
  await say(bek, 'Zo‘r ish!');
  check('Aziz gets a message live', await sees(aziz, 'Zo‘r ish!', 4000), await aziz.text());
  await say(aziz, 'Rahmat 🙌');
  check('and Bek the answer', await sees(bek, 'Rahmat 🙌', 4000), await bek.text());

  // 4. The proof is replaced the same day: the new one is shown, not the old one from memory.
  await aziz.click('Check-in', 1200);
  await aziz.click('Foto', 300);
  await attach(aziz, '#2030d0');
  await sleep(600);
  await aziz.click('Yuborish', 4500);
  check('a replaced photo reaches Bek’s open chat', await until(async () => (await proofColor(bek)) === 'blue'), await proofColor(bek));

  check('and has to be confirmed again', await sees(bek, 'Isbotni tasdiqlayman', 4000), JSON.stringify(await get(`users/aaa_me/checkins/${today}`)));

  // 5. A voice proof.
  // A tone instead of the computer's microphone (macOS would ask for permission); it is recorded for real.
  // `userGesture`: without a tap the browser keeps the tone silent.
  await dil.cdp('Runtime.evaluate', { userGesture: true, awaitPromise: true, expression: `(async () => {
    const a = new AudioContext(), o = a.createOscillator(), d = a.createMediaStreamDestination(); o.connect(d); o.start(); await a.resume();
    navigator.mediaDevices.getUserMedia = async () => d.stream; })()` });
  await nav(dil, 'Check-in');
  await dil.type('main input:not([type=file])', 'Speaking mashqi');
  await dil.click('Audio', 300);
  await dil.click('Ovoz yozish', 2500);
  await dil.click("To'xtatish", 900);
  await dil.click('Yuborish', 5000);
  check('a voice proof is uploaded', /^data:audio\/.{2000}/.test((await get(`users/u_dil/proofs/${today}`))?.dataUrl || ''), JSON.stringify(await get(`users/u_dil/checkins/${today}`)));
  await back(bek);
  await bek.click('Dilnoza', 1500);
  check('Bek can play it', await until(() => bek.eval(`(() => { const a = [...document.querySelectorAll('main audio')].pop(); return !!a && a.readyState > 0 && !a.error; })()`)));
  await back(bek);

  // 6. A club.
  const club = async (p) => { await nav(p, 'Jamiyat', 700); await p.click('Guruhlar', 900); };
  if (!(await aziz.eval(`!!document.querySelector('nav')`))) await back(aziz);
  await club(aziz);
  await aziz.click('Guruh yaratish', 900);
  await aziz.type('#team-name', 'Tonggi klub');
  await aziz.type('#team-goal', 'Har kuni 6:00');
  await aziz.click('Sport', 500);
  await aziz.shot(`${OUT}/tg-2-new-club.png`);
  await aziz.click('Klub yaratish', 1500);
  check('the club is created', await sees(aziz, 'Tonggi klub'), await aziz.text());
  await club(dil);
  check('others see it live', await sees(dil, 'Tonggi klub', 4000), await dil.text());
  await dil.click('Qo‘shilish', 1500);
  await dil.click('Chat ›', 1200);
  check('someone who joined reads the welcome', await sees(dil, 'klubiga xush kelibsiz'), await dil.text());
  await say(dil, 'Men ham qo‘shildim');
  await aziz.click('Chat ›', 1500);
  check('the founder reads the member', await sees(aziz, 'Men ham qo‘shildim'), await aziz.text());
  check('and sees two members', await sees(aziz, '2/8'), await aziz.text());

  await aziz.click('Ko‘proq', 400);
  await aziz.click('Sherik qo‘shish', 900);
  await aziz.shot(`${OUT}/tg-3-add.png`);
  await aziz.eval(`[...document.querySelectorAll('.fixed.inset-0 li')].find((l) => l.innerText.includes('Bek')).querySelector('button').click()`);
  check('a partner is added', await sees(aziz, "A'zo", 4000), await aziz.text());
  check('it is on the server', Object.values((await until(async () => JSON.stringify(await get(`teams/${await aziz.eval(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('_teams'))) || '[]')[0]?.id || ''`)}`)).includes('zzz_bek'))) ? [1] : []).length === 1);
  check('the club is in Bek’s chats by itself', await sees(bek, 'Tonggi klub', 6000), await bek.text());
  await bek.click('Tonggi klub', 1200);
  await say(bek, 'Salom klub');
  check('all members read each other', (await sees(aziz, 'Salom klub', 5000)) && (await sees(dil, 'Salom klub', 5000)), await dil.text());

  await dil.click('Ko‘proq', 400);
  await dil.click('Klubdan chiqish', 1500);
  check('a member can leave', await gone(dil, 'Salom klub'), await dil.text());
  check('and is no longer counted', await sees(bek, '2/8'), await bek.text());

  await aziz.eval(`document.querySelector('.fixed.inset-0 [aria-label="Yopish"]').click()`);
  await sleep(600);
  await aziz.click('Ko‘proq', 400);
  await aziz.click('Tahrirlash', 900);
  await aziz.shot(`${OUT}/tg-4-edit.png`);
  await aziz.type('#team-name', 'Kechki klub');
  await aziz.click('Saqlash', 1500);
  check('the founder renames it, Bek sees it', await sees(bek, 'Kechki klub'), await bek.text());

  // Without internet it does not claim to be saved.
  await aziz.click('Ko‘proq', 400);
  await aziz.click('Tahrirlash', 900);
  await aziz.cdp('Network.enable');
  await aziz.cdp('Network.setBlockedURLs', { urls: ['*/api/live*'] });
  await aziz.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await aziz.type('#team-name', 'Oflayn nom');
  await aziz.click('Saqlash', 0);
  check('offline: says it was not saved and keeps the form', await sees(aziz, 'Klub saqlanmadi', 13000), await aziz.text());
  await aziz.cdp('Network.setBlockedURLs', { urls: [] });
  await aziz.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await sleep(2500);
  await aziz.click('Saqlash', 0);
  check('online again: saved', await sees(bek, 'Oflayn nom', 15000), await bek.text());
  await sleep(1000);

  await aziz.click('Ko‘proq', 400);
  await aziz.click('Tahrirlash', 900);
  await aziz.click("O'chirish", 1500);
  await back(bek);
  check('a deleted club leaves Bek’s chats', await gone(bek, 'Oflayn nom'), await bek.text());

  // 7. The partnership ends.
  await bek.click('Dilnoza', 1000);
  await bek.click('Ko‘proq', 900);
  await bek.click('Sheriklikni tugatish', 1500);
  check('ended on the server', (await get('connection_requests/req__u_dil__zzz_bek'))?.status === 'ended');

  for (const p of all) {
    const errs = p.errors.filter((e) => !/net::|Failed to load|not saved|WebSocket/i.test(e));
    check(`no page errors for ${p.name}`, errs.length === 0, errs.slice(0, 3).join(' | '));
  }
} catch (err) {
  failures++;
  console.log('FAIL  stopped:', err.message);
  for (const p of all) { await p.shot(`${OUT}/tg-stop-${p.name}.png`).catch(() => {}); console.log('      ', p.name, '|', (await p.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 260)); }
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
