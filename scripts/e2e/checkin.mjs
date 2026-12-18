// Check-in: twice a day, without internet, and with the app closed before it went out (see README.md).
//   node --experimental-websocket scripts/e2e/checkin.mjs
import { launch, sleep } from './cdp.mjs';
import { del, get } from './store.mjs';
const APP = (process.env.APP_URL || 'http://127.0.0.1:5174/') + '?testUid=u_dil&testName=Dilnoza';
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const stored = async () => {
  const f = await get(`users/u_dil/checkins/${today}`);
  return f ? (f.items || []).map((v) => v.title) : null;
};
const forget = () => del(`users/u_dil/checkins/${today}`);
const until = async (fn, ms = 8000) => { for (let i = 0; i < ms; i += 200) { if (await fn()) return true; await sleep(200); } return false; };

const browser = await launch({ port: 9391 });
try {
  const p = await browser.newPhone('Dilnoza', { width: 412, height: 914 });
  // DevTools "offline" may leave the open WebSocket to the server alone; blocking it too stops it for real.
  const net = async (offline) => {
    await p.cdp('Network.enable');
    await p.cdp('Network.setBlockedURLs', { urls: offline ? ['*/api/live*'] : [] });
    await p.cdp('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  };
  const open = async () => { await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`); await sleep(900); };
  const write = (text) => p.type('input[type=text], input:not([type])', text);
  const tile = () => p.eval(`[...document.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent === 'Siz bugun')?.previousElementSibling?.textContent || ''`);
  await forget();
  await p.goto(APP, 6000);

  const hero = () => p.eval(`[...document.querySelectorAll('span')].find((e) => /^\\+\\d+$/.test(e.textContent) && e.className.includes('80px'))?.textContent || ''`);
  const trustOnHome = () => p.eval(`[...document.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent === 'Ishonch')?.previousElementSibling?.textContent || ''`);
  const before = Number(await trustOnHome());
  await open();
  check('without proof the screen promises +0', (await hero()) === '+0', await hero());
  await p.click('Foto', 300);
  check('with a photo it promises +1', (await hero()) === '+1', await hero());
  await p.click('Yo\'q', 300);
  await write('Ingliz tili');
  await p.click('Yuborish', 2500);
  check('and without proof trust stays the same', Number(await trustOnHome()) === before, `${before} → ${await trustOnHome()}`);
  check('a check-in is saved', (await stored())?.join() === 'Ingliz tili');
  check('Home counts it under "Siz bugun"', (await tile()) === '1/1', await tile());

  await open();
  check('opening it again shows what was sent', (await p.text()).includes('Ingliz tili'));
  await write('Kitob 20 bet');
  await p.click('Yuborish', 2500);
  check('sending again adds to it', (await stored())?.join() === 'Ingliz tili,Kitob 20 bet', String(await stored()));
  check('and says it was updated', (await p.text()).includes('Check-in yangilandi'));

  // No internet: the screen must not hang.
  await forget();
  await p.reload(5000);
  await open();
  await write('Internetsiz ish');
  await net(true);
  await p.click('Yuborish', 0);
  check('without internet it does not hang', await until(async () => !(await p.text()).includes('Kayfiyat'), 7000));
  check('and says it waits on the phone', (await p.text()).includes('telefonda turibdi'));
  check('Home shows it already', (await tile()) === '1/1', await tile());

  // The app is closed before it went out, and opened again online.
  // The write was blocked above, so the server has not got it; removing it anyway makes sure.
  check('the server did not get it while offline', (await stored()) === null, String(await stored()));
  // Killed before it went out: the browser may still let the write through while the page closes, so put
  // the phone back as it was (the check-in waiting on it) and the server without it.
  const KEY = 'growmate_clean_zero_v2@u_dil_checkInOutbox';
  const waiting = await p.eval(`localStorage.getItem('${KEY}')`);
  await p.goto('about:blank', 300);
  await net(false);
  await forget();
  await p.goto(new URL('/src/main.tsx', APP).href, 800);
  await p.eval(`localStorage.setItem('${KEY}', ${JSON.stringify(waiting)})`);

  await p.goto(APP, 6000);
  check('opened again, it is sent', await until(async () => (await stored())?.join() === 'Internetsiz ish', 8000), String(await stored()));
  await p.reload(5000);
  check('and only once', (await stored())?.join() === 'Internetsiz ish' && (await p.eval(`localStorage.getItem('growmate_clean_zero_v2@u_dil_checkInOutbox')`)) === 'null');
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
