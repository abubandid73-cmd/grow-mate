// A smooth preview video of the animations (see README.md). The page runs SLOW times slower and
// the frames are timed back to real time, so a screenshot every ~70 ms still makes a ~60 fps film.
//   node --experimental-websocket scripts/e2e/video/film.mjs <frames dir>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../cdp.mjs';

const DIR = process.argv[2] || 'e2e-film';
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });
const SLOW = 4;
const APP = (process.env.APP_URL || 'http://127.0.0.1:5174/') + '?testUid=u_dil&testName=Dilnoza';
const BASE = 'http://127.0.0.1:8080/v1/projects/growmate-246f5/databases/(default)/documents';
const frames = [];
let next = 0;

const browser = await launch({ port: 9377 });
const p = await browser.newPhone('film', { width: 412, height: 914 });
await p.onNewDocument(`window.gmTestApi = async (x) => { const n = Number(localStorage.getItem('e2e_count') || 0);
  if (!x.endsWith('/referral/status')) throw new Error('off');
  return { count: n, needed: 3, pro: n >= 3, tier: n >= 10 ? 'ultra' : n >= 3 ? 'pro' : 'free', ultraNeeded: 10, aiPerDay: { free: 10, pro: 50, ultra: 150 } }; };`);
// Slows the page's own clocks; CSS and Web Animations are slowed through DevTools. The clock stands at 0 until
// __filmGo(), so the first moments are not lost while the page loads (a screenshot waits for that).
await p.onNewDocument(`(() => { const K = ${SLOW}; const st = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance);
  let go = null; window.__filmGo = () => { go = now(); };
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) * K, ...a);
  performance.now = () => (go === null ? 0 : (now() - go) / K);
  window.requestAnimationFrame = (f) => raf((t) => f(go === null ? 0 : (t - go) / K)); })()`);
await p.cdp('Animation.enable');
/** Loads the app with everything standing still, then lets it run slowly from its first moment. */
async function open() {
  await p.cdp('Animation.setPlaybackRate', { playbackRate: 0 });
  await p.goto(APP, 0);
  for (let i = 0; i < 200 && !(await p.eval(`!!document.querySelector('#root > *')`).catch(() => false)); i++) await sleep(25);
  await p.cdp('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });
  await p.eval('window.__filmGo()');
}
await open();
await sleep(6000 * SLOW);
const nap = (ms) => sleep(ms * SLOW);

/** Films `ms` of page time after `start()`. */
async function shoot(start, ms) {
  const from = frames.length ? frames[frames.length - 1].t + 0.3 : 0;
  const t0 = Date.now();
  const go = start();
  while (Date.now() - t0 < ms * SLOW) {
    const t = (Date.now() - t0) / SLOW;
    const shot = await Promise.race([p.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82, optimizeForSpeed: true }), sleep(2000)]);
    if (!shot) continue;
    const f = `${DIR}/${String(next++).padStart(5, '0')}.jpg`;
    writeFileSync(f, Buffer.from(shot.data, 'base64'));
    frames.push({ f, t: from + t / 1000 });
  }
  await go;
}
const request = (status) => {
  const now = new Date().toISOString();
  const f = { id: 'req__m003__u_dil', fromUid: 'u_dil', fromName: 'Dilnoza', toUid: 'm003', toName: 'Filler', status, createdAt: now, updatedAt: now };
  return fetch(`${BASE}/connection_requests/${f.id}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { stringValue: v }])) }) });
};
const friends = (n) => p.eval(`localStorage.setItem('e2e_count', '${n}'); document.dispatchEvent(new Event('visibilitychange'))`);

try {
  await open();
  await shoot(async () => {}, 3300);
  await nap(1500);
  await request('pending');
  await nap(1000);
  await shoot(() => request('accepted'), 2600);
  await p.click('Keyinroq', 900 * SLOW);
  await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`);
  await nap(900);
  await p.type('input[type=text], input:not([type])', 'Reading 2 ta matn');
  await p.click('Foto', 400 * SLOW);
  await p.eval(`new Promise((ok) => { const c = document.createElement('canvas'); c.width = c.height = 60; c.toBlob((b) => { const d = new DataTransfer();
    d.items.add(new File([b], 'a.png', { type: 'image/png' })); const i = document.querySelector('input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); ok(1); }); })`);
  await nap(500);
  await shoot(() => p.click('Yuborish', 0), 3300);
  await nap(1000);
  await shoot(() => friends(3), 5600);
  await p.click('Ajoyib', 900 * SLOW);
  await friends(10);
  await nap(3400);
  await shoot(async () => {}, 2200);
} finally {
  writeFileSync(`${DIR}/list.json`, JSON.stringify(frames));
  console.log(`${frames.length} frames, ${Math.round(frames.length / frames[frames.length - 1].t)} fps`);
  await browser.close();
}
process.exit(0);
