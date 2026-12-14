// End-to-end check of partners and chat against the local emulator (see README.md).
//   node --experimental-websocket scripts/e2e/run.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch, sleep } from './cdp.mjs';
import { seedLongChat } from './longChat.mjs';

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
    const u = JSON.parse(localStorage.getItem('growmate_clean_zero_v2@${uid}_user') || '{}');
    u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
      plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: new Date().toISOString().slice(0, 10) };
    localStorage.setItem('growmate_clean_zero_v2@${uid}_user', JSON.stringify(u));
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

  // 6b. A chat longer than one page (100 messages) still delivers new ones, and scrolls to them.
  await seedLongChat('aaa_me', 'zzz_bek', 120);
  await bek.reload(4000);
  await bek.click('Chat');
  await bek.click('Aziz', 2000);
  await chatTab(aziz);
  await aziz.click('Bek', 2000);
  await aziz.type('input[placeholder]', 'Uzun chatdagi yangi xabar');
  await aziz.click('Yuborish', 2000);
  await bek.shot(`${OUT}/04b-bek-long-chat.png`);
  text = await bek.text();
  check('long chat: Bek gets a new message after 100+', text.includes('Uzun chatdagi yangi xabar'), text.slice(-300));
  check('long chat: the new message is scrolled into view', await bek.eval(`(() => {
    const el = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && e.textContent.includes('Uzun chatdagi yangi xabar')).pop();
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  })()`));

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

  // 10. Evening reminder: on at 20:00 by default, the time can be changed and is remembered.
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 3000);
  const chosenTime = () => aziz.eval(`[...document.querySelectorAll('button[aria-pressed=true]')].map((b) => b.innerText).find((x) => /^\\d\\d:00$/.test(x)) || ''`);
  await aziz.click('Bildirishnomalar');
  check('reminder is at 20:00 by default', (await chosenTime()) === '20:00', await chosenTime());
  await aziz.click('21:00');
  await aziz.eval(`[...document.querySelectorAll('button')].find((b) => b.innerText === '21:00')?.scrollIntoView({ block: 'center' })`);
  await sleep(300);
  await aziz.shot(`${OUT}/10-aziz-reminder.png`);
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 3000);
  await aziz.click('Bildirishnomalar');
  check('chosen reminder time is remembered', (await chosenTime()) === '21:00', await chosenTime());
  await aziz.click('Kechki eslatma');
  check('no time choice when the reminder is off', (await chosenTime()) === '');

  // 11. Invite link: a new person opens Aziz's link, does the quiz, asks, and Aziz accepts.
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 3000);
  await aziz.click('Profil');
  await aziz.click('taklif qilish', 2000);
  const code = ((await aziz.text()).match(/\b[A-HJKMNP-Z2-9]{8}\b/) || [''])[0];
  check('Aziz gets an invite code', code !== '', (await aziz.text()).slice(0, 400));
  await aziz.shot(`${OUT}/11-aziz-invite.png`);
  const nodira = await browser.newPhone('Nodira');
  await nodira.goto(`${APP}?testUid=n_nodira&testName=Nodira&testInvite=${encodeURIComponent(`https://growmate.website/i/?c=${code}`)}`, 4000);
  check('the goal quiz comes before the invite', !(await nodira.text()).includes('Sizga taklif bor'));
  // The link is only in the first address; the app has to remember it.
  await nodira.goto(`${APP}?testUid=n_nodira&testName=Nodira`, 3000);
  await nodira.click('IELTS');
  await nodira.click('Davom etish');
  await nodira.click('5.5');
  await nodira.eval(`[...document.querySelectorAll('button')].filter((b) => b.innerText.trim() === '7.0').pop().click()`);
  await sleep(300);
  await nodira.click('Sherik', 3000);
  await nodira.shot(`${OUT}/12-nodira-invited.png`);
  text = await nodira.text();
  check('after the quiz the invite from Aziz opens', text.includes('Sizga taklif bor') && text.includes('Aziz'), text.slice(0, 400));
  await nodira.click('Sheriklik so\'rovi yuborish', 2500);
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 4000);
  check('a link alone does not make partners', (await aziz.text()).includes('Sheriklar 2/3'));
  await aziz.click('Sheriklar 2/3');
  await aziz.click('Yana sherik topish', 1500);
  check('Aziz sees the request', (await aziz.text()).includes('Nodira'), (await aziz.text()).slice(0, 300));
  await aziz.click('Qabul qilish', 2500);
  await nodira.goto(`${APP}?testUid=n_nodira&testName=Nodira`, 4000);
  text = await nodira.text();
  check('accepted: Nodira has Aziz as a partner', text.includes('Aziz bilan'), text.slice(0, 300));
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz&testInvite=${encodeURIComponent(`growmate://invite/${code}`)}`, 4000);
  check('own link does not open an invite', !(await aziz.text()).includes('Sizga taklif bor'));

  // 12. A community post: a mistake is shown by the button, a failed save is not called a success.
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 3000);
  await aziz.click('Jamiyat', 1200);
  await aziz.click("Maqsad e'lon qilish", 1000);
  await aziz.type('#goal-title', 'IELTS 7 birga');
  const publish = async (wait) => {
    await aziz.eval(`document.querySelector('button[type=submit]').scrollIntoView({ block: 'center' })`);
    await aziz.click("Saqlash va e'lon qilish", wait);
  };
  await publish(600);
  await aziz.shot(`${OUT}/13-aziz-post-mistake.png`);
  check('a missing description is pointed out where the button is', await aziz.eval(`(() => {
    const r = document.querySelector('[role=alert]')?.getBoundingClientRect();
    return Boolean(r) && r.top > 0 && r.bottom < innerHeight;
  })()`));
  await aziz.type('#goal-desc', 'Har kuni birga');
  await aziz.cdp('Network.enable');
  await aziz.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await publish(11000);
  text = await aziz.text();
  check('offline: says the post was not saved, keeps the form', text.includes("E'lon saqlanmadi") && !text.includes("e'lon qilindi"), text.slice(-400));
  await aziz.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await publish(9000);
  await aziz.goto(`${APP}?testUid=aaa_me&testName=Aziz`, 4000);
  await aziz.click('Jamiyat', 1500);
  await aziz.shot(`${OUT}/14-aziz-post.png`);
  text = await aziz.text();
  check('the post is in the community, once', text.split('IELTS 7 birga').length === 2, text.slice(0, 500));
  await bek.goto(`${APP}?testUid=zzz_bek&testName=Bek`, 4000);
  await bek.click('Jamiyat', 1500);
  check('other people see the post', (await bek.text()).includes('IELTS 7 birga'));

  // 13. "A new version is out" on Home: put off for a day, unless it is required.
  const withUpdate = (minBuild) => `${APP}?testUid=aaa_me&testName=Aziz&testBuild=19&testUpdate=${encodeURIComponent(
    JSON.stringify({ build: 20, version: '9.9', minBuild, notes: { uz: 'Sinov yangiligi' } })
  )}`;
  await aziz.goto(withUpdate(0), 4000);
  text = await aziz.text();
  check('Home offers the new version', text.includes('Yangi versiya bor 9.9') && text.includes('Sinov yangiligi'), text.slice(0, 300));
  await aziz.shot(`${OUT}/15-aziz-update.png`);
  await aziz.click('Keyinroq');
  check('"later" hides it', !(await aziz.text()).includes('Yangi versiya bor'));
  await aziz.goto(withUpdate(0), 4000);
  check('still hidden after a restart', !(await aziz.text()).includes('Yangi versiya bor'));
  await aziz.goto(withUpdate(20), 4000);
  text = await aziz.text();
  check('a required update shows anyway, without "later"', text.includes('Ilovani yangilash kerak') && (await aziz.eval(`!document.querySelector('[aria-label="Keyinroq"]')`)));

  for (const p of [aziz, bek, cho, nodira]) {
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
