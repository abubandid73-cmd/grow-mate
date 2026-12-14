type Lang = 'uz' | 'ru' | 'en';

/** The Uzbek name is what we save; older posts and profiles may hold the English one or a city (`also`). */
const REGIONS: (Record<Lang, string> & { also?: string[] })[] = [
  { uz: 'Toshkent', ru: 'Ташкент', en: 'Tashkent' },
  { uz: 'Toshkent viloyati', ru: 'Ташкентская область', en: 'Tashkent region' },
  { uz: 'Andijon', ru: 'Андижан', en: 'Andijan' },
  { uz: 'Buxoro', ru: 'Бухара', en: 'Bukhara' },
  { uz: "Farg'ona", ru: 'Фергана', en: 'Fergana', also: ["Farg'ona, Farg'ona"] },
  { uz: 'Jizzax', ru: 'Джизак', en: 'Jizzakh' },
  { uz: 'Namangan', ru: 'Наманган', en: 'Namangan' },
  { uz: 'Navoiy', ru: 'Навои', en: 'Navoi' },
  { uz: 'Qashqadaryo', ru: 'Кашкадарья', en: 'Kashkadarya', also: ['Qarshi', 'Карши', 'Karshi'] },
  { uz: "Qoraqalpog'iston", ru: 'Каракалпакстан', en: 'Karakalpakstan', also: ['Nukus', 'Нукус'] },
  { uz: 'Samarqand', ru: 'Самарканд', en: 'Samarkand' },
  { uz: 'Sirdaryo', ru: 'Сырдарья', en: 'Syrdarya', also: ['Guliston', 'Гулистан', 'Gulistan'] },
  { uz: 'Surxondaryo', ru: 'Сурхандарья', en: 'Surkhandarya', also: ['Termiz', 'Термез', 'Termez'] },
  { uz: 'Xorazm', ru: 'Хорезм', en: 'Khorezm', also: ['Urganch', 'Ургенч', 'Urgench'] },
];

/** What every region picker offers. */
export const REGION_NAMES: string[] = REGIONS.map((r) => r.uz);

const plain = (s: string) => s.trim().toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");
const lookup = (key: string) => REGIONS.find((r) => [r.uz, r.ru, r.en, ...(r.also || [])].some((n) => plain(n) === key));
const find = (name?: string) => {
  const key = plain(name || '');
  // "Andijon viloyati" is Andijon; "Toshkent viloyati" has its own row and is found first.
  return key ? lookup(key) || lookup(key.replace(/ (viloyati|shahri|shahar)$/, '')) : undefined;
};

/** One spelling for a known region ("Fergana" → "Farg'ona"); any other text stays as it is. */
export const canonicalRegion = (name?: string): string => find(name)?.uz || (name || '').trim();

/** The region in the app's language; any other text stays as it is. */
export const regionLabel = (name: string | undefined, lang: Lang): string => find(name)?.[lang] || (name || '').trim();
