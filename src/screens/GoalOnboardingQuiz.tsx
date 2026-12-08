import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock,
  MapPin,
  Target,
  Rocket,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { goalCategories, uzbekRegions } from '../services/initialData';
import { GoalFormat } from '../types';

const SUGGESTIONS_BY_CAT: Record<string, { uz: string; ru: string; en: string }[]> = {
  education: [
    { uz: '90 kunda IELTS 7.5 olish', ru: 'Сдать IELTS на 7.5 за 90 дней', en: 'Reach IELTS 7.5 in 90 days' },
    { uz: 'Har kuni 1 soat dasturlash', ru: '1 час кодинга каждый день', en: 'Code 1 hour daily' },
    { uz: 'SAT Matematika tayyorgarlik', ru: 'Подготовка к SAT Math', en: 'SAT Math prep' },
  ],
  reading: [
    { uz: 'Oyiga 2 ta kitob o‘qish', ru: 'Читать 2 книги в месяц', en: 'Read 2 books a month' },
    { uz: 'Har kuni 20 bet mutolaa', ru: '20 страниц чтения ежедневно', en: 'Read 20 pages daily' },
  ],
  business: [
    { uz: 'MVP startapni ishga tushirish', ru: 'Запустить MVP стартапа', en: 'Launch startup MVP' },
    { uz: 'Marketing va sotuv ko‘nikmalari', ru: 'Навыки маркетинга и продаж', en: 'Marketing & sales sprint' },
  ],
  sport: [
    { uz: 'Haftada 4 kun yugurish va mashq', ru: 'Бег и тренировки 4 раза в неделю', en: 'Run & workout 4x/week' },
    { uz: '30 kunlik sport intizomi', ru: '30 дней спортивной дисциплины', en: '30-day fitness discipline' },
  ],
  growth: [
    { uz: 'Har kuni 6:00 da uyg‘onish', ru: 'Подъем в 6:00 каждый день', en: 'Wake up at 6:00 AM daily' },
    { uz: 'Ingliz tilida erkin gapirish', ru: 'Свободный разговорный английский', en: 'Speak English fluently' },
  ],
};

