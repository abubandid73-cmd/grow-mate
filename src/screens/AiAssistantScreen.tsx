import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, MessageCircle, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Pace } from '../types';
import { addDays, checkInMinutes } from '../services/growth';
import { buildWeeklyPlan, pickPartnerTopic } from '../services/weeklyPlan';
import { areaById, pick } from '../services/areas';
import { BackButton, PrimaryButton, Screen } from '../components/ui';
import { dayMonth } from '../services/format';
import { planText } from '../services/planTexts';
import { askCoachLater, planProfileKey } from '../services/aiPlan';

const LIGHTER: Record<Pace, Pace | null> = { intense: 'medium', medium: 'light', light: null };

function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

export const AiAssistantScreen: React.FC = () => {
  const {
    t,
    language,
    user,
    today,
    activeAIPlan,
    setActiveAIPlan,
    myCheckIns,
    saveGrowthProfile,
    isPartnerConnected,
    activePartner,
    sendThreadMessage,
    addTasksForToday,
    navigateBack,
    setCurrentScreen,
    showToast,
  } = useApp();
  const growth = user.growth;

  const profileKey = growth ? planProfileKey(growth) : '';

  // Rebuild the template when the goal profile changes; keep the original start date so progress
  // survives edits. A plan accepted from the AI coach is kept until the goal profile changes.
  useEffect(() => {
    if (!growth) return;
    if (activeAIPlan.source === 'ai' && activeAIPlan.profileKey === profileKey && activeAIPlan.weeks?.length) return;
    const startedOn = activeAIPlan.area === growth.area && activeAIPlan.startedOn ? activeAIPlan.startedOn : today;
    const fresh = buildWeeklyPlan(growth, startedOn);
    if (
      activeAIPlan.profileKey !== profileKey ||
      fresh.startedOn !== activeAIPlan.startedOn ||
      fresh.dailyMinutes !== activeAIPlan.dailyMinutes ||
      JSON.stringify(fresh.weeks) !== JSON.stringify(activeAIPlan.weeks)
    ) {
      setActiveAIPlan({ ...fresh, source: 'template', profileKey });
    }
  }, [growth, activeAIPlan, today, profileKey]);

  const plan = activeAIPlan;
  const weeks = plan.weeks || [];
  const startedOn = plan.startedOn || today;
  const currentWeek = Math.min(Math.max(0, Math.floor(daysBetween(startedOn, today) / 7)), Math.max(0, weeks.length - 1));
  const [selected, setSelected] = useState(currentWeek);
  useEffect(() => setSelected(currentWeek), [currentWeek]);

  const progressPct = useMemo(() => {
    const planned = plan.durationWeeks * 7 * plan.dailyMinutes;
    const done = myCheckIns.filter((c) => c.date >= startedOn).reduce((s, c) => s + checkInMinutes(c), 0);
    return planned > 0 ? Math.min(100, Math.round((done / planned) * 100)) : 0;
  }, [myCheckIns, startedOn, plan.durationWeeks, plan.dailyMinutes]);

  if (!growth || weeks.length === 0) {
    return (
      <Screen tone="blue" withNav={false}>
        <BackButton onClick={navigateBack} />
        <p className="mt-10 text-[17px] text-muted">{t('Avval maqsadingizni tanlang.', 'Сначала выберите цель.', 'Pick your goal first.')}</p>
      </Screen>
    );
  }

  const week = weeks[selected];
  const area = areaById(growth.area);
  const lighter = LIGHTER[growth.pace];

  const weekName = (i: number) => t(`${i + 1}-hafta`, `${i + 1}-я неделя`, `Week ${i + 1}`);
  // "Intermediate" is wider than the card at the size made for "5.5".
  const longLevels = [growth.levelFrom, growth.levelTo].some((l) => planText(l, language).length > 11);

  const makeLighter = () => {
    // A plan from the coach is changed by the coach; changing the pace here would replace it with the template.
    if (plan.source === 'ai') {
      askCoachLater(t('Rejani yengillashtiring: kuniga kamroq vaqt ketsin.', 'Сделайте план легче: меньше времени в день.', 'Please make the plan lighter: less time a day.'));
      setCurrentScreen('aicoach');
      return;
    }
    if (!lighter) {
      showToast(t('Reja allaqachon eng yengil tempda', 'План уже в самом лёгком темпе', 'Already at the lightest pace'));
      return;
    }
    const factor = lighter === 'light' ? 30 : 60;
    saveGrowthProfile({ ...growth, pace: lighter, weeklyTargetMinutes: factor * growth.plannedWeekdays.length }, '');
    showToast(t('Reja yengillashtirildi', 'План облегчён', 'Plan made lighter'));
  };

  const sendTopic = () => {
    if (!isPartnerConnected) {
      setCurrentScreen('matches');
      return;
    }
    const topic = planText(pickPartnerTopic(growth.area, Number(today.replace(/-/g, ''))), language);
    sendThreadMessage(activePartner.id, `${t('Bugungi mavzu', 'Тема дня', 'Today’s topic')}: "${topic}"`);
    showToast(t('Mavzu sherikka yuborildi', 'Тема отправлена партнёру', 'Topic sent to your partner'));
  };

  const addToToday = () => {
    const minutes = Math.max(10, Math.round(plan.dailyMinutes / Math.max(1, week.items.length)));
    addTasksForToday(week.items.map((item) => ({ title: planText(item, language), minutes })));
    setCurrentScreen('home');
  };

  const weekStartLabel = addDays(startedOn, selected * 7);

  return (
    <Screen tone="blue" withNav={false} className="min-h-[100dvh] flex flex-col">
      <div className="flex items-center gap-4">
        <BackButton onClick={navigateBack} />
        <h1 className="flex-1 text-[28px] font-extrabold tracking-tight">{t('AI yordamchi', 'AI помощник', 'AI assistant')}</h1>
      </div>

      <section
        className="mt-6 p-5 rounded-[28px] border border-line"
        style={{ background: 'var(--blue-grad)', color: 'var(--blue-grad-ink)' }}
      >
        <p className="text-[15px] opacity-75">
          {t('Katta maqsad', 'Большая цель', 'Big goal')} · {pick(area.label, language)} · {plan.durationWeeks} {t('hafta', 'нед', 'weeks')}
        </p>
        <p className={`mt-2 leading-none font-extrabold tracking-tight tabular ${longLevels ? 'text-[44px]' : 'text-[56px]'}`}>
          {planText(growth.levelFrom, language)} <span className="text-[34px] align-middle opacity-80">→</span> {planText(growth.levelTo, language)}
        </p>
        <div className="mt-5 flex gap-1.5" aria-hidden>
          {weeks.map((_, i) => (
            <span
              key={i}
              className="h-2 flex-1 rounded-full"
              style={{ background: i <= currentWeek ? 'var(--blue)' : 'currentColor', opacity: i <= currentWeek ? 1 : 0.18 }}
            />
          ))}
        </div>
        <p className="mt-3 text-[15px] opacity-75">
          {weekName(currentWeek)} · {t(`reja ${progressPct}% bajarildi`, `план выполнен на ${progressPct}%`, `${progressPct}% of plan done`)}
        </p>
      </section>

      {plan.source === 'ai' ? (
        <p className="mt-3 flex items-center gap-2 text-[15px] text-muted">
          <Sparkles size={16} className="text-blue" />
          {t('Bu rejani AI murabbiy bilan suhbatda tuzdingiz', 'Этот план составлен в чате с AI-коучем', 'You made this plan in a chat with the AI coach')}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setCurrentScreen('aicoach')}
          className="mt-4 w-full gm-card p-4 flex items-center gap-3 text-left"
        >
          <span className="w-12 h-12 rounded-full bg-blue-soft text-blue flex items-center justify-center shrink-0">
            <MessageCircle size={22} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[16px] font-extrabold">{t('Bu tayyor shablon reja', 'Это готовый шаблон', 'This is a template plan')}</span>
            <span className="block text-[14px] text-muted leading-snug">
              {t(
                "AI murabbiyga maqsadingizni tushuntiring, u sizga mos reja tuzadi",
                'Расскажите AI-коучу о цели, и он составит план под вас',
                'Tell the AI coach about your goal and it will write a plan for you'
              )}
            </span>
          </span>
          <ArrowRight size={20} className="text-muted shrink-0" />
        </button>
      )}

      <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar p-1.5 rounded-full bg-surface border border-line">
        {weeks.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSelected(i)}
            className={`shrink-0 h-12 px-5 rounded-full text-[16px] font-bold transition-colors ${
              i === selected ? 'bg-invert text-invert-ink' : 'text-muted'
            }`}
          >
            {t(`${i + 1}-hafta`, `${i + 1} нед`, `Wk ${i + 1}`)}
          </button>
        ))}
      </div>

      <section className="gm-card mt-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[19px] font-extrabold leading-snug">
            {weekName(selected)}: {planText(week.title, language)}
          </h2>
          <span className="flex items-center gap-1.5 text-[15px] text-muted shrink-0">
            <Clock size={16} /> {week.hours} {t('soat', 'ч', 'h')}
          </span>
        </div>
        <p className="mt-1 text-[14px] text-dim">{dayMonth(weekStartLabel, language)} – {dayMonth(addDays(weekStartLabel, 6), language)}</p>
        <ol className="mt-4 space-y-3.5">
          {week.items.map((item, i) => (
            <li key={item} className="flex items-start gap-3.5">
              <span className="w-8 h-8 shrink-0 rounded-full bg-blue-soft text-blue text-[15px] font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="pt-1 text-[17px] leading-snug">{planText(item, language)}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-7 mb-3 text-[15px] font-semibold text-muted">{t("Yordamchidan so'rash", 'Попросить помощника', 'Ask the assistant')}</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={makeLighter} className="h-12 px-5 rounded-full bg-surface border border-line text-[16px] font-bold">
          {t('Rejani yengillashtir', 'Облегчить план', 'Make it lighter')}
        </button>
        <button type="button" onClick={sendTopic} className="h-12 px-5 rounded-full bg-surface border border-line text-[16px] font-bold">
          {t('Sherik bilan mavzu ber', 'Тема для партнёра', 'Topic for my partner')}
        </button>
      </div>

      <div className="mt-auto pt-10">
        <PrimaryButton onClick={addToToday}>
          {t("Bugungi vazifalarga qo'shish", 'Добавить в задачи на сегодня', 'Add to today’s tasks')} <ArrowRight size={22} />
        </PrimaryButton>
      </div>
    </Screen>
  );
};
