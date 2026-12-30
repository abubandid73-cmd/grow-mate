// Every region picker, and the toast above the bottom menu (see README.md).
//   node --experimental-websocket scripts/e2e/regions.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const ALL = ['Toshkent', 'Toshkent viloyati', 'Andijon', 'Buxoro', "Farg'ona", 'Jizzax', 'Namangan', 'Navoiy',
  'Qashqadaryo', "Qoraqalpog'iston", 'Samarqand', 'Sirdaryo', 'Surxondaryo', 'Xorazm'];

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const options = (p, sel) => p.eval(`[...(document.querySelector(${JSON.stringify(sel)})?.options || [])].map((o) => o.text.trim())`);
const hasAll = (list) => ALL.every((r) => list.includes(r));
const pickOption = async (p, sel, value) => {
  await p.eval(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); if (!s || s.tagName !== 'SELECT') return; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, ${JSON.stringify(value)}); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(300);
};

const browser = await launch();
try {
  const p = await browser.newPhone('Aziz', { width: 411, height: 914 });
  const setUser = (extra) => p.eval(`(() => {
    localStorage.setItem('growmate_clean_zero_v2_growth_setup_aaa_me', 'done');
    const u = JSON.parse(localStorage.getItem('growmate_clean_zero_v2@aaa_me_user') || '{}');
    u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
      plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: new Date().toISOString().slice(0, 10) };
    Object.assign(u, ${JSON.stringify(extra)});
    localStorage.setItem('growmate_clean_zero_v2@aaa_me_user', JSON.stringify(u));
  })()`);
  await p.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 1500);
  await setUser({});
  await p.reload(4000);

  await p.click('Profil');
  await p.click('Tahrirlash');
  await p.shot(`${OUT}/rg-1-profile.png`);
  let list = await options(p, '#ep-location');
  check('profile: every region', hasAll(list), list.join(', '));
  await pickOption(p, '#ep-location', 'Xorazm');
  await p.click('Saqlash', 700);
  await p.shot(`${OUT}/rg-2-toast.png`);
  const gap = await p.eval(`(() => {
    const toast = document.querySelector('[data-toast]')?.getBoundingClientRect();
    const nav = document.querySelector('.gm-nav-bar')?.getBoundingClientRect();
    return toast && nav ? Math.round(nav.top - toast.bottom) : null;
  })()`);
  check('toast does not touch the bottom menu', gap !== null && gap >= 8, `gap ${gap}`);
  check('the chosen region is on the profile', (await p.text()).includes('Xorazm'));

  await p.click('Tahrirlash');
  await pickOption(p, '#ep-location', 'other');
  check('profile: own text can be typed', await p.eval(`!!document.querySelector('#ep-location-other')`));
  if (await p.eval(`!!document.querySelector('#ep-location-other')`)) {
    await p.type('#ep-location-other', 'Chilonzor');
    await p.click('Saqlash', 700);
    check('own text is saved', (await p.text()).includes('Chilonzor'));
    await p.click('Tahrirlash');
    check('own text is still there on the next edit',
      (await p.eval(`document.querySelector('#ep-location-other')?.value`)) === 'Chilonzor');
  }
  await p.click('Yopish');

  await sleep(3500);
  await p.click('Jamiyat');
  if (!(await p.eval(`!!document.querySelector('select[aria-label="Region filter"]')`))) await p.click("E'lonlar");
  list = await options(p, 'select[aria-label="Region filter"]');
  check('goal post filter: every region', hasAll(list), list.join(', '));
  check('no page errors', p.errors.filter((e) => !/firebase|firestore|net::|Failed to load/i.test(e)).length === 0, p.errors.join('\n'));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
