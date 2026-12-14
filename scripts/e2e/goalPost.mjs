// The window that opens from a goal post in Discover (see README.md).
//   node --experimental-websocket scripts/e2e/goalPost.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const BASE = 'http://127.0.0.1:8080/v1/projects/growmate-246f5/databases/(default)/documents';

const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
const post = (id, title, extra) => ({
  id, title, categoryId: 'education', subcategoryId: 'ielts', location: 'Toshkent', format: 'online', gender: 'any',
  durationDays: 30, peopleNeeded: 4, memberIds: ['zzz_bek'], authorId: 'zzz_bek', authorName: 'Bek', createdAt: ago(180),
  description: 'Har kuni 2 soat birga tayyorlanamiz.\nListening va Reading, kechqurun natijani yozamiz.',
  likedByIds: [], comments: [], pendingRequests: [], ...extra,
});
const posts = [
  post('gp_bek', 'IELTS 7.0 uchun birga tayyorlanamiz', {
    memberIds: ['zzz_bek', 'zzz_cho'],
    members: [{ id: 'zzz_cho', name: 'Cho', role: 'member', joinedAt: ago(60) }],
    comments: [{ id: 'c1', authorId: 'zzz_cho', authorName: 'Cho', text: 'Qaysi vaqtda boshlaymiz?', createdAt: ago(20) }],
  }),
  post('gp_me', 'Har kuni ertalab 5 km yugurish', {
    authorId: 'aaa_me', authorName: 'Aziz', memberIds: ['aaa_me'], categoryId: 'sport', subcategoryId: 'running', format: 'offline', location: 'Fergana',
    pendingRequests: [{ userId: 'u_dil', userName: 'Dilnoza', userAge: 22, userLocation: 'Toshkent', createdAt: ago(5) }],
  }),
];
posts.push(
  // What most real posts look like: one person, many seats, one line of text.
  post('gp_book', 'Oyiga 2 ta kitob', { categoryId: 'reading', subcategoryId: 'nonfiction', peopleNeeded: 10, authorId: 'zzz_cho', authorName: 'Cho', memberIds: ['zzz_cho'], description: 'Kitob o‘qiymiz', createdAt: ago(300) }),
  post('gp_code', 'Frontend dasturchi bo‘lib ishga kirish uchun React va TypeScriptni birga o‘rganamiz', { subcategoryId: 'coding', peopleNeeded: 20, authorId: 'u_dil', authorName: 'Dilnoza Abdurahmonova', memberIds: ['u_dil'], format: 'hybrid', location: 'Farg‘ona viloyati', description: '', createdAt: ago(400) })
);
const str = (v) => ({ stringValue: v });
for (const p of posts) {
  // The payload holds the whole post; the plain fields are what the rules look at.
  const list = (k) => ({ arrayValue: { values: (p[k] || []).map((x) => (typeof x === 'string' ? str(x) : { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([a, b]) => [a, typeof b === 'number' ? { integerValue: String(b) } : str(b)])) } })) } });
  const fields = { id: str(p.id), title: str(p.title), authorId: str(p.authorId), payload: str(JSON.stringify(p)) };
  for (const k of ['memberIds', 'members', 'pendingRequests', 'likedByIds', 'comments']) fields[k] = list(k);
  const res = await fetch(`${BASE}/goal_posts/${p.id}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(await res.text());
}

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const stored = async (id) => {
  const d = await (await fetch(`${BASE}/goal_posts/${id}`, { headers: { Authorization: 'Bearer owner' } })).json();
  return JSON.stringify(d.fields);
};
const openPost = async (p, title) => {
  const ok = await p.eval(`(() => { const a = [...document.querySelectorAll('article')].find((e) => e.innerText.includes(${JSON.stringify(title)})); a?.click(); return !!a; })()`);
  if (!ok) throw new Error(`no post "${title}": ${(await p.text()).slice(0, 400)}`);
  await sleep(1200);
};
const SHEET = `document.querySelector('.fixed.inset-0 .overflow-y-auto')`;
const scrollSheet = async (p, to) => { await p.eval(`(${SHEET}).scrollTop = ${to}`); await sleep(300); };

const browser = await launch();
try {
  const p = await browser.newPhone('Aziz', { width: 411, height: 914 });
  await p.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 1500);
  await p.eval(`(() => {
    localStorage.setItem('growmate_clean_zero_v2_growth_setup_aaa_me', 'done');
    const u = JSON.parse(localStorage.getItem('growmate_clean_zero_v2@aaa_me_user') || '{}');
    u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
      plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: new Date().toISOString().slice(0, 10) };
    localStorage.setItem('growmate_clean_zero_v2@aaa_me_user', JSON.stringify(u));
  })()`);
  await p.reload(4000);
  await p.shot(`${OUT}/gp-0-home.png`);
  await p.click('Jamiyat');
  if (!(await p.eval(`!!document.querySelector('article')`))) await p.click("E'lonlar");
  await p.shot(`${OUT}/gp-1-list.png`);
  const list = await p.eval(`[...document.querySelectorAll('article, option')].map((e) => e.textContent).join(' | ')`);
  check('regions are in Uzbek, also on old posts', list.includes("Farg'ona") && !/Fergana|Tashkent|Samarkand|Bukhara|Andijan/.test(list), list);
  await p.eval(`(() => { const s = document.querySelector('select[aria-label="Region filter"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, "Farg'ona"); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(400);
  const found = await p.eval(`[...document.querySelectorAll('article')].map((e) => e.innerText).join(' | ')`);
  check('the region filter finds the old post', found.includes('5 km') && !found.includes('IELTS 7.0'), found);
  await p.eval(`(() => { const s = document.querySelector('select[aria-label="Region filter"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, 'all'); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await sleep(400);

  await openPost(p, 'IELTS 7.0');
  await p.shot(`${OUT}/gp-2-other.png`);
  const text = await p.eval(`(${SHEET}).innerText`);
  check('no raw dates on the window', !/\d{4}-\d\d-\d\dT/.test(text), text);
  const visible = await p.eval(`(() => { const b = [...document.querySelectorAll('button')].find((e) => e.innerText.includes('rovi yuborish')); const r = b?.getBoundingClientRect(); return !!r && r.bottom <= innerHeight; })()`);
  check('join button is on screen without scrolling', visible);
  check('nothing shows under the bottom bar', await p.eval(`document.querySelector('.fixed.inset-0 .sticky').getBoundingClientRect().bottom >= innerHeight - 1`));
  check('no sideways scroll', await p.eval(`(${SHEET}).scrollWidth <= (${SHEET}).clientWidth`));
  await p.type('.fixed.inset-0 input', 'Ertalab soat 7 da');
  await p.click('Yuborish', 1200);
  check('comment is saved', (await stored('gp_bek')).includes('Ertalab soat 7 da'));
  await scrollSheet(p, 9999);
  await p.shot(`${OUT}/gp-3-other-bottom.png`);
  await p.click('rovi yuborish', 1200);
  check('join request is saved', (await stored('gp_bek')).includes('"aaa_me"'));
  await p.shot(`${OUT}/gp-4-pending.png`);
  await p.click('Yopish');

  for (const [title, file] of [['2 ta kitob', 'gp-9-sparse'], ['Frontend', 'gp-10-long']]) {
    await openPost(p, title);
    check(`${title}: no sideways scroll`, await p.eval(`(${SHEET}).scrollWidth <= (${SHEET}).clientWidth`));
    await p.shot(`${OUT}/${file}.png`);
    await p.click('Yopish');
  }
  await p.eval(`document.querySelector('main').scrollTop = 520`);
  await sleep(300);
  await p.shot(`${OUT}/gp-1-list2.png`);

  await openPost(p, '5 km');
  await p.shot(`${OUT}/gp-5-mine.png`);
  await p.eval(`document.documentElement.classList.remove('dark-mode'); document.querySelectorAll('.dark-mode').forEach((e) => e.classList.remove('dark-mode'))`);
  await p.shot(`${OUT}/gp-6-mine-light.png`);
  await p.click('Qabul qilish', 1200);
  check('request is accepted', JSON.parse(await stored('gp_me')).memberIds.arrayValue.values.length === 2);
  await scrollSheet(p, 9999);
  await p.shot(`${OUT}/gp-7-mine-bottom.png`);
  // Keyboard open: less height, the field in view, the bottom bar out of the way.
  await p.cdp('Emulation.setDeviceMetricsOverride', { width: 411, height: 540, deviceScaleFactor: 2, mobile: true });
  await p.eval(`(() => { const i = document.querySelector('.fixed.inset-0 input'); i.focus(); i.scrollIntoView({ block: 'nearest' }); })()`);
  await p.type('.fixed.inset-0 input', 'Ertaga boshlaymiz');
  await sleep(400);
  check('comment field is in view with the keyboard open', await p.eval(`(() => { const r = document.querySelector('.fixed.inset-0 input').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`));
  await p.shot(`${OUT}/gp-11-keyboard.png`);
  await p.click('Yopish');
  await p.click('Boshqa amallar');
  await p.shot(`${OUT}/gp-8-menu.png`);
  check('no errors in the console', p.errors.length === 0, p.errors.join('\n'));
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
