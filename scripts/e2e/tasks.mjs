// The tasks window: dates, what was left undone, history, and one list per account (see README.md).
//   node --experimental-websocket scripts/e2e/tasks.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const K = 'growmate_clean_zero_v2_';
const A = (uid) => `growmate_clean_zero_v2@${uid}_`;
const day = (back) => {
  const d = new Date(Date.now() - back * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const task = (title, back, completed = false, extra = {}) => ({
  id: `x-${title}`, title, duration: '30 min', completed, priority: 'medium', date: day(back), category: 'study', ...extra,
});
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};

const browser = await launch();
try {
  const p = await browser.newPhone('Aziz', { width: 411, height: 914 });
  const open = async (uid, name) => {
    await p.goto(`${APP}?testUid=${uid}&testName=${name}`, 1500);
    await p.eval(`(() => {
      localStorage.setItem('${K}growth_setup_${uid}', 'done');
      const u = JSON.parse(localStorage.getItem('${A(uid)}user') || '{}');
      u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
        plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: '${day(0)}' };
      localStorage.setItem('${A(uid)}user', JSON.stringify(u));
    })()`);
  };
  const stored = () => p.eval(`({ aaa_me: JSON.parse(localStorage.getItem('${A('aaa_me')}tasks') || '[]') })`);
  const sheet = () => p.eval(`document.querySelector('.fixed.inset-0 .overflow-y-auto')?.innerText || ''`);

  await open('aaa_me', 'Aziz');
  // What a phone updating from 1.22 holds: one shared list.
  const old = [
    task("30 ta yangi so'z yodlash", 0), task('Listening 1-test', 0, true), task('Essay yozish va sherikka yuborish', 1),
    task('Vocabulary takrorlash', 3), task('Reading 2 ta matn', 2, true), task('Mock imtihon', -2),
    { ...task('Sanasi xato', 0), id: `task-${Date.now() - 4 * 86_400_000}`, date: '2026-11-01' },
  ];
  // Put in before the app starts, because a running app saves its own state.
  await p.onNewDocument(`if (!localStorage.getItem('e2e_old')) {
    localStorage.setItem('e2e_old', '1');
    localStorage.setItem('${K}user', localStorage.getItem('${A('aaa_me')}user'));
    for (const k of Object.keys(localStorage)) if (k.startsWith('growmate_clean_zero_v2@')) localStorage.removeItem(k);
    localStorage.setItem('${K}tasks', ${JSON.stringify(JSON.stringify(old))});
  }`);
  await p.reload(4000);
  await p.click('Vazifalar');
  await p.shot(`${OUT}/tk-1-today.png`);
  let text = await sheet();
  check('tasks from 1.22 are kept', text.includes("30 ta yangi so'z yodlash") && (await stored()).aaa_me?.length === old.length, text);
  check('undone ones are under "Qolib ketgan"', /Qolib ketgan\s+3/.test(text), text);
  check('done ones from earlier days are not in the main list', !text.includes('Reading 2 ta matn'), text);
  check('no raw dates', !/20\d\d-\d\d/.test(text), text);

  await p.click("Bugunga o'tkazish");
  await p.shot(`${OUT}/tk-2-moved.png`);
  check('a task moves to today', (await stored()).aaa_me.find((x) => x.title.startsWith('Essay')).date === day(0));
  await p.click('Bekor qilish');
  check('the move can be undone', (await stored()).aaa_me.find((x) => x.title.startsWith('Essay')).date === day(1));

  await p.click('Tarix');
  await p.shot(`${OUT}/tk-3-history.png`);
  check('history has the done one', (await sheet()).includes('Reading 2 ta matn'));

  await p.click("Yangi vazifa qo'shish");
  await p.shot(`${OUT}/tk-4-new.png`);
  check('a new task is for today', (await p.eval(`document.querySelector('input[type=date]').value`)) === day(0));
  await p.type('.fixed.inset-0 input[type=text]', 'Yangi sinov');
  await p.click("Vazifani qo'shish");
  const added = (await stored()).aaa_me.find((x) => x.title === 'Yangi sinov');
  check('it is saved for today', added?.date === day(0), JSON.stringify(added));
  await p.shot(`${OUT}/tk-5-home.png`);
  check('Home counts it', /1\s*\/\s*3/.test(await p.text()));

  await open('u_dil', 'Dilnoza');
  await p.reload(4000);
  await p.click('Vazifalar');
  text = await sheet();
  check('another account sees none of them', text.includes('Bugunga vazifa yo‘q') && !text.includes('Yangi sinov'), text);
  await open('aaa_me', 'Aziz');
  await p.reload(4000);
  check('the first account still has them', (await stored()).aaa_me.length === old.length + 1);
  await p.click('Vazifalar');
  check('and sees them', (await sheet()).includes('Yangi sinov'));
  check('no page errors', p.errors.filter((e) => !/firebase|firestore|net::|Failed to load/i.test(e)).length === 0, p.errors.join('\n'));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
