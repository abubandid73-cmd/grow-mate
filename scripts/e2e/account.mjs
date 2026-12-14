// The account's data on the server: reinstall, two phones, no internet, two accounts (see README.md).
//   node --experimental-websocket scripts/e2e/account.mjs <screenshot dir>
import { mkdirSync, readFileSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const EMU = 'http://127.0.0.1:8080';
const PROJECT = 'growmate-246f5';
const K = 'growmate_clean_zero_v2';
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
const setRules = async (content) => {
  const res = await fetch(`${EMU}/emulator/v1/projects/${PROJECT}:securityRules`, {
    method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }),
  });
  if (!res.ok) throw new Error(await res.text());
};
const docOf = async (path) =>
  (await (await fetch(`${EMU}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: { Authorization: 'Bearer owner' } })).json()).fields;
const server = async (uid) => {
  const f = (await docOf(`users/${uid}/private/state`))?.sections?.mapValue.fields;
  return f ? Object.fromEntries(Object.entries(f).map(([k, v]) => [k, JSON.parse(v.stringValue)])) : null;
};
const until = async (fn, ms = 12000) => {
  for (let t = 0; t < ms; t += 400) { if (await fn()) return true; await sleep(400); }
  return false;
};
const titles = (p, uid) => p.eval(`JSON.parse(localStorage.getItem('${K}@${uid}_tasks') || '[]').map((x) => x.title)`);
const url = (uid, name, late) => `${APP}?testUid=${uid}&testName=${name}${late ? '&testLate' : ''}`;
const addTask = async (p, title) => {
  await p.click('Vazifalar');
  await p.click("Yangi vazifa qo'shish");
  await p.type('.fixed.inset-0 input[type=text]', title);
  await p.click("Vazifani qo'shish");
};
const offline = async (p, off) => { await p.cdp('Network.enable'); await p.cdp('Network.emulateNetworkConditions', { offline: off, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); };

// The rules of the real project, so a write they refuse fails here too.
await setRules(readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'));
const browser = await launch();
try {
  const growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
    plannedWeekdays: [0, 1, 2, 3, 4, 5, 6], weeklyTargetMinutes: 420, trustSince: today };
  const task = (id, title) => ({ id, title, duration: '30 min', completed: false, priority: 'medium', date: today, category: 'study' });

  // 1. A phone that updates from 1.23.
  const one = await browser.newPhone('one', { width: 411, height: 914 });
  const old = {
    user: { id: 'aaa_me', uid: 'aaa_me', name: 'Aziz Karimov', username: '@azizk', bio: 'Salom', level: 3, xp: 275, nextLevelXp: 300, streak: 0, email: '', isPro: false, age: 24, location: 'Xorazm', growth, consistencyDays: 0, avatar: '' },
    tasksByUser: { aaa_me: [task('x-1', 'Birinchi'), task('x-2', 'Ikkinchi')], zzz_bek: [task('x-9', 'Bekniki')] },
    goals: [{ id: 'g-9', title: 'IELTS 7.0', icon: '🎯', completedSessions: 2, totalSessions: 7, progress: 28, category: 'ielts', period: 'weekly' }],
  };
  await one.onNewDocument(`if (!localStorage.getItem('e2e_old')) {
    localStorage.setItem('e2e_old', '1'); localStorage.setItem('${K}_growth_setup_aaa_me', 'done');
    const old = ${JSON.stringify(old)}; for (const k in old) localStorage.setItem('${K}_' + k, JSON.stringify(old[k]));
    localStorage.setItem('aiCoachChat', JSON.stringify([{ role: 'user', text: 'Maxfiy savol' }]));
  }`);
  await one.goto(url('aaa_me', 'Aziz'), 4000);
  await until(async () => (await server('aaa_me'))?.tasks?.length === 2);
  let s = await server('aaa_me');
  check('data from 1.23 is saved on the server', s?.tasks?.length === 2 && s.profile.xp === 275 && s.goals[0].title === 'IELTS 7.0', JSON.stringify(s)?.slice(0, 300));
  check('an edited name is not replaced by the sign-in name', s?.profile.name === 'Aziz Karimov', s?.profile.name);
  check('the old shared keys are gone', await one.eval(`localStorage.getItem('${K}_user') === null && localStorage.getItem('${K}_tasksByUser') === null`));

  // 2. Another phone (or the same one after a reinstall), signing in from the start page.
  const two = await browser.newPhone('two', { width: 411, height: 914 });
  await two.goto(url('aaa_me', 'Aziz', true), 900);
  await two.shot(`${OUT}/ac-1-loading.png`);
  await until(async () => (await titles(two, 'aaa_me')).length === 2);
  await sleep(1500);
  await two.shot(`${OUT}/ac-2-restored.png`);
  let text = await two.text();
  check('the new phone shows Home, not the goal questions', text.includes('Salom, Aziz') && !text.includes('Sherik topish\n'), text.slice(0, 300));
  check('and has the tasks and goals', (await titles(two, 'aaa_me')).join() === 'Birinchi,Ikkinchi', (await titles(two, 'aaa_me')).join());
  await two.click('Profil');
  check('and the region', (await two.text()).includes('Xorazm'));
  const pub = await docOf('users/aaa_me');
  check('the public profile kept its XP', pub.xp?.integerValue === '275', JSON.stringify(pub.xp));
  await two.click('Bosh');

  // 3. Both open at once.
  await addTask(two, 'Uchinchi');
  check('a task added on one phone appears on the other', await until(async () => (await titles(one, 'aaa_me')).includes('Uchinchi')));

  // 4. One has no internet while both change things.
  await offline(one, true);
  await addTask(one, 'Internetsiz');
  await one.click('Vazifalar');
  await one.eval(`(() => { const row = [...document.querySelectorAll('[role=checkbox]')].find((e) => e.innerText.includes('Birinchi')).parentElement; row.querySelector('[aria-label="O\\'chirish"]').click(); })()`);
  await one.click('Yopish');
  await addTask(two, 'Boshqa telefondan');
  await sleep(3500);
  check('offline changes stay on the phone', (await titles(one, 'aaa_me')).includes('Internetsiz') && !(await server('aaa_me')).tasks.some((x) => x.title === 'Internetsiz'));
  await offline(one, false);
  await one.eval(`window.dispatchEvent(new Event('online'))`);
  const want = ['Boshqa telefondan', 'Ikkinchi', 'Internetsiz', 'Uchinchi'].join();
  await until(async () => (await titles(one, 'aaa_me')).sort().join() === want && (await titles(two, 'aaa_me')).sort().join() === want, 45000);
  check('then both phones have every change', (await titles(one, 'aaa_me')).sort().join() === want && (await titles(two, 'aaa_me')).sort().join() === want,
    `${(await titles(one, 'aaa_me')).sort()} | ${(await titles(two, 'aaa_me')).sort()}`);

  // 5. Quiet when nothing happens.
  await sleep(4000);
  const before = await docOf('users/aaa_me/private/state');
  await sleep(6000);
  const after = await docOf('users/aaa_me/private/state');
  const moved = Object.keys(after.sections.mapValue.fields).filter((k) => after.sections.mapValue.fields[k].stringValue !== before.sections.mapValue.fields[k]?.stringValue);
  check('no saving back and forth', after.updatedAt.stringValue === before.updatedAt.stringValue, `changed: ${moved.map((k) => `${k} ${before.sections.mapValue.fields[k]?.stringValue} -> ${after.sections.mapValue.fields[k].stringValue}`)}`);

  // 6. Signing out right after a change.
  await addTask(two, 'Chiqishdan oldin');
  await two.click('Profil');
  await two.click('Chiqish');
  check('a change made just before signing out is saved', await until(async () => (await server('aaa_me')).tasks.some((x) => x.title === 'Chiqishdan oldin')));

  // 7. Another account on the first phone, then back.
  await one.goto(url('u_dil', 'Dilnoza', true), 6000);
  s = await server('u_dil');
  const leak = await one.eval(`Object.keys(localStorage).filter((k) => k.startsWith('${K}@u_dil_') && !k.endsWith('_people')).map((k) => localStorage.getItem(k)).join(' ')`);
  check('another account sees nothing of the first', !/Ikkinchi|IELTS 7\.0|Aziz Karimov|Maxfiy/.test(leak) && s?.tasks.length === 0 && s.profile.xp === 0, leak.slice(0, 200));
  check('it gets its goal from its public profile, without the questions', s?.profile.growth?.area === 'ielts' && (await one.text()).includes('Salom, Dilnoza'), (await one.text()).slice(0, 200));
  await one.goto(url('zzz_bek', 'Bek', true), 5000);
  check('tasks of a second account from 1.23 went to it', (await titles(one, 'zzz_bek')).join() === 'Bekniki');
  await one.goto(url('aaa_me', 'Aziz', true), 5000);
  check('the first account is back as it was', (await titles(one, 'aaa_me')).length === 5 && (await one.text()).includes('Salom, Aziz'), String(await titles(one, 'aaa_me')));

  // 8. Someone new still answers the goal questions.
  const three = await browser.newPhone('three', { width: 411, height: 914 });
  await three.goto(url('u_new', 'Yangi', true), 6000);
  await three.shot(`${OUT}/ac-3-new.png`);
  text = await three.text();
  check('a new person gets the goal questions', !text.includes('Salom, Yangi') && !text.includes('yuklanmoqda'), text.slice(0, 200));

  const errors = [...one.errors, ...two.errors, ...three.errors].filter((e) => !/net::|Failed to load|offline|unavailable/i.test(e));
  check('no page errors', errors.length === 0, errors.join('\n').slice(0, 800));
} finally {
  await browser.close();
  await setRules("rules_version='2'; service cloud.firestore { match /databases/{d}/documents { match /{p=**} { allow read, write: if true; } } }");
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
