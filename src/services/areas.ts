import { BookOpen, Briefcase, Code2, Dumbbell, Globe, GraduationCap, LucideIcon } from 'lucide-react';
import { GoalArea, Pace, TimeSlot } from '../types';

type L = { uz: string; ru: string; en: string };

export interface AreaInfo {
  id: GoalArea;
  icon: LucideIcon;
  label: L;
  hint: L;
  /** IELTS uses band scores; other areas use a generic level scale. */
  levels: string[];
  skills: string[];
}

const GENERIC_LEVELS = ["Boshlang'ich", "O'rta", 'Yuqori'];

export const AREAS: AreaInfo[] = [
  {
    id: 'ielts',
    icon: GraduationCap,
    label: { uz: 'IELTS', ru: 'IELTS', en: 'IELTS' },
    hint: { uz: 'band ball maqsadi', ru: 'цель по баллу', en: 'band score goal' },
    levels: ['4.0', '4.5', '5.0', '5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5'],
    skills: ['Listening', 'Reading', 'Writing', 'Speaking'],
  },
  {
    id: 'coding',
    icon: Code2,
    label: { uz: 'Dasturlash', ru: 'Программирование', en: 'Coding' },
    hint: { uz: 'loyiha, kurs, ish', ru: 'проект, курс, работа', en: 'project, course, job' },
    levels: GENERIC_LEVELS,
    skills: ['Algoritmlar', 'Loyiha', 'Kurs', 'Intervyu'],
  },
  {
    id: 'sport',
    icon: Dumbbell,
    label: { uz: 'Sport', ru: 'Спорт', en: 'Sport' },
    hint: { uz: "mashg'ulot, vazn", ru: 'тренировки, вес', en: 'training, weight' },
    levels: GENERIC_LEVELS,
    skills: ['Kuch', 'Kardio', 'Cho‘zilish', 'Ovqatlanish'],
  },
  {
    id: 'reading',
    icon: BookOpen,
    label: { uz: "Kitob o'qish", ru: 'Чтение', en: 'Reading' },
    hint: { uz: 'oyiga N ta kitob', ru: 'N книг в месяц', en: 'N books a month' },
    levels: GENERIC_LEVELS,
    skills: ["O'qish", 'Konspekt'],
  },
  {
    id: 'language',
    icon: Globe,
    label: { uz: 'Boshqa til', ru: 'Другой язык', en: 'Other language' },
    hint: { uz: 'rus, nemis, koreys', ru: 'русский, немецкий, корейский', en: 'Russian, German, Korean' },
    levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    skills: ["So'z boyligi", 'Grammatika', 'Gapirish', 'Tinglash'],
  },
  {
    id: 'business',
    icon: Briefcase,
    label: { uz: 'Biznes', ru: 'Бизнес', en: 'Business' },
    hint: { uz: 'savdo, kontent, startap', ru: 'продажи, контент, стартап', en: 'sales, content, startup' },
    levels: GENERIC_LEVELS,
    skills: ['Savdo', 'Kontent', 'Mahsulot', 'Marketing'],
  },
];

export const areaById = (id: GoalArea | undefined): AreaInfo => AREAS.find((a) => a.id === id) || AREAS[0];

export const TIME_SLOTS: { id: TimeSlot; label: L }[] = [
  { id: 'morning', label: { uz: 'Ertalab', ru: 'Утром', en: 'Morning' } },
  { id: 'afternoon', label: { uz: 'Kunduzi', ru: 'Днём', en: 'Afternoon' } },
  { id: 'evening', label: { uz: 'Kechqurun', ru: 'Вечером', en: 'Evening' } },
];

export const PACES: { id: Pace; label: L; minutesPerDay: number }[] = [
  { id: 'light', label: { uz: 'Yengil temp', ru: 'Лёгкий темп', en: 'Light pace' }, minutesPerDay: 30 },
  { id: 'medium', label: { uz: "O'rta temp", ru: 'Средний темп', en: 'Medium pace' }, minutesPerDay: 60 },
  { id: 'intense', label: { uz: 'Jadal temp', ru: 'Интенсивный темп', en: 'Intense pace' }, minutesPerDay: 120 },
];

export const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', "Farg'ona", 'Namangan', 'Andijon', 'Nukus', 'Qarshi'];

export const pick = (l: L, lang: 'uz' | 'ru' | 'en') => l[lang];
