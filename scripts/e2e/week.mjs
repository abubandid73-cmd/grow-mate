// Home's week row, the navigation without words, and moving between pages (see README.md).
import { launch, sleep } from './cdp.mjs';
import { put } from './store.mjs';

const OUT = process.argv[2] || 'e2e-shots';
const APP = (process.env.APP_URL || 'http://127.0.0.1:5174/') + '?testUid=u_dil&testName=Dilnoza';
let failures = 0;
const check = (name, ok, more = '') => {
  console.log(`${ok ? 'ok   ' : 'FAIL '} ${name}${ok ? '' : `\n      ${more}`}`);
  if (!ok) failures++;
};
const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const index = (now.getDay() + 6) % 7; // Monday first
const day = (i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - index, 12);

// A check-in on the first day of this week, whichever day the test runs.
await put(`users/u_dil/checkins/${key(day(0))}`, {
  uid: 'u_dil', date: key(day(0)), items: [{ title: 'Reading matni', minutes: 25 }], plannedCount: 1,
  proofType: 'none', mood: 'good', createdAt: day(0).toISOString(),
});

const browser = await launch({ port: 9391 });
try {
  const p = await browser.newPhone('dilnoza', { width: 390, height: 844 });
  await p.goto(APP, 6000);
  const DAYS = `[...document.querySelectorAll('main .grid-cols-7 button')]`;
  const open = async (i) => { await p.eval(`${DAYS}[${i}].click()`); await sleep(700); return p.eval(`document.querySelector('.fixed.inset-0')?.innerText || ''`); };
  const close = () => p.click('Yopish');

  check('the week has seven buttons', (await p.eval(`${DAYS}.length`)) === 7);
  let text = await open(0);
  check('a day shows its check-in', text.includes('Reading matni') && text.includes('25'), text);
  await p.shot(`${OUT}/wk-1-checkin.png`);
  await close();
  if (index < 6) {
    text = await open(6);
    check('a day ahead says so', text.includes('hali kelmagan'), text);
    await close();
  }
  text = await open(index);
  check('today offers to add a task', text.includes("Vazifa qo'shish"), text);
  await p.shot(`${OUT}/wk-2-today.png`);
  if (index > 0) {
    check('today offers a check-in', text.includes('Check-in qilish'), text);
    await p.click('Check-in qilish', 1200);
    check('it opens the check-in page', !(await p.eval(`!!document.querySelector('.gm-nav-bar')`)));
  } else await close();
  await p.goto(APP, 5000);

  check('the navigation has no words', (await p.eval(`document.querySelector('.gm-nav-bar').innerText.replace(/[\\d\\s]/g, '')`)) === '');
  for (const name of ['Jamiyat', 'Chat', 'Profil', 'Jamiyat', 'Bosh']) {
    await p.eval(`document.querySelector('.gm-nav-bar button[aria-label="${name}"]').click()`);
    await sleep(60);
    check(`${name}: cards appear one by one`, await p.eval(`document.getAnimations().some((a) => a.animationName === 'page-part')`));
    await sleep(1300);
    const left = await p.eval(`(() => { const m = document.querySelector('main'); return getComputedStyle(m).transform + document.getAnimations().filter((a) => /^page-/.test(a.animationName) && a.playState === 'running').length; })()`);
    check(`${name}: nothing keeps moving`, left === 'none0', left);
  }
  // The glass lens: it appears under a finger, follows it, and the page changes only where it is let go.
  const touch = (type, x, y) => p.cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (bar, from, to) => {
    const r = await p.eval(`(() => { const r = document.querySelector(${JSON.stringify(bar)}).getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width }; })()`);
    await touch('touchStart', r.x + r.w * from, r.y);
    await sleep(250);
    const lens = await p.eval(`!!document.querySelector('.gm-lens')`);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', r.x + r.w * (from + ((to - from) * i) / 8), r.y); await sleep(16); }
    await touch('touchEnd');
    await sleep(1000);
    return lens && !(await p.eval(`!!document.querySelector('.gm-lens')`));
  };
  const current = () => p.eval(`document.querySelector('.gm-nav-bar [aria-current=page]')?.getAttribute('aria-label')`);
  check('the lens shows while pressed and goes away after', await drag('.gm-nav-bar', 0.1, 0.9));
  check('dragging to the last icon opens the profile', (await current()) === 'Profil', await current());
  await drag('main .gm-glass', 0.25, 0.75);
  check('dragging the switch chooses the other tab', await p.eval(`[...document.querySelectorAll('main button[aria-current=page]')].some((b) => b.innerText === 'Qoidalar')`));
  await drag('.gm-nav-bar', 0.9, 0.1);
  check('and back to Home', (await current()) === 'Bosh', await current());

  await p.eval(`document.querySelector('main header button').click()`);
  await sleep(900);
  check('the picture on Home opens the profile', await p.eval(`document.querySelector('.gm-nav-bar [aria-current=page]')?.getAttribute('aria-label') === 'Profil'`));
  check('no errors in the console', p.errors.length === 0, p.errors.join('\n'));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
