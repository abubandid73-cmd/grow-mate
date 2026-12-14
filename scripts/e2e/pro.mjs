// PRO for inviting friends, the age filter, help and about (see README.md).
//   node --experimental-websocket scripts/e2e/pro.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';
const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const K = 'growmate_clean_zero_v2';
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};
// Stands in for the API: what was asked, and how many friends have come.
const API = `window.gmTestApi = async (path, body) => {
  const log = JSON.parse(localStorage.getItem('e2e_api') || '[]'); log.push([path, body]); localStorage.setItem('e2e_api', JSON.stringify(log));
  if (localStorage.getItem('e2e_offline')) throw new Error('offline');
  const n = Number(localStorage.getItem('e2e_count') || 0);
  return path.endsWith('/status') ? { count: n, needed: 3, pro: n >= 3 } : { counted: true };
};`;
const asked = (p, end) => p.eval(`JSON.parse(localStorage.getItem('e2e_api') || '[]').filter((x) => x[0].endsWith('${end}')).map((x) => x[1])`);
const sheet = (p) => p.eval(`document.querySelector('.fixed.inset-0 .overflow-y-auto')?.innerText || ''`);

// A code of Bek's, as his app would have made it.
const BASE = 'http://127.0.0.1:8080/v1/projects/growmate-246f5/databases/(default)/documents';
await fetch(`${BASE}/invites/BEKBEKBE`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { uid: { stringValue: 'zzz_bek' }, createdAt: { stringValue: 'now' } } }) });

const browser = await launch();
try {
  const p = await browser.newPhone('Dilnoza', { width: 411, height: 914 });
  await p.onNewDocument(API);
  await p.goto(`${APP}?testUid=u_dil&testName=Dilnoza`, 1500);
  await p.eval(`localStorage.setItem('e2e_count', '1')`);
  await p.reload(5000);
  await p.click('Profil');
  check('profile shows the progress', (await p.text()).includes('PRO’ni bepul oching · 1/3'), await p.text());
  await p.click('PRO’ni bepul');
  await p.shot(`${OUT}/pro-1.png`);
  let text = await sheet(p);
  check('PRO window: 1/3, nothing about money', /1\s*\/3/.test(text) && !/so'm|\$|Payme|Click/.test(text), text);
  await p.click('Do‘stni taklif qilish');
  await p.shot(`${OUT}/pro-2-invite.png`);
  check('invite window has the progress too', /1\s*\/3/.test(await sheet(p)));
  await p.click('Yopish');

  // The third friend comes while the app is open.
  await p.eval(`localStorage.setItem('e2e_count', '3'); document.dispatchEvent(new Event('visibilitychange'))`);
  await sleep(700);
  await p.shot(`${OUT}/pro-3-unlocked.png`);
  check('PRO unlocks with a message', (await p.text()).includes('PRO ochildi!'));
  check('profile says so', (await p.text()).includes('Grow Mate PRO: ochiq'));
  await sleep(2500);
  const doc = await (await fetch(`${BASE}/users/u_dil`, { headers: { Authorization: 'Bearer owner' } })).json();
  check('others see PRO', doc.fields.isPro?.booleanValue === true);
  await p.reload(4000);
  await p.click('Profil');
  check('still PRO after a restart, without a second message', (await p.text()).includes('PRO: ochiq') && !(await p.text()).includes('PRO ochildi!'));

  // The age filter really filters (everyone in the seed is 22).
  await p.click('Sherik');
  const before = (await p.text()).split('%').length;
  await p.click('Filtrlar');
  await p.shot(`${OUT}/pro-4-filter.png`);
  await p.eval(`(() => { const [a, b] = document.querySelectorAll('.fixed.inset-0 input[type=number]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(a, '30'); a.dispatchEvent(new Event('input', { bubbles: true })); set.call(b, '40'); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await p.click('saqlash');
  const after = (await p.text()).split('%').length;
  check('age filter hides people outside it', before > 1 && after === 1, `${before - 1} before, ${after - 1} after`);

  // Help and about.
  await p.reload(3500);
  await p.click('Profil');
  await p.click('Sozlamalar');
  await p.shot(`${OUT}/pro-5-settings.png`);
  await p.click('Yordam markazi');
  await p.shot(`${OUT}/pro-6-help.png`);
  check('help shows where to write', (await sheet(p)).includes('growmate.support@gmail.com'));
  await p.click('Yopish');
  await p.click('Sozlamalar');
  await p.click('Ilova haqida');
  await p.shot(`${OUT}/pro-7-about.png`);
  check('about shows the real version', /Versiya 1\.\d+/.test(await sheet(p)), await sheet(p));

  // A friend who comes with a code, first without a working server.
  const f = await browser.newPhone('Cho', { width: 411, height: 914 });
  await f.onNewDocument(API);
  await f.goto(`${APP}?testUid=m001&testName=Yangi`, 1500);
  await f.eval(`localStorage.setItem('e2e_offline', '1')`);
  await f.goto(`${APP}?testUid=m001&testName=Yangi&testInvite=${encodeURIComponent('growmate://invite/BEKBEKBE')}`, 6000);
  check('the invite opens', (await f.text()).includes('Bek'), (await f.text()).slice(0, 200));
  check('the code was sent', (await asked(f, '/claim')).some((b) => b.code === 'BEKBEKBE'));
  await f.eval(`localStorage.removeItem('e2e_offline'); localStorage.removeItem('e2e_api')`);
  await f.goto(`${APP}?testUid=m001&testName=Yangi`, 5000);
  check('sent again at the next start, as the first try failed', (await asked(f, '/claim')).some((b) => b.code === 'BEKBEKBE'));
  await f.eval(`localStorage.removeItem('e2e_api')`);
  await f.reload(4500);
  check('then never again', (await asked(f, '/claim')).length === 0);
  check('no page errors', [...p.errors, ...f.errors].filter((e) => !/net::|Failed to load|offline/i.test(e)).length === 0, [...p.errors, ...f.errors].join('\n').slice(0, 600));
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
