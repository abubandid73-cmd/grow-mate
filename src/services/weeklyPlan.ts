import { AIGeneratedPlan, AIPlanWeek, GoalArea, GrowthProfile } from '../types';
import { areaById } from './areas';
import { PACES } from './areas';

/**
 * Rule-based week-by-week plan built from the user's goal profile. It is the
 * stand-in until plan generation is backed by a real model.
 */
const THEMES: Record<GoalArea, AIPlanWeek[]> = {
  ielts: [
    { title: 'Diagnostika va reja', hours: 0, items: ["1 ta to'liq mock test (Cambridge)", "Zaif bo'limni aniqlash", "50 ta Academic so'z", 'Sherik bilan maqsadni kelishish (15 daq)'] },
    { title: "Listening va lug'at", hours: 0, items: ['3 ta Listening test (Cambridge 17)', 'Section 4: note completion mashqi', "100 ta Academic so'z", 'Sherik bilan Speaking suhbat (15 daq)'] },
    { title: 'Reading strategiyalari', hours: 0, items: ['3 ta Reading passage (vaqt bilan)', 'True / False / Not Given mashqi', 'Skimming va scanning: 20 daqiqalik drill', 'Sherik bilan javoblarni solishtirish'] },
    { title: 'Writing Task 1', hours: 0, items: ['4 ta Task 1 (grafik) yozish', "Trend lug'ati: 40 ta ibora", 'Namuna javoblar tahlili', 'Sherik bilan esse almashish'] },
    { title: 'Writing Task 2', hours: 0, items: ['3 ta Task 2 esse', 'Argument tuzilmasi mashqi', 'Linking words: 30 ta', 'Sherik bilan esse tekshiruvi'] },
    { title: 'Speaking Part 1–3', hours: 0, items: ['Part 1: 10 ta mavzu', 'Part 2: 5 ta cue card (ovoz yozib)', 'Part 3: muhokama savollari', 'Sherik bilan mock Speaking (20 daq)'] },
  ],
  coding: [
    { title: 'Asoslar va muhit', hours: 0, items: ["Kurs: 3 ta bo'lim", '10 ta oddiy masala', "Loyiha g'oyasini yozish", 'Sherik bilan rejani kelishish'] },
    { title: 'Algoritmlar', hours: 0, items: ['15 ta masala (LeetCode / Codewars)', "Ma'lumotlar tuzilmalari: 1 mavzu", 'Yechimlarni tahlil qilish', 'Sherik bilan code review'] },
    { title: 'Loyiha sprinti', hours: 0, items: ['Loyihada 3 ta funksiya', 'Testlar yozish', 'GitHub’ga push va README', 'Sherikka demo ko‘rsatish'] },
    { title: 'Intervyu tayyorgarligi', hours: 0, items: ['5 ta intervyu savoli', 'Mock intervyu (sherik bilan)', 'Rezyumeni yangilash', '2 ta vakansiyaga topshirish'] },
  ],
  sport: [
    { title: 'Baza va o‘lchovlar', hours: 0, items: ['Boshlang‘ich o‘lchovlar (vazn, foto)', '3 ta kuch mashg‘uloti', '2 ta kardio (30 daq)', 'Sherik bilan maqsadni kelishish'] },
    { title: 'Kuch haftasi', hours: 0, items: ['4 ta kuch mashg‘uloti', 'Cho‘zilish: har kuni 10 daq', 'Ovqat kundaligi', 'Sherikka mashg‘ulot isboti'] },
    { title: 'Chidamlilik', hours: 0, items: ['3 ta kardio (40 daq)', '2 ta kuch mashg‘uloti', 'Kuniga 8 ming qadam', 'Sherik bilan haftalik natija'] },
  ],
  reading: [
    { title: "Kitob tanlash va ritm", hours: 0, items: ['Oylik kitoblar ro‘yxati', 'Har kuni 20 bet', "Bob bo'yicha 3 ta fikr yozish", 'Sherik bilan kitob almashish'] },
    { title: "Chuqur o'qish", hours: 0, items: ['Har kuni 30 bet', 'Konspekt: 1 sahifa', "Iqtiboslar ro'yxati", 'Sherik bilan muhokama (15 daq)'] },
    { title: 'Yakunlash va xulosa', hours: 0, items: ['Kitobni tugatish', "Qisqa taqriz yozish", 'Keyingi kitobni tanlash', 'Sherikka taqrizni yuborish'] },
  ],
  language: [
    { title: "So'z boyligi", hours: 0, items: ["100 ta yangi so'z (kartochka)", '3 ta qisqa matn o‘qish', 'Kunlik 10 daqiqa tinglash', 'Sherik bilan 10 daqiqa suhbat'] },
    { title: 'Grammatika', hours: 0, items: ['2 ta grammatika mavzusi', '30 ta mashq', 'Kundalik: 5 ta gap yozish', 'Sherik bilan xatolarni tekshirish'] },
    { title: 'Gapirish', hours: 0, items: ['5 ta mavzuda ovoz yozish', 'Shadowing: kuniga 10 daq', "Iboralar ro'yxati", 'Sherik bilan 20 daqiqalik suhbat'] },
  ],
  business: [
    { title: 'Mijoz va muammo', hours: 0, items: ['5 ta mijoz bilan suhbat', 'Muammoni bir gapda yozish', 'Raqobatchilar tahlili', 'Sherik bilan g‘oyani muhokama'] },
    { title: 'Kontent va savdo', hours: 0, items: ['5 ta post / video', '10 ta sotuv xabari', 'Natijalarni jadvalga yozish', 'Sherikka haftalik hisobot'] },
    { title: 'Mahsulot', hours: 0, items: ['MVP: 1 ta asosiy funksiya', '3 ta foydalanuvchi testi', 'Narxni sinab ko‘rish', 'Sherik bilan xulosalar'] },
  ],
};

