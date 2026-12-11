// End-to-end check of partners and chat against the local emulator (see README.md).
//   node --experimental-websocket scripts/e2e/run.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
}

const browser = await launch();
async function signIn(uid, name) {
  const p = await browser.newPhone(name);
  await p.goto(`${APP}?testUid=${uid}&testName=${encodeURIComponent(name)}`, 1500);
  // As after the goal quiz: setup done and a goal (IELTS) on the profile.
  await p.eval(`(() => {
    localStorage.setItem('growmate_clean_zero_v2_growth_setup_${uid}', 'done');
    const u = JSON.parse(localStorage.getItem('growmate_clean_zero_v2_user') || '{}');
    u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
      plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: new Date().toISOString().slice(0, 10) };
    localStorage.setItem('growmate_clean_zero_v2_user', JSON.stringify(u));
  })()`);
  await p.reload(4000);
  return p;
}
/** Back to the chat list (the Chat tab), whatever is open. */
async function chatTab(p) {
  const inConversation = await p.eval(`!!document.querySelector('input[placeholder]') && !document.querySelector('nav[aria-label]')`);
  if (inConversation) await p.click('Orqaga');
  else await p.click('Chat');
}

try {
  // 1. Both partners are there, though neither is in the first 100 users.
  const aziz = await signIn('aaa_me', 'Aziz');
  await aziz.shot(`${OUT}/01-aziz-home.png`);
  let text = await aziz.text();
  check('home shows 2 of 3 partners', text.includes('Sheriklar 2/3'), text.slice(0, 300));

  // 2. Leaving the app and coming back keeps them.
  await aziz.reload(4000);
  text = await aziz.text();
  check('partners still there after reopening the app', text.includes('Sheriklar 2/3'));

  // 3. Chat list: one row per partner, newest first, both unread.
  await aziz.click('Chat');
  await aziz.shot(`${OUT}/02-aziz-chat-list.png`);
  text = await aziz.text();
  const iCho = text.indexOf('Cho'), iBek = text.indexOf('Bek');
  check('chat list has Bek and Cho', iCho >= 0 && iBek >= 0, text.slice(0, 400));
  check('newest chat (Cho) is first', iCho >= 0 && iCho < iBek);
  check('both rows are marked unread', (await aziz.eval(`document.querySelectorAll('[aria-label="yangi"]').length`)) === 2);

  // 4. Opening Bek opens Bek's chat (not the first partner's), and sending works.
  await aziz.click('Bek');
  text = await aziz.text();
  check('Bek row opens the chat with Bek', text.includes('Salom Aziz, bugun 20 ta so‘z yodladim') && !text.includes('Ertaga ertalab'));
  await aziz.type('input[placeholder]', 'Salom Bek, men ham!');
  await aziz.click('Yuborish', 1500);
  await aziz.shot(`${OUT}/03-aziz-chat-bek.png`);
  check('sent message shows in Bek chat', (await aziz.text()).includes('Salom Bek, men ham!'));

  // 5. Opening Cho opens Cho's chat.
  await chatTab(aziz);
  check('opened chat is no longer unread', (await aziz.eval(`document.querySelectorAll('[aria-label="yangi"]').length`)) === 1);
  await aziz.click('Cho');
  text = await aziz.text();
  check('Cho row opens the chat with Cho', text.includes('Ertaga ertalab mashq qilamizmi?') && !text.includes('Salom Bek, men ham!'));

  // 6. Bek's phone gets the message, in Aziz's chat.
  const bek = await signIn('zzz_bek', 'Bek');
  await bek.click('Chat');
  await bek.shot(`${OUT}/04-bek-chat-list.png`);
  text = await bek.text();
  check('Bek sees Aziz in the chat list with the new message', text.includes('Aziz') && text.includes('Salom Bek, men ham!'), text.slice(0, 300));

  // 7. A group of Aziz, Bek and Cho.
  await chatTab(aziz);
  await aziz.click('Yangi guruh');
  await aziz.type('input[placeholder^="Masalan"]', 'IELTS jamoasi');
  await aziz.shot(`${OUT}/05-aziz-new-group.png`);
  await aziz.click('Guruh ochish', 2500);
  text = await aziz.text();
  check('new group opens', text.includes('IELTS jamoasi'), text.slice(0, 300));
  await aziz.type('input[placeholder]', 'Hammaga salom!');
  await aziz.click('Yuborish', 1500);
  await aziz.shot(`${OUT}/06-aziz-group.png`);

  const cho = await signIn('zzz_cho', 'Cho');
  await cho.click('Chat', 2000);
  await cho.shot(`${OUT}/07-cho-chat-list.png`);
  text = await cho.text();
  check('Cho sees the group in the chat list', text.includes('IELTS jamoasi'), text.slice(0, 300));
  await cho.click('IELTS jamoasi', 2000);
  text = await cho.text();
  check('Cho reads the group message', text.includes('Hammaga salom!'), text.slice(0, 300));
  await cho.type('input[placeholder]', 'Salom hammaga!');
  await cho.click('Yuborish', 2000);
  await chatTab(bek);
  await bek.click('IELTS jamoasi', 2000);
  text = await bek.text();
  check('Bek sees both group messages', text.includes('Hammaga salom!') && text.includes('Salom hammaga!'), text.slice(0, 300));
  await bek.shot(`${OUT}/08-bek-group.png`);

  // 8. The AI button stays put when coming back to Home.
  await chatTab(aziz);
  await aziz.click('Bosh', 0);
  const spots = [];
  for (let i = 0; i < 8; i++) {
    spots.push(await aziz.eval(`(() => { const b = document.querySelector('[aria-label="AI murabbiy"]'); if (!b) return null; const r = b.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); })()`));
    await sleep(40);
  }
  const seen = spots.filter(Boolean);
  check('AI button appears in place, no fly-in from the corner', seen.length > 0 && new Set(seen).size === 1 && seen[0] !== '12,12', spots.join(' '));

  // 9. Partner limit: 2 partners + 1 request = 3.
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 3000);
  await aziz.click('Sheriklar 2/3');
  await aziz.click('Yana sherik topish', 1500);
  await aziz.shot(`${OUT}/09-aziz-matches.png`);
  text = await aziz.text();
  check('match screen shows the partner count', text.includes('Sheriklar 2/3'));
  check('a free candidate is suggested', text.includes('Dilnoza'), text.slice(0, 400));

  for (const p of [aziz, bek, cho]) {
    const errs = p.errors.filter((e) => e && !/Could not reach Cloud Firestore|ERR_CONNECTION_REFUSED|Failed to fetch|api\/|\[push\]|\[analytics\]/i.test(e));
    check(`no app errors on ${p.name}'s phone`, errs.length === 0, errs.slice(0, 3).join(' | '));
  }
} catch (err) {
  failures++;
  console.log('FAIL  script stopped:', err.message);
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
