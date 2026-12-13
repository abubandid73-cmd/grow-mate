type Lang = 'uz' | 'ru' | 'en';

/** The Uzbek name is what we save; older posts and profiles may hold the English one. */
const REGIONS: Record<Lang, string>[] = [
  { uz: 'Toshkent', ru: 'Ташкент', en: 'Tashkent' },
  { uz: "Farg'ona", ru: 'Фергана', en: 'Fergana' },
  { uz: 'Samarqand', ru: 'Самарканд', en: 'Samarkand' },
  { uz: 'Buxoro', ru: 'Бухара', en: 'Bukhara' },
  { uz: 'Namangan', ru: 'Наманган', en: 'Namangan' },
  { uz: 'Andijon', ru: 'Андижан', en: 'Andijan' },
  { uz: 'Nukus', ru: 'Нукус', en: 'Nukus' },
  { uz: 'Qarshi', ru: 'Карши', en: 'Karshi' },
];

const plain = (s: string) => s.trim().toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");
const find = (name?: string) => {
  const key = plain(name || '');
  return key ? REGIONS.find((r) => Object.values(r).some((n) => plain(n) === key)) : undefined;
};

/** One spelling for a known region ("Fergana" → "Farg'ona"); any other text stays as it is. */
export const canonicalRegion = (name?: string): string => find(name)?.uz || (name || '').trim();

/** The region in the app's language; any other text stays as it is. */
export const regionLabel = (name: string | undefined, lang: Lang): string => find(name)?.[lang] || (name || '').trim();
