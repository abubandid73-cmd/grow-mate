// The moments on the whole screen: start, new partner, trust, invited friend, PRO (see README.md).
//   node --experimental-websocket scripts/e2e/celebrate.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';
const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const BASE = 'http://127.0.0.1:8080/v1/projects/growmate-246f5/databases/(default)/documents';
const HEAD = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const kind = (p) => p.eval(`document.querySelector('[data-celebration]')?.dataset.celebration || ''`);
const words = (p) => p.eval(`document.querySelector('[data-celebration]')?.innerText || ''`);
const until = async (fn, ms = 8000) => { for (let i = 0; i < ms; i += 60) { if (await fn()) return true; await sleep(60); } return false; };
const film = async (p, name, times) => { let t = 0; for (const at of times) { await sleep(at - t); t = at; await p.shot(`${OUT}/${name}-${at}.png`); } };
const request = (from, to, status) => {
  const [x, y] = [from, to].sort();
  const now = new Date().toISOString();
  const f = { id: `req__${x}__${y}`, fromUid: from, fromName: 'Dilnoza', toUid: to, toName: 'Filler 3', status, createdAt: now, updatedAt: now };
  return fetch(`${BASE}/connection_requests/${f.id}`, { method: 'PATCH', headers: HEAD, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { stringValue: v }])) }) });
};
const API = `window.gmTestApi = async (path) => {
  const n = Number(localStorage.getItem('e2e_count') || 0); const tier = n >= 10 ? 'ultra' : n >= 3 ? 'pro' : 'free';
  if (!path.endsWith('/referral/status')) throw new Error('off');
  return { count: n, needed: 3, pro: n >= 3, tier, ultraNeeded: 10, aiPerDay: { free: 10, pro: 50, ultra: 150 } };
};`;

const browser = await launch();
try {
  const p = await browser.newPhone('Dilnoza', { width: 411, height: 914 });
  await p.onNewDocument(API);
  await p.goto(`${APP}?testUid=u_dil&testName=Dilnoza`, 150);
  check('the start has the moving logo', await p.eval(`!!document.getElementById('splash')`));
  await film(p, 'start', [150, 450, 800, 1250]);
  check('then it is gone', await until(() => p.eval(`!document.getElementById('splash')`), 6000));
  await sleep(2500);
  check('nothing is celebrated for what was there before', (await kind(p)) === '');

  // Someone accepts the request.
  await request('u_dil', 'm003', 'pending');
  await sleep(1200);
  await request('u_dil', 'm003', 'accepted');
  check('a new partner', await until(async () => (await kind(p)) === 'partner'));
  await film(p, 'partner', [100, 400, 700, 1300]);
  check('with the name', (await words(p)).includes('Siz va Filler endi sheriksiz'), await words(p));
  await p.click('Keyinroq');
  check('closes on a tap', await until(async () => (await kind(p)) === '', 2000));

  // A check-in with proof.
  await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`);
  await sleep(900);
  await p.type('input[type=text], input:not([type])', 'Reading 2 ta matn');
  await p.click('Foto', 400);
  await p.eval(`new Promise((ok) => { const c = document.createElement('canvas'); c.width = c.height = 60; c.getContext('2d').fillRect(0, 0, 60, 60);
    c.toBlob((b) => { const d = new DataTransfer(); d.items.add(new File([b], 'a.png', { type: 'image/png' })); const i = document.querySelector('input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); ok(1); }); })`);
  await sleep(400);
  await p.click('Yuborish', 0);
  check('trust goes up', await until(async () => (await kind(p)) === 'trust'), (await p.text()).slice(0, 300));
  await film(p, 'trust', [100, 600, 1200, 1700]);
  check('from 100 to 101', /101/.test(await words(p)) && /\+1/.test(await words(p)), await words(p));
  check('no toast under it', !(await p.eval(`!!document.querySelector('[data-toast]')`)));
  check('it closes by itself', await until(async () => (await kind(p)) === '', 5000));

  // Friends come: 1, then 3 at once, which also opens PRO.
  const friends = (n) => p.eval(`localStorage.setItem('e2e_count', '${n}'); document.dispatchEvent(new Event('visibilitychange'))`);
  await friends(1);
  check('a friend joined', await until(async () => (await kind(p)) === 'friend'));
  await film(p, 'friend', [100, 600, 1300]);
  check('2 more for PRO', (await words(p)).includes('PRO uchun yana 2 ta'), await words(p));
  await until(async () => (await kind(p)) === '', 5000);
  await friends(3);
  check('the last ones', await until(async () => (await kind(p)) === 'friend' && (await words(p)).includes('PRO uchun yetarli')));
  check('then PRO opens', await until(async () => (await kind(p)) === 'tier', 6000));
  await film(p, 'pro', [100, 400, 800, 1500]);
  check('it waits for a tap', (await words(p)).includes('PRO ochildi!') && (await words(p)).includes('50 ta xabar'));
  await p.click('Ajoyib');
  await until(async () => (await kind(p)) === '', 2000);
  await friends(10);
  await until(async () => (await kind(p)) === 'tier', 9000);
  await film(p, 'ultra', [400, 1500]);
  check('ULTRA too', (await words(p)).includes('ULTRA ochildi!'));
  await p.click('Ajoyib');
  await p.reload(5000);
  check('nothing again after a restart', (await kind(p)) === '');

  // Animations switched off on the phone.
  await p.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const t0 = Date.now();
  await p.goto(`${APP}?testUid=u_dil&testName=Dilnoza`, 0);
  await until(() => p.eval(`document.readyState === 'complete' && !document.getElementById('splash')`), 6000);
  console.log(`      without animations the first screen was gone after ${Date.now() - t0} ms`);
  check('no page errors', p.errors.filter((e) => !/net::|Failed to load/i.test(e)).length === 0, p.errors.join('\n').slice(0, 600));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