function levelSteps(area: GoalArea, from?: string, to?: string): number {
  const levels = areaById(area).levels;
  const a = levels.indexOf(from || '');
  const b = levels.indexOf(to || '');
  return a >= 0 && b > a ? b - a : 2;
}

export function planDurationWeeks(growth: GrowthProfile): number {
  if (growth.area === 'ielts') {
    const from = parseFloat(growth.levelFrom || '');
    const to = parseFloat(growth.levelTo || '');
    if (!Number.isNaN(from) && !Number.isNaN(to) && to > from) {
      return Math.max(4, Math.ceil((to - from) * 9));
    }
  }
  return Math.max(4, levelSteps(growth.area, growth.levelFrom, growth.levelTo) * 6);
}

export function buildWeeklyPlan(growth: GrowthProfile, startedOn: string): AIGeneratedPlan {
  const minutesPerDay = PACES.find((p) => p.id === growth.pace)?.minutesPerDay || 60;
  const hours = Math.round((minutesPerDay * growth.plannedWeekdays.length) / 60);
  const themes = THEMES[growth.area];
  const total = planDurationWeeks(growth);

  const weeks: AIPlanWeek[] = Array.from({ length: total }, (_, i) => {
    // First week diagnoses, last week is a full mock, the rest cycle through the themes.
    const base = i === 0 ? themes[0] : themes[1 + ((i - 1) % (themes.length - 1))];
    const items = [...base.items];
    if (i > 0 && growth.weakArea) {
      items.splice(items.length - 1, 0, `${growth.weakArea}: qo'shimcha 2 ta mashq`);
    }
    const isLast = i === total - 1 && total > 2;
    return {
      title: isLast ? "Yakuniy sinov va tahlil" : base.title,
      hours,
      items: isLast ? ["To'liq sinov / natijani o'lchash", 'Xatolar tahlili', 'Keyingi maqsadni belgilash', 'Sherik bilan yakuniy suhbat'] : items,
    };
  });

  const area = areaById(growth.area);
  const levels = growth.levelFrom && growth.levelTo ? ` ${growth.levelFrom} → ${growth.levelTo}` : '';

  return {
    id: `plan-${growth.area}-${startedOn}`,
    goalTitle: `${area.label.uz}${levels}`,
    summary: `${total} haftalik reja, haftasiga ${hours} soat`,
    durationWeeks: total,
    dailyMinutes: minutesPerDay,
    paused: false,
    scheduleSlot: growth.timeSlot === 'evening' ? 'Evening' : growth.timeSlot === 'morning' ? 'Morning' : 'Flexible',
    routines: weeks[0].items.slice(0, 3).map((title, i) => ({
      id: `r-${i}`,
      title,
      duration: `${Math.round(minutesPerDay / 3)} min`,
      time: '',
      frequency: 'Daily',
      category: 'study',
      completed: false,
    })),
    area: growth.area,
    levelFrom: growth.levelFrom,
    levelTo: growth.levelTo,
    startedOn,
    weeks,
  };
}

export const PARTNER_TOPICS: Record<GoalArea, string[]> = {
  ielts: ['Remote work', 'Social media and teenagers', 'Public transport in big cities', 'Online education', 'Tourism and local culture', 'Climate change and daily habits'],
  coding: ['Bugungi eng qiyin bug', 'Bitta algoritmni bir-biringizga tushuntiring', 'Loyihadagi keyingi funksiya', 'Code review: 1 ta PR'],
  sport: ['Haftalik eng yaxshi mashg‘ulot', 'Ovqatlanishdagi bitta o‘zgarish', 'Keyingi haftaning challenge’i'],
  reading: ['Kitobdagi eng kuchli fikr', 'Bobni 3 gapda xulosa qiling', 'Muallif bilan rozimisiz?'],
  language: ['O‘zingiz haqingizda 2 daqiqa', 'Sevimli taomingiz retsepti', 'Dam olish kunlari rejasi'],
  business: ['Bu haftaning eng katta xulosasi', 'Bitta mijoz e’tirozi va javob', 'Keyingi tajriba (experiment)'],
};

export function pickPartnerTopic(area: GoalArea, seed: number): string {
  const list = PARTNER_TOPICS[area];
  return list[Math.abs(seed) % list.length];
}
