type Lang = 'uz' | 'ru' | 'en';

/**
 * Levels, skills and the template plan are saved in Uzbek, whatever the language of the app:
 * partners and other phones of the same account read the same data. This is how they are shown.
 */
const TEXTS: Record<string, [ru: string, en: string]> = {
  // Levels and skills (areas.ts)
  "Boshlang'ich": ['Начальный', 'Beginner'],
  "O'rta": ['Средний', 'Intermediate'],
  Yuqori: ['Высокий', 'Advanced'],
  Algoritmlar: ['Алгоритмы', 'Algorithms'],
  Loyiha: ['Проект', 'Project'],
  Kurs: ['Курс', 'Course'],
  Intervyu: ['Собеседование', 'Interview'],
  Kuch: ['Сила', 'Strength'],
  Kardio: ['Кардио', 'Cardio'],
  "Cho'zilish": ['Растяжка', 'Stretching'],
  Ovqatlanish: ['Питание', 'Nutrition'],
  "O'qish": ['Чтение', 'Reading'],
  Konspekt: ['Конспект', 'Notes'],
  "So'z boyligi": ['Словарный запас', 'Vocabulary'],
  Grammatika: ['Грамматика', 'Grammar'],
  Gapirish: ['Говорение', 'Speaking'],
  Tinglash: ['Аудирование', 'Listening'],
  Savdo: ['Продажи', 'Sales'],
  Kontent: ['Контент', 'Content'],
  Mahsulot: ['Продукт', 'Product'],
  Marketing: ['Маркетинг', 'Marketing'],

  // IELTS
  'Diagnostika va reja': ['Диагностика и план', 'Assessment and plan'],
  "1 ta to'liq mock test (Cambridge)": ['1 полный пробный тест (Cambridge)', '1 full mock test (Cambridge)'],
  "Zaif bo'limni aniqlash": ['Определить слабый раздел', 'Find your weakest section'],
  "50 ta Academic so'z": ['50 академических слов', '50 academic words'],
  'Sherik bilan maqsadni kelishish (15 daq)': ['Согласовать цель с партнёром (15 мин)', 'Agree on the goal with your partner (15 min)'],
  "Listening va lug'at": ['Listening и словарь', 'Listening and vocabulary'],
  '3 ta Listening test (Cambridge 17)': ['3 теста Listening (Cambridge 17)', '3 Listening tests (Cambridge 17)'],
  'Section 4: note completion mashqi': ['Section 4: упражнение note completion', 'Section 4: note completion practice'],
  "100 ta Academic so'z": ['100 академических слов', '100 academic words'],
  'Sherik bilan Speaking suhbat (15 daq)': ['Разговор Speaking с партнёром (15 мин)', 'Speaking chat with your partner (15 min)'],
  'Reading strategiyalari': ['Стратегии Reading', 'Reading strategies'],
  '3 ta Reading passage (vaqt bilan)': ['3 текста Reading (на время)', '3 Reading passages (timed)'],
  'True / False / Not Given mashqi': ['Упражнение True / False / Not Given', 'True / False / Not Given practice'],
  'Skimming va scanning: 20 daqiqalik drill': ['Skimming и scanning: тренировка 20 минут', 'Skimming and scanning: 20-minute drill'],
  'Sherik bilan javoblarni solishtirish': ['Сравнить ответы с партнёром', 'Compare answers with your partner'],
  'Writing Task 1': ['Writing Task 1', 'Writing Task 1'],
  '4 ta Task 1 (grafik) yozish': ['Написать 4 Task 1 (графики)', 'Write 4 Task 1 answers (charts)'],
  "Trend lug'ati: 40 ta ibora": ['Лексика трендов: 40 выражений', 'Trend vocabulary: 40 phrases'],
  'Namuna javoblar tahlili': ['Разбор образцов ответов', 'Study model answers'],
  'Sherik bilan esse almashish': ['Обменяться эссе с партнёром', 'Swap essays with your partner'],
  'Writing Task 2': ['Writing Task 2', 'Writing Task 2'],
  '3 ta Task 2 esse': ['3 эссе Task 2', '3 Task 2 essays'],
  'Argument tuzilmasi mashqi': ['Упражнение на структуру аргумента', 'Argument structure practice'],
  'Linking words: 30 ta': ['Linking words: 30 штук', '30 linking words'],
  'Sherik bilan esse tekshiruvi': ['Проверить эссе вместе с партнёром', 'Review essays with your partner'],
  'Speaking Part 1–3': ['Speaking Part 1–3', 'Speaking Parts 1–3'],
  'Part 1: 10 ta mavzu': ['Part 1: 10 тем', 'Part 1: 10 topics'],
  'Part 2: 5 ta cue card (ovoz yozib)': ['Part 2: 5 cue card (с записью голоса)', 'Part 2: 5 cue cards (recorded)'],
  'Part 3: muhokama savollari': ['Part 3: вопросы для обсуждения', 'Part 3: discussion questions'],
  'Sherik bilan mock Speaking (20 daq)': ['Пробный Speaking с партнёром (20 мин)', 'Mock Speaking with your partner (20 min)'],

  // Coding
  'Asoslar va muhit': ['Основы и среда', 'Basics and setup'],
  "Kurs: 3 ta bo'lim": ['Курс: 3 раздела', 'Course: 3 sections'],
  '10 ta oddiy masala': ['10 простых задач', '10 easy problems'],
  "Loyiha g'oyasini yozish": ['Записать идею проекта', 'Write down your project idea'],
  'Sherik bilan rejani kelishish': ['Согласовать план с партнёром', 'Agree on the plan with your partner'],
  '15 ta masala (LeetCode / Codewars)': ['15 задач (LeetCode / Codewars)', '15 problems (LeetCode / Codewars)'],
  "Ma'lumotlar tuzilmalari: 1 mavzu": ['Структуры данных: 1 тема', 'Data structures: 1 topic'],
  'Yechimlarni tahlil qilish': ['Разобрать решения', 'Review your solutions'],
  'Sherik bilan code review': ['Code review с партнёром', 'Code review with your partner'],
  'Loyiha sprinti': ['Спринт по проекту', 'Project sprint'],
  'Loyihada 3 ta funksiya': ['3 функции в проекте', '3 features in your project'],
  'Testlar yozish': ['Написать тесты', 'Write tests'],
  "GitHub'ga push va README": ['Push на GitHub и README', 'Push to GitHub and write a README'],
  "Sherikka demo ko'rsatish": ['Показать демо партнёру', 'Show a demo to your partner'],
  'Intervyu tayyorgarligi': ['Подготовка к собеседованию', 'Interview preparation'],
  '5 ta intervyu savoli': ['5 вопросов с собеседований', '5 interview questions'],
  'Mock intervyu (sherik bilan)': ['Пробное собеседование (с партнёром)', 'Mock interview (with your partner)'],
  'Rezyumeni yangilash': ['Обновить резюме', 'Update your CV'],
  '2 ta vakansiyaga topshirish': ['Откликнуться на 2 вакансии', 'Apply for 2 jobs'],

  // Sport
  "Baza va o'lchovlar": ['База и замеры', 'Baseline and measurements'],
  "Boshlang'ich o'lchovlar (vazn, foto)": ['Начальные замеры (вес, фото)', 'Starting measurements (weight, photo)'],
  "3 ta kuch mashg'uloti": ['3 силовые тренировки', '3 strength workouts'],
  '2 ta kardio (30 daq)': ['2 кардио (30 мин)', '2 cardio sessions (30 min)'],
  'Sherik bilan maqsadni kelishish': ['Согласовать цель с партнёром', 'Agree on the goal with your partner'],
  'Kuch haftasi': ['Силовая неделя', 'Strength week'],
  "4 ta kuch mashg'uloti": ['4 силовые тренировки', '4 strength workouts'],
  "Cho'zilish: har kuni 10 daq": ['Растяжка: каждый день 10 мин', 'Stretching: 10 min every day'],
  'Ovqat kundaligi': ['Дневник питания', 'Food diary'],
  "Sherikka mashg'ulot isboti": ['Отправить партнёру подтверждение тренировки', 'Send your partner proof of a workout'],
  Chidamlilik: ['Выносливость', 'Endurance'],
  '3 ta kardio (40 daq)': ['3 кардио (40 мин)', '3 cardio sessions (40 min)'],
  "2 ta kuch mashg'uloti": ['2 силовые тренировки', '2 strength workouts'],
  'Kuniga 8 ming qadam': ['8 тысяч шагов в день', '8,000 steps a day'],
  'Sherik bilan haftalik natija': ['Итоги недели с партнёром', 'Weekly results with your partner'],

  // Reading
  'Kitob tanlash va ritm': ['Выбор книги и ритм', 'Choosing a book and a rhythm'],
  "Oylik kitoblar ro'yxati": ['Список книг на месяц', 'Book list for the month'],
  'Har kuni 20 bet': ['20 страниц каждый день', '20 pages every day'],
  "Bob bo'yicha 3 ta fikr yozish": ['Записать 3 мысли по главе', 'Write 3 thoughts on a chapter'],
  'Sherik bilan kitob almashish': ['Обменяться книгами с партнёром', 'Swap books with your partner'],
  "Chuqur o'qish": ['Глубокое чтение', 'Deep reading'],
  'Har kuni 30 bet': ['30 страниц каждый день', '30 pages every day'],
  'Konspekt: 1 sahifa': ['Конспект: 1 страница', 'Notes: 1 page'],
  "Iqtiboslar ro'yxati": ['Список цитат', 'List of quotes'],
  'Sherik bilan muhokama (15 daq)': ['Обсуждение с партнёром (15 мин)', 'Discussion with your partner (15 min)'],
  'Yakunlash va xulosa': ['Завершение и выводы', 'Finishing and summing up'],
  'Kitobni tugatish': ['Дочитать книгу', 'Finish the book'],
  'Qisqa taqriz yozish': ['Написать короткий отзыв', 'Write a short review'],
  'Keyingi kitobni tanlash': ['Выбрать следующую книгу', 'Pick the next book'],
  'Sherikka taqrizni yuborish': ['Отправить отзыв партнёру', 'Send the review to your partner'],

  // Languages
  "100 ta yangi so'z (kartochka)": ['100 новых слов (карточки)', '100 new words (flashcards)'],
  "3 ta qisqa matn o'qish": ['Прочитать 3 коротких текста', 'Read 3 short texts'],
  'Kunlik 10 daqiqa tinglash': ['Слушать 10 минут в день', 'Listen for 10 minutes a day'],
  'Sherik bilan 10 daqiqa suhbat': ['Разговор с партнёром 10 минут', '10-minute talk with your partner'],
  '2 ta grammatika mavzusi': ['2 темы по грамматике', '2 grammar topics'],
  '30 ta mashq': ['30 упражнений', '30 exercises'],
  'Kundalik: 5 ta gap yozish': ['Дневник: написать 5 предложений', 'Diary: write 5 sentences'],
  'Sherik bilan xatolarni tekshirish': ['Проверить ошибки с партнёром', 'Check mistakes with your partner'],
  '5 ta mavzuda ovoz yozish': ['Записать голос на 5 тем', 'Record yourself on 5 topics'],
  'Shadowing: kuniga 10 daq': ['Shadowing: 10 мин в день', 'Shadowing: 10 min a day'],
  "Iboralar ro'yxati": ['Список выражений', 'List of phrases'],
  'Sherik bilan 20 daqiqalik suhbat': ['Разговор с партнёром 20 минут', '20-minute talk with your partner'],

  // Business
  'Mijoz va muammo': ['Клиент и проблема', 'Customer and problem'],
  '5 ta mijoz bilan suhbat': ['Поговорить с 5 клиентами', 'Talk to 5 customers'],
  'Muammoni bir gapda yozish': ['Описать проблему одним предложением', 'Write the problem in one sentence'],
  'Raqobatchilar tahlili': ['Анализ конкурентов', 'Competitor analysis'],
  "Sherik bilan g'oyani muhokama": ['Обсудить идею с партнёром', 'Discuss the idea with your partner'],
  'Kontent va savdo': ['Контент и продажи', 'Content and sales'],
  '5 ta post / video': ['5 постов / видео', '5 posts / videos'],
  '10 ta sotuv xabari': ['10 продающих сообщений', '10 sales messages'],
  'Natijalarni jadvalga yozish': ['Записать результаты в таблицу', 'Put the results in a table'],
  'Sherikka haftalik hisobot': ['Недельный отчёт партнёру', 'Weekly report to your partner'],
  'MVP: 1 ta asosiy funksiya': ['MVP: 1 главная функция', 'MVP: 1 main feature'],
  '3 ta foydalanuvchi testi': ['3 теста с пользователями', '3 user tests'],
  "Narxni sinab ko'rish": ['Проверить цену', 'Test the price'],
  'Sherik bilan xulosalar': ['Выводы вместе с партнёром', 'Conclusions with your partner'],

  // Last week of every plan
  'Yakuniy sinov va tahlil': ['Итоговая проверка и разбор', 'Final test and review'],
  "To'liq sinov / natijani o'lchash": ['Полный тест / замер результата', 'Full test / measure the result'],
  'Xatolar tahlili': ['Разбор ошибок', 'Review your mistakes'],
  'Keyingi maqsadni belgilash': ['Поставить следующую цель', 'Set the next goal'],
  'Sherik bilan yakuniy suhbat': ['Итоговый разговор с партнёром', 'Final talk with your partner'],

  // Topics for a partner
  'Bugungi eng qiyin bug': ['Самый сложный баг за сегодня', 'The hardest bug of the day'],
  'Bitta algoritmni bir-biringizga tushuntiring': ['Объясните друг другу один алгоритм', 'Explain one algorithm to each other'],
  'Loyihadagi keyingi funksiya': ['Следующая функция в проекте', 'The next feature in your project'],
  'Code review: 1 ta PR': ['Code review: 1 PR', 'Code review: 1 PR'],
  "Haftalik eng yaxshi mashg'ulot": ['Лучшая тренировка недели', 'The best workout of the week'],
  "Ovqatlanishdagi bitta o'zgarish": ['Одно изменение в питании', 'One change in your diet'],
  "Keyingi haftaning challenge'i": ['Челлендж следующей недели', "Next week's challenge"],
  'Kitobdagi eng kuchli fikr': ['Самая сильная мысль в книге', 'The strongest idea in the book'],
  'Bobni 3 gapda xulosa qiling': ['Перескажите главу в 3 предложениях', 'Sum up the chapter in 3 sentences'],
  'Muallif bilan rozimisiz?': ['Согласны ли вы с автором?', 'Do you agree with the author?'],
  "O'zingiz haqingizda 2 daqiqa": ['2 минуты о себе', '2 minutes about yourself'],
  'Sevimli taomingiz retsepti': ['Рецепт любимого блюда', 'The recipe of your favourite dish'],
  'Dam olish kunlari rejasi': ['Планы на выходные', 'Plans for the weekend'],
  'Bu haftaning eng katta xulosasi': ['Главный вывод недели', 'The biggest lesson of the week'],
  "Bitta mijoz e'tirozi va javob": ['Одно возражение клиента и ответ', 'One customer objection and your answer'],
  'Keyingi tajriba (experiment)': ['Следующий эксперимент', 'The next experiment'],
};

const plain = (s: string) => s.trim().replace(/[‘’ʻʼ`´]/g, "'");
const WEAK_SPOT = /^(.+): qo'shimcha 2 ta mashq$/;

/** A saved level, skill or plan line in the app's language; anything else (a person's or the AI's words) stays as it is. */
export function planText(text: string | undefined, lang: Lang): string {
  if (!text || lang === 'uz') return text || '';
  const key = plain(text);
  const weak = WEAK_SPOT.exec(key)?.[1];
  if (weak) return `${planText(weak, lang)}: ${lang === 'ru' ? '2 дополнительных упражнения' : '2 extra exercises'}`;
  const found = Object.prototype.hasOwnProperty.call(TEXTS, key) ? TEXTS[key] : undefined;
  return found ? found[lang === 'ru' ? 0 : 1] : text;
}