export const GoalOnboardingQuiz: React.FC = () => {
  const {
    user,
    completeGoalSetup,
    skipGoalSetup,
    customCategories,
    addCustomCategory,
    customLocations,
    addCustomLocation,
    language,
    setLanguage,
    t,
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Categories
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showCustomCat, setShowCustomCat] = useState(false);
  const [customCatInput, setCustomCatInput] = useState('');

  // Step 2: Specific Goal & Duration
  const [goalTitle, setGoalTitle] = useState('');
  const [durationDays, setDurationDays] = useState<number>(30);

  // Step 3: Daily Commitment, Time Window & Format
  const [dailyMinutes, setDailyMinutes] = useState('30 daqiqa');
  const [timeWindow, setTimeWindow] = useState<'morning' | 'day' | 'evening'>('morning');
  const [format, setFormat] = useState<GoalFormat>('online');

  // Step 4: Profile Identity, Region & Feed Toggle
  const [fullName, setFullName] = useState(user.name || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [region, setRegion] = useState(user.location || 'Tashkent');
  const [showCustomRegion, setShowCustomRegion] = useState(false);
  const [customRegionInput, setCustomRegionInput] = useState('');
  const [publishToFeed, setPublishToFeed] = useState(true);

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleAddCustomCategory = () => {
    const clean = customCatInput.trim();
    if (!clean) return;
    addCustomCategory(clean);
    if (!selectedCategories.includes(clean)) {
      setSelectedCategories((prev) => [...prev, clean]);
    }
    setCustomCatInput('');
    setShowCustomCat(false);
  };

  const handleAddCustomRegion = () => {
    const clean = customRegionInput.trim();
    if (!clean) return;
    addCustomLocation(clean);
    setRegion(clean);
    setCustomRegionInput('');
    setShowCustomRegion(false);
  };

  const primaryCat = selectedCategories[0] || 'growth';
  const activeSuggestions = SUGGESTIONS_BY_CAT[primaryCat] || SUGGESTIONS_BY_CAT.growth;

  const allRegions = Array.from(new Set([...uzbekRegions, ...customLocations, region]));

  const handleFinish = () => {
    const categoriesToSave =
      selectedCategories.length > 0 ? selectedCategories : ['growth'];
    const timeLabel =
      timeWindow === 'morning'
        ? t('Ertalab (06:00–10:00)', 'Утро (06:00–10:00)', 'Morning (06:00–10:00)')
        : timeWindow === 'day'
        ? t('Kunduzi (10:00–18:00)', 'Днем (10:00–18:00)', 'Daytime (10:00–18:00)')
        : t('Kechqurun (18:00–23:00)', 'Вечером (18:00–23:00)', 'Evening (18:00–23:00)');

    completeGoalSetup({
      categories: categoriesToSave,
      goalTitle: goalTitle.trim(),
      durationDays,
      dailyMinutes,
      timeWindowLabel: timeLabel,
      format,
      region,
      publishToFeed: Boolean(goalTitle.trim() && publishToFeed),
      fullName: fullName.trim(),
      bio: bio.trim(),
      avatar: avatar.trim(),
    });
  };

  const cycleLanguage = () => {
    if (language === 'uz') setLanguage('ru');
    else if (language === 'ru') setLanguage('en');
    else setLanguage('uz');
  };

  return (
    <div className="min-h-[calc(100vh-30px)] flex flex-col justify-between max-w-md mx-auto pt-4 pb-6">
      {/* Top Progress + Language + Skip */}
      <div className="px-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                className="w-9 h-9 rounded-full ios-glass-button flex items-center justify-center"
                aria-label="Back"
              >
                <ChevronLeft size={18} />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-2xl bg-[#111315] text-white flex items-center justify-center shadow-xs">
                <Sparkles size={16} />
              </div>
            )}
            <span className="text-xs font-extrabold text-[#111315]">
              {t(`${step} / 4-qadam`, `Шаг ${step} из 4`, `Step ${step} of 4`)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleLanguage}
              className="h-8 px-2.5 rounded-full ios-glass-button text-[11px] font-extrabold text-[#111315]"
            >
              {language === 'uz' ? '🇺🇿 UZ' : language === 'ru' ? '🇷🇺 RU' : '🇬🇧 EN'}
            </button>
            <button
              type="button"
              onClick={skipGoalSetup}
              className="text-xs font-bold text-[#6B7280] hover:text-[#111315] px-2 py-1"
            >
              {t("O'tkazib yuborish", 'Пропустить', 'Skip')}
            </button>
          </div>
        </div>

        {/* Smooth Step Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-black/[0.08] overflow-hidden">
          <motion.div
            className="h-full bg-[#111315] rounded-full"
            initial={false}
            animate={{ width: `${(step / 4) * 100}%` }}
            transition={{ duration: 0.28 }}
          />
        </div>
      </div>

      {/* Main Card Content */}
      <div className="zenvest-bottom-sheet mt-5 mx-3 px-6 pt-6 pb-7 flex-1 flex flex-col justify-between space-y-6">
        <AnimatePresence mode="wait">
          {/* STEP 1: FOCUS CATEGORIES */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-[22px] font-extrabold text-[#111315] tracking-tight leading-snug">
                  {t(
                    'Qaysi yo‘nalishlarda rivojlanmoqchisiz?',
                    'В каких сферах хотите развиваться?',
                    'What areas do you want to grow in?'
                  )}
                </h2>
                <p className="text-xs font-medium text-[#6B7280]">
                  {t(
                    'Bir nechta yo‘nalishni tanlang — sizga mos hamrohlarni shunga qarab topamiz.',
                    'Выберите одно или несколько направлений для точного подбора партнеров.',
                    'Pick one or more areas so we can match you with the right peers.'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {goalCategories.map((cat) => {
                  const active = selectedCategories.includes(cat.id);
                  const label = language === 'ru' ? cat.label.ru || cat.label.en : language === 'en' ? cat.label.en : cat.label.uz;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all border ${
                        active
                          ? 'bg-[#111315] text-white border-[#111315] shadow-sm'
                          : 'bg-[#F2F4F7] text-[#111315] border-transparent hover:border-black/10'
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{label}</span>
                      {active && <Check size={13} className="text-[#10B981]" />}
                    </button>
                  );
                })}

                {customCategories.map((c) => {
                  const active = selectedCategories.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCategory(c)}
                      className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all border ${
                        active
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : 'bg-[#F2F4F7] text-[#111315] border-transparent'
                      }`}
                    >
                      <span>✨ {c}</span>
                      {active && <Check size={13} className="text-[#10B981]" />}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowCustomCat((v) => !v)}
                  className="px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1 bg-white border border-dashed border-black/20 text-[#111315]"
                >
                  <Plus size={13} />
                  <span>{t('Boshqa', 'Другое', 'Other')}</span>
                </button>
              </div>

              {showCustomCat && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customCatInput}
                    onChange={(e) => setCustomCatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddCustomCategory();
                    }}
                    placeholder={t('Yo‘nalish nomini yozing...', 'Введите сферу...', 'Type your focus area...')}
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#F2F4F7] text-xs font-semibold text-[#111315] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCategory}
                    className="h-10 px-4 rounded-xl bg-[#111315] text-white text-xs font-bold"
                  >
                    {t("Qo'shish", 'Добавить', 'Add')}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 2: SPECIFIC GOAL & DURATION */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-[22px] font-extrabold text-[#111315] tracking-tight leading-snug">
                  {t(
                    'Hozirgi eng asosiy maqsadingiz nima?',
                    'Какая ваша главная цель сейчас?',
                    'What is your #1 goal right now?'
                  )}
                </h2>
                <p className="text-xs font-medium text-[#6B7280]">
                  {t(
                    'Aniq maqsad yozing yoki tayyor namunalardan birini tanlang.',
                    'Опишите цель или выберите готовый пример ниже.',
                    'Write a clear goal or tap a suggestion below.'
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <Target size={16} className="absolute left-3.5 top-3.5 text-[#6B7280]" />
                  <input
                    type="text"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder={t(
                      'Masalan: 90 kunda IELTS 7.5 olish...',
                      'Например: IELTS 7.5 за 90 дней...',
                      'e.g., Reach IELTS 7.5 in 90 days...'
                    )}
                    className="w-full h-11 pl-10 pr-4 rounded-2xl bg-[#F2F4F7] text-xs font-bold text-[#111315] placeholder:text-[#6B7280]/70 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeSuggestions.map((s) => {
                    const text = language === 'ru' ? s.ru : language === 'en' ? s.en : s.uz;
                    return (
                      <button
                        key={text}
                        type="button"
                        onClick={() => setGoalTitle(text)}
                        className="px-3 py-1.5 rounded-full bg-[#F2F4F7] hover:bg-[#E5E9F0] text-[11px] font-semibold text-[#111315] transition-colors"
                      >
                        + {text}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-[#111315]">
                  {t('Qancha muddatga mo‘ljallangan?', 'На какой срок?', 'Target timeframe')}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[7, 30, 60, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationDays(d)}
                      className={`py-2.5 rounded-2xl text-xs font-extrabold transition-all ${
                        durationDays === d
                          ? 'bg-[#111315] text-white shadow-xs'
                          : 'bg-[#F2F4F7] text-[#111315]'
                      }`}
                    >
                      {d} {t('kun', 'дн.', 'd')}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: DAILY TIME & FORMAT */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-[22px] font-extrabold text-[#111315] tracking-tight leading-snug">
                  {t(
                    'Kunlik tartibingiz qanday?',
                    'Какой ваш ежедневный график?',
                    'What is your daily rhythm?'
                  )}
                </h2>
                <p className="text-xs font-medium text-[#6B7280]">
                  {t(
                    'Shunga qarab siz bilan bir vaqtda shug‘ullanadigan sheriklar topiladi.',
                    'Подберем партнеров с похожим свободным временем.',
                    'Helps match you with peers who share your schedule.'
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111315] flex items-center gap-1.5">
                  <Clock size={13} />
                  <span>{t('Kuniga ajratadigan vaqtingiz', 'Время в день', 'Daily commitment')}</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    t('15–20 daqiqa', '15–20 минут', '15–20 min'),
                    t('30 daqiqa', '30 минут', '30 min'),
                    t('60 daqiqa', '60 минут', '60 min'),
                    t('90+ daqiqa', '90+ минут', '90+ min'),
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDailyMinutes(opt)}
                      className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all ${
                        dailyMinutes === opt
                          ? 'bg-[#111315] text-white shadow-xs'
                          : 'bg-[#F2F4F7] text-[#111315]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111315]">
                  {t('Qaysi payt qulay?', 'Удобное время суток', 'Preferred check-in window')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'morning', label: t('🌅 Ertalab', '🌅 Утро', '🌅 Morning') },
                      { id: 'day', label: t('☀️ Kunduzi', '☀️ День', '☀️ Day') },
                      { id: 'evening', label: t('🌙 Kechqurun', '🌙 Вечер', '🌙 Evening') },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setTimeWindow(w.id)}
                      className={`py-2.5 rounded-2xl text-[11px] font-bold transition-all ${
                        timeWindow === w.id
                          ? 'bg-[#111315] text-white shadow-xs'
                          : 'bg-[#F2F4F7] text-[#111315]'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111315]">
                  {t('Hamkorlik formati', 'Формат', 'Format')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'online', label: t('💻 Onlayn', '💻 Онлайн', '💻 Online') },
                      { id: 'offline', label: t('📍 Oflayn', '📍 Офлайн', '📍 Offline') },
                      { id: 'hybrid', label: t('🔀 Aralash', '🔀 Гибрид', '🔀 Hybrid') },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFormat(f.id)}
                      className={`py-2.5 rounded-2xl text-[11px] font-bold transition-all ${
                        format === f.id
                          ? 'bg-[#111315] text-white shadow-xs'
                          : 'bg-[#F2F4F7] text-[#111315]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: REGION & PUBLISH CHOICE */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight leading-snug">
                  {t(
                    'Profilingiz va hududingiz',
                    'Ваш профиль и регион',
                    'Your Profile & Location'
                  )}
                </h2>
                <p className="text-xs font-medium text-[var(--gm-text-secondary)]">
                  {t(
                    'Ismingiz, bio va hududingizni tasdiqlang.',
                    'Подтвердите имя, био и ваш город.',
                    'Confirm your name, bio, and city for matching.'
                  )}
                </p>
              </div>

              {/* Profile Identity Card (Avatar, Full Name, Bio) */}
              <div className="p-3.5 rounded-2xl gm-bento-card space-y-3">
                <div className="flex items-center gap-3">
                  <label className="relative cursor-pointer shrink-0">
                    <img
                      src={
                        avatar ||
                        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400'
                      }
                      alt={fullName || 'Avatar'}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-[#C6FF00]"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') setAvatar(reader.result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t('Ism va familiya', 'Имя и фамилия', 'Full name')}
                    className="gm-input flex-1 h-10 text-xs font-bold"
                  />
                </div>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t(
                    'Qisqacha bio (masalan: IELTS 8.5 sari harakat)',
                    'Короткое био (напр.: Готовлюсь к IELTS 8.5)',
                    'Short bio (e.g., Preparing for IELTS 8.5)'
                  )}
                  className="gm-input w-full h-10 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {allRegions.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegion(reg)}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      region === reg
                        ? 'bg-[#111315] text-white shadow-xs'
                        : 'bg-[#F2F4F7] text-[#111315]'
                    }`}
                  >
                    <MapPin size={12} />
                    <span>{reg}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowCustomRegion((v) => !v)}
                  className="px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1 bg-white border border-dashed border-black/20 text-[#111315]"
                >
                  <Plus size={12} />
                  <span>{t('Boshqa', 'Другой', 'Other')}</span>
                </button>
              </div>

              {showCustomRegion && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customRegionInput}
                    onChange={(e) => setCustomRegionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddCustomRegion();
                    }}
                    placeholder={t('Shahar yoki tuman...', 'Город или район...', 'City or district...')}
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#F2F4F7] text-xs font-semibold text-[#111315] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomRegion}
                    className="h-10 px-4 rounded-xl bg-[#111315] text-white text-xs font-bold"
                  >
                    {t("Qo'shish", 'Добавить', 'Add')}
                  </button>
                </div>
              )}

              {goalTitle.trim() && (
                <label className="p-3.5 rounded-2xl bg-[#F2F4F7] flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishToFeed}
                    onChange={(e) => setPublishToFeed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#111315] rounded"
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#111315]">
                      {t(
                        'Maqsadlar lentasiga e’lon chiqarish',
                        'Опубликовать цель в ленту поиска',
                        'Publish to Matching feed'
                      )}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      {t(
                        `«${goalTitle.trim()}» bo‘yicha boshqa foydalanuvchilar sizga so‘rov yubora oladi.`,
                        `Другие пользователи смогут отправить запрос по цели «${goalTitle.trim()}».`,
                        `Peers can send join requests for «${goalTitle.trim()}».`
                      )}
                    </p>
                  </div>
                </label>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom CTA */}
        <div className="pt-2">
          {step < 4 ? (
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
              className="w-full h-14 rounded-full bg-[#111315] hover:bg-[#1E2226] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <span>{t('Keyingi qadam', 'Далее', 'Continue')}</span>
              <ChevronRight size={17} />
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleFinish}
              className="w-full h-14 rounded-full bg-[#111315] hover:bg-[#1E2226] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <Rocket size={16} />
              <span>{t('Saqlash va Boshlash', 'Сохранить и начать', 'Save & Start')}</span>
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
};
