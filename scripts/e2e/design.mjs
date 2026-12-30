// Design check: Home, chat and profile in both themes and on three phone heights, plus whether the
// floating AI button covers the check-in card (see README.md).
//   node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/design.mjs <screenshot dir>
import { mkdirSync } from 'node:fs';
import { launch } from './cdp.mjs';

const OUT = process.argv[2] || 'e2e-shots';
mkdirSync(OUT, { recursive: true });
const APP = process.env.APP_URL || 'http://127.0.0.1:5174/';
const PHONES = [
  ['tall', 412, 914],
  ['mid', 390, 844],
  ['short', 360, 740],
];
let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${detail}` : ''}`);
  if (!ok) failures++;
};

const browser = await launch({ port: 9395 });
async function phone(uid, name, size, theme) {
  const p = await browser.newPhone(`${name}-${size[0]}-${theme}`, { width: size[1], height: size[2] });
  await p.goto(`${APP}?testUid=${uid}&testName=${encodeURIComponent(name)}`, 1500);
  await p.eval(`(() => {
    localStorage.setItem('growmate_clean_zero_v2_growth_setup_${uid}', 'done');
    localStorage.setItem('growmate_clean_zero_v2_themePreference', JSON.stringify('${theme}'));
    localStorage.removeItem('aiBubblePosition');
    const u = JSON.parse(localStorage.getItem('growmate_clean_zero_v2@${uid}_user') || '{}');
    u.growth = { area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
      plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: new Date().toISOString().slice(0, 10) };
    localStorage.setItem('growmate_clean_zero_v2@${uid}_user', JSON.stringify(u));
  })()`);
  await p.reload(4500);
  return p;
}

// How much text the AI button covers, in px² (0 = nothing): every text node's own boxes, so text next
// to an icon counts too and empty padding does not. `within` picks the part of the screen.
const coveredText = (p, within) =>
  p.eval(`(() => {
    const ai = document.querySelector('button.gm-float');
    const root = (${within})();
    if (!ai || !root) return -1;
    const a = ai.getBoundingClientRect();
    let area = 0;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        const w = Math.min(a.right, r.right) - Math.max(a.left, r.left);
        const h = Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top);
        if (w > 0 && h > 0) area += w * h;
      }
    }
    return Math.round(area);
  })()`);
const CHECKIN = `() => [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Check-in'))`;
const ALL = `() => document.querySelector('main')`;
const navTop = (p) => p.eval(`document.querySelector('.gm-nav-bar').getBoundingClientRect().top`);
const aiBottom = (p) => p.eval(`document.querySelector('button.gm-float').getBoundingClientRect().bottom`);

try {
  for (const theme of ['dark', 'light']) {
    for (const size of PHONES) {
      const aziz = await phone('aaa_me', 'Aziz', size, theme);
      await aziz.shot(`${OUT}/home-${theme}-${size[0]}.png`);
      const card = await coveredText(aziz, CHECKIN);
      console.log(`info  ${theme} ${size[0]}: AI button covers ${card} px² of check-in text, ${await coveredText(aziz, ALL)} px² of any text`);
      check(`${theme} ${size[0]}: AI button leaves the check-in card readable`, card === 0, `${card} px²`);
      if (theme === 'dark') {
        check(`${size[0]}: AI button is above the navigation`, (await aiBottom(aziz)) <= (await navTop(aziz)));
      }
      if (size[0] === 'tall') {
        await aziz.click('Chat');
        await aziz.click('Bek');
        await aziz.shot(`${OUT}/chat-${theme}.png`);
        await aziz.click('Orqaga');
        await aziz.click('Profil');
        await aziz.shot(`${OUT}/profile-${theme}.png`);
      }
      await aziz.close?.();
    }
    // A new person: no partner, no streak yet.
    const dil = await phone('u_dil', 'Dilnoza', PHONES[0], theme);
    await dil.shot(`${OUT}/new-${theme}.png`);
  }
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
