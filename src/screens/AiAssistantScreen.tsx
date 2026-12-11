import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Pace } from '../types';
import { addDays, checkInMinutes } from '../services/growth';
import { buildWeeklyPlan, pickPartnerTopic } from '../services/weeklyPlan';
import { areaById, pick } from '../services/areas';
import { BackButton, PrimaryButton, Screen } from '../components/ui';
import { dayMonth } from '../services/format';
import { planProfileKey, requestAiWeeks } from '../services/aiPlan';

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

  const planLanguage = language === 'ru' || language === 'en' ? language : 'uz';
  const profileKey = growth ? planProfileKey(growth, planLanguage) : '';

  // Rebuild when the goal profile changes; keep the original start date so progress survives edits.
  // A plan the AI wrote for this same profile is kept as it is.
  useEffect(() => {
    if (!growth) return;
    const startedOn = activeAIPlan.area === growth.area && activeAIPlan.startedOn ? activeAIPlan.startedOn : today;
    const fresh = buildWeeklyPlan(growth, startedOn);
    if (
      activeAIPlan.source === 'ai' &&
      activeAIPlan.profileKey === profileKey &&
      activeAIPlan.startedOn === fresh.startedOn &&
      activeAIPlan.weeks?.length === fresh.weeks?.length
    ) {
      return;
    }
    if (
      activeAIPlan.profileKey !== profileKey ||
      fresh.startedOn !== activeAIPlan.startedOn ||
      fresh.dailyMinutes !== activeAIPlan.dailyMinutes ||
      JSON.stringify(fresh.weeks) !== JSON.stringify(activeAIPlan.weeks)
    ) {
      setActiveAIPlan({ ...fresh, source: 'template', profileKey });
    }
  }, [growth, activeAIPlan, today, profileKey]);

  // Then ask the AI to write the weeks for this profile; the template stays if it cannot.
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'failed' | 'off'>('idle');
  const askedFor = useRef('');
  const askAi = async (key: string) => {
    if (!growth) return;
    askedFor.current = key;
    setAiState('loading');
    const weeks = await requestAiWeeks(growth, planLanguage);
    if (askedFor.current !== key) return;
    if (weeks === 'off' || !weeks) {
      setAiState(weeks === 'off' ? 'off' : 'failed');
      return;
    }
    setActiveAIPlan((prev) =>
      prev.profileKey === key && prev.weeks?.length === weeks.length
        ? { ...prev, weeks, source: 'ai', routines: prev.routines }
        : prev
    );
    setAiState('idle');
  };
  useEffect(() => {
    if (!growth || activeAIPlan.profileKey !== profileKey || activeAIPlan.source === 'ai') return;
    if (askedFor.current === profileKey) return;
    void askAi(profileKey);
  }, [growth, activeAIPlan.profileKey, activeAIPlan.source, profileKey]);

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

  const makeLighter = () => {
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
    const topic = pickPartnerTopic(growth.area, Number(today.replace(/-/g, '')));
    sendThreadMessage(activePartner.id, `${t('Bugungi mavzu', 'Тема дня', 'Today’s topic')}: "${topic}"`);
    showToast(t('Mavzu sherikka yuborildi', 'Тема отправлена партнёру', 'Topic sent to your partner'));
  };

  const addToToday = () => {
    const minutes = Math.max(10, Math.round(plan.dailyMinutes / Math.max(1, week.items.length)));
    addTasksForToday(week.items.map((title) => ({ title, minutes })));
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
        <p className="mt-2 text-[56px] leading-none font-extrabold tracking-tight tabular">
          {growth.levelFrom} <span className="text-[34px] align-middle opacity-80">→</span> {growth.levelTo}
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
          {currentWeek + 1}-{t('hafta', 'неделя', 'week')} · {t(`reja ${progressPct}% bajarildi`, `план выполнен на ${progressPct}%`, `${progressPct}% of plan done`)}
        </p>
      </section>

      <div className="mt-3 flex items-center gap-2 text-[15px] text-muted">
        <Sparkles size={16} className={plan.source === 'ai' ? 'text-blue' : ''} />
        <span className="flex-1">
          {aiState === 'loading'
            ? t('AI rejangizni tuzmoqda…', 'AI составляет ваш план…', 'AI is writing your plan…')
            : plan.source === 'ai'
            ? t('Rejani AI (Google Gemini) tuzdi', 'План составил AI (Google Gemini)', 'Plan written by AI (Google Gemini)')
            : aiState === 'failed'
            ? t("AI hozir javob bermadi: tayyor shablon reja", 'AI сейчас недоступен: готовый шаблон', 'AI did not answer: built-in template plan')
            : t('Tayyor shablon reja', 'Готовый шаблон плана', 'Built-in template plan')}
        </span>
        {aiState !== 'loading' && aiState !== 'off' && (
          <button
            type="button"
            onClick={() => void askAi(profileKey)}
            className="h-10 px-4 rounded-full bg-surface border border-line text-[15px] font-bold flex items-center gap-1.5"
          >
            <RefreshCw size={15} /> {plan.source === 'ai' ? t('Qayta tuzish', 'Заново', 'Redo') : t('AI bilan tuzish', 'Составить с AI', 'Write with AI')}
          </button>
        )}
      </div>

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
            {i + 1}-{t('hafta', 'нед', 'wk')}
          </button>
        ))}
      </div>

      <section className="gm-card mt-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[19px] font-extrabold leading-snug">
            {selected + 1}-{t('hafta', 'неделя', 'week')}: {week.title}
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
              <span className="pt-1 text-[17px] leading-snug">{item}</span>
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
