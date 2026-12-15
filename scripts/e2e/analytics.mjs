// What the app tells the server about usage: one app_open a day, a check-in, nothing people wrote,
// and events kept on the phone while the server cannot be reached (see README.md).
//   node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/analytics.mjs
import { launch, sleep } from './cdp.mjs';
const APP = (process.env.APP_URL || 'http://127.0.0.1:5174/') + '?testUid=u_dil&testName=Dilnoza';
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const until = async (fn, ms = 8000) => { for (let i = 0; i < ms; i += 200) { if (await fn()) return true; await sleep(200); } return false; };

// Stands in for the API and keeps every /api/events batch.
const API = `window.gmTestApi = async (path, body) => {
  if (path !== '/api/events') throw new Error('off');
  if (localStorage.getItem('e2e_offline')) throw new Error('offline');
  const log = JSON.parse(localStorage.getItem('e2e_events') || '[]'); log.push(body); localStorage.setItem('e2e_events', JSON.stringify(log));
  return { ok: true, saved: body.events.length };
};`;

const browser = await launch({ port: 9393 });
try {
  const p = await browser.newPhone('Dilnoza', { width: 412, height: 914 });
  await p.onNewDocument(API);
  await p.goto(APP, 500);
  await p.eval(`localStorage.removeItem('e2e_events'); localStorage.removeItem('growmate_analytics_v2'); localStorage.removeItem('e2e_offline')`);
  await p.reload(5000);

  const batches = () => p.eval(`JSON.parse(localStorage.getItem('e2e_events') || '[]')`);
  const names = async () => (await batches()).flatMap((b) => b.events.map((e) => e.name));
  const waiting = () => p.eval(`JSON.parse(localStorage.getItem('growmate_analytics_v2') || '{}').outbox?.length || 0`);

  check('the start is sent', await until(async () => (await names()).includes('app_open')), JSON.stringify(await names()));
  const first = (await batches())[0];
  check('with the app version and language', /^\d+\.\d+/.test(first?.v || '') && first?.lang === 'uz', JSON.stringify(first));

  await p.reload(4000);
  check('one start a day, not one per opening', (await names()).filter((n) => n === 'app_open').length === 1, JSON.stringify(await names()));

  // A check-in.
  await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`);
  await sleep(900);
  await p.type('input[type=text], input:not([type])', 'Maxfiy ish nomi');
  await p.click('Yuborish', 2500);
  check('the check-in is sent', await until(async () => (await names()).includes('checkin')), JSON.stringify(await names()));
  const sent = JSON.stringify(await batches());
  check('with what kind of proof, as a code', sent.includes('"proof":"none"'), sent);
  check('but nothing that was written', !sent.includes('Maxfiy'), sent);

  // The server cannot be reached: the events wait on the phone and go out later.
  await p.eval(`localStorage.setItem('e2e_offline', '1')`);
  await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`);
  await sleep(900);
  await p.type('input[type=text], input:not([type])', 'Yana bir ish');
  await p.click('Yuborish', 5000);
  check('without the server it waits on the phone', (await waiting()) >= 1, String(await waiting()));
  const before = (await names()).filter((n) => n === 'checkin').length;
  await p.eval(`localStorage.removeItem('e2e_offline')`);
  await p.reload(5000);
  check('and goes out on the next start', await until(async () => (await names()).filter((n) => n === 'checkin').length === before + 1));
  check('then nothing is left waiting', await until(async () => (await waiting()) === 0), String(await waiting()));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
