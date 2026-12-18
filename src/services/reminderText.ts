/** The evening reminder's words (it used to come from the server; now the phone shows it itself). */
type Lang = 'uz' | 'ru' | 'en';
const toLang = (lang: unknown): Lang => (lang === 'ru' || lang === 'en' ? lang : 'uz');

export function reminderText(lang: string | undefined, partner: string, onStreak: boolean): { title: string; body: string } {
  const l: Lang = toLang(lang);
  const title = { uz: '🌱 Bugun check-in qilmadingiz', ru: '🌱 Сегодня ещё нет чек-ина', en: '🌱 No check-in yet today' }[l];
  if (partner) {
    return {
      title,
      body: {
        uz: `${partner} bugungi ishini belgiladi. Endi navbat sizga!`,
        ru: `${partner} уже с чек-ином. Теперь ваша очередь!`,
        en: `${partner} has checked in. Your turn!`,
      }[l],
    };
  }
  if (onStreak) {
    return {
      title,
      body: {
        uz: 'Ketma-ket kunlaringiz uzilib qolmasin. Bir daqiqa kifoya.',
        ru: 'Не прерывайте серию. Хватит одной минуты.',
        en: 'Keep your streak going. One minute is enough.',
      }[l],
    };
  }
  return {
    title,
    body: {
      uz: 'Bugun nima qildingiz? Kichik qadam ham hisob.',
      ru: 'Что вы сделали сегодня? Маленький шаг тоже считается.',
      en: 'What did you do today? Small steps count.',
    }[l],
  };
}
