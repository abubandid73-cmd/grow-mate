import { addDays } from './growth';

type Lang = 'uz' | 'ru' | 'en';

const UZ_WEEKDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const SHORT: Record<Lang, string[]> = {
  uz: ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};

const parse = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "Seshanba, 8-dekabr" */
export function longDate(key: string, lang: Lang): string {
  const d = parse(key);
  if (lang === 'uz') {
    return `${UZ_WEEKDAYS[(d.getDay() + 6) % 7]}, ${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`;
  }
  const s = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "15-dekabr" */
export function dayMonth(key: string, lang: Lang): string {
  const d = parse(key);
  if (lang === 'uz') return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`;
  return d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'long' });
}

export function shortWeekdays(lang: Lang): string[] {
  return SHORT[lang];
}

/** "Bugun", "Kecha" or the weekday name for older dates within a week; else day-month. */
export function relativeDay(key: string, today: string, lang: Lang): string {
  if (key === today) return lang === 'uz' ? 'Bugun' : lang === 'ru' ? 'Сегодня' : 'Today';
  if (key === addDays(today, -1)) return lang === 'uz' ? 'Kecha' : lang === 'ru' ? 'Вчера' : 'Yesterday';
  if (key > addDays(today, -7)) {
    const d = parse(key);
    if (lang === 'uz') return UZ_WEEKDAYS[(d.getDay() + 6) % 7];
    const s = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  return dayMonth(key, lang);
}

export function minutesToHours(minutes: number): string {
  const h = minutes / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(1);
}

/** "Hozir", "5 daqiqa oldin", "3 soat oldin", "Kecha", then day-month. */
export function timeAgo(iso: string, lang: Lang, now: number = Date.now()): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const min = Math.max(0, Math.floor((now - then) / 60_000));
  if (min < 1) return { uz: 'Hozir', ru: 'Только что', en: 'Just now' }[lang];
  if (min < 60) return { uz: `${min} daqiqa oldin`, ru: `${min} мин назад`, en: `${min} min ago` }[lang];
  const h = Math.floor(min / 60);
  if (h < 24) return { uz: `${h} soat oldin`, ru: `${h} ч назад`, en: `${h} h ago` }[lang];
  if (h < 48) return { uz: 'Kecha', ru: 'Вчера', en: 'Yesterday' }[lang];
  const d = new Date(then);
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  return dayMonth(key, lang);
}

/** The app's own words without emoji: older versions wrote them into saved messages and notifications. */
export const withoutEmoji = (text: string): string =>
  text.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/gu, '').replace(/ {2,}/g, ' ').trim();
