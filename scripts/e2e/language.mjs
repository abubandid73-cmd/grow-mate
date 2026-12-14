// Messages follow the language of the app (see README.md).
//   node --experimental-websocket scripts/e2e/language.mjs <screenshot dir>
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
const WORDS = {
  ru: { profile: 'Профиль', edit: 'Изменить', save: 'Сохранить', saved: 'Профиль обновлён!', out: 'Выйти', bye: 'Вы вышли из аккаунта' },
  en: { profile: 'Profile', edit: 'Edit', save: 'Save', saved: 'Profile updated!', out: 'Log out', bye: 'You are signed out' },
  uz: { profile: 'Profil', edit: 'Tahrirlash', save: 'Saqlash', saved: 'Profil yangilandi!', out: 'Chiqish', bye: 'Hisobdan chiqdingiz' },
};
// Screens with fixed text that used to be only in Uzbek: [what to tap from Home, name].
const NAMES = {
  ru: { plan: 'Мой план', community: 'Сообщество', home: 'Главная', filters: 'Фильтры', find: 'Найти партнёра' },
  en: { plan: 'My plan', community: 'Community', home: 'Home', filters: 'Filters', find: 'Find a partner' },
};
const UZBEK = /o['‘’]|g['‘’]|\b(bilan|uchun|sherik\w*|haftalik|kuniga|saqlash|yosh|daraja\w*|hudud|loyiha|kurs|boshlang)\b/i;
const toast = (p) => p.eval(`document.querySelector('[data-toast]')?.innerText || ''`);
const browser = await launch();
try {
  for (const [lang, w] of Object.entries(WORDS)) {
    const p = await browser.newPhone(lang, { width: 411, height: 914 });
    await p.onNewDocument(`localStorage.setItem('${K}_language', '"${lang}"')`);
    await p.goto(`${APP}?testUid=u_dil&testName=Dilnoza`, 5000);
    const n = NAMES[lang];
    if (n) {
      // A coding goal: its levels, skills and plan are saved in Uzbek.
      await p.eval(`(() => { const k = '${K}@u_dil_user'; const u = JSON.parse(localStorage.getItem(k));
        u.growth = { area: 'coding', levelFrom: "Boshlang'ich", levelTo: "O'rta", timeSlot: 'evening', pace: 'medium', weakArea: 'Loyiha',
          plannedWeekdays: [0,1,2,3,4,5,6], weeklyTargetMinutes: 420, trustSince: '2026-12-01' };
        u.isPro = true; // Filters are a PRO button.
        localStorage.setItem('e2e_user', JSON.stringify(u)); })()`);
      await p.onNewDocument(`{ const u = localStorage.getItem('e2e_user'); if (u) { localStorage.setItem('${K}@u_dil_user', u); localStorage.removeItem('e2e_user'); } }`);
      await p.reload(4000);
      const look = async (name) => {
        await p.shot(`${OUT}/lang-${lang}-${name}.png`);
        const text = await p.text();
        const bad = text.split('\n').filter((x) => UZBEK.test(x));
        const wide = await p.eval(`document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth`);
        check(`${lang}: ${name}`, bad.length === 0 && wide <= 0, `uzbek: ${bad.join(' | ')}; too wide by ${wide}`);
      };
      await look('home');
      await p.click(n.plan);
      await look('plan');
      await p.reload(3500);
      await p.eval(`document.querySelector('button[aria-label="Check-in"]').click()`);
      await sleep(900);
      await look('checkin');
      await p.reload(3500);
      await p.click(n.find);
      await p.shot(`${OUT}/lang-${lang}-matches.png`);
      await p.click(n.filters);
      await look('filters');
      await p.reload(3500);
    }
    await p.click(w.profile);
    if (n) await p.shot(`${OUT}/lang-${lang}-profile.png`);
    await p.click(w.edit);
    await p.click(w.save, 500);
    check(`${lang}: profile saved`, (await toast(p)).includes(w.saved), await toast(p));
    await sleep(3500);
    await p.click(w.out, 500);
    check(`${lang}: signed out`, (await toast(p)).includes(w.bye), await toast(p));
  }
} finally {
  await browser.close();
}
console.log(failures ? `\n${failures} failed` : '\nall ok');
process.exit(failures ? 1 : 0);
