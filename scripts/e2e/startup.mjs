// Startup check (see README.md): with a phone-like slow CPU, every frame from the first one
// must show the right screen. A signed-in user never sees the sign-in page flash.
//   node --experimental-websocket scripts/e2e/startup.mjs
import { launch } from './cdp.mjs';

const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const browser = await launch({ port: 9366 });
let failures = 0;

const WATCH = `(() => {
  window.__seen = [];
  const look = () => {
    const t = document.body ? document.body.innerText : '';
    const s = /Google orqali davom etish|Continue with Google|Продолжить с Google/.test(t) ? 'sign-in'
      : /kun ketma-ket/.test(t) ? 'home'
      : /Qaysi sohada o.sasiz/.test(t) ? 'goal quiz'
      : t.trim() ? 'other' : 'blank';
    if (window.__seen[window.__seen.length - 1] !== s) window.__seen.push(s);
    if (performance.now() < 7000) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
})()`;

async function starts(name, url, prepare, expectFinal, mustNotSee) {
  const p = await browser.newPhone(name);
  await p.goto(url, 1500);
  if (prepare) await p.eval(prepare);
  await p.onNewDocument(WATCH);
  await p.cdp('Emulation.setCPUThrottlingRate', { rate: 6 }); // a phone is several times slower
  for (let i = 1; i <= 2; i++) {
    await p.reload(8000);
    const seen = await p.eval('window.__seen');
    const ok = seen[seen.length - 1] === expectFinal && !mustNotSee.some((s) => seen.includes(s));
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}, start ${i}: ${seen.join(' -> ')}`);
  }
}

try {
  await starts('signed in', `${APP}?testUid=aaa_me&testName=Aziz`,
    `localStorage.setItem('growmate_clean_zero_v2_growth_setup_aaa_me', 'done')`, 'home', ['sign-in']);
  await starts('signed in, goal quiz not done', `${APP}?testUid=u_new&testName=Yangi`,
    `localStorage.removeItem('growmate_clean_zero_v2_growth_setup_u_new')`, 'goal quiz', ['sign-in', 'home']);
  await starts('signed out', APP, null, 'sign-in', ['home']);
} catch (err) {
  failures++;
  console.log('FAIL  script stopped:', err.message);
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
