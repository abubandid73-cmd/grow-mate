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

export function formatUzs(amount: number): string {
  return amount.toLocaleString('ru-RU').replace(/,/g, ' ');
}

export function minutesToHours(minutes: number): string {
  const h = minutes / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(1);
}
