import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GoalArea, Pace, TimeSlot } from '../types';
import { AREAS, PACES, TIME_SLOTS, areaById, pick } from '../services/areas';
import { REGION_NAMES, canonicalRegion, regionLabel } from '../services/regions';
import { planText } from '../services/planTexts';
import { BackButton, PrimaryButton, Screen, StepDots } from '../components/ui';

const OptionPill: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`h-12 px-5 rounded-full text-[15px] font-bold border transition-colors ${
      active ? 'bg-accent-soft border-accent text-ink' : 'bg-surface border-line text-muted'
    }`}
  >
    {children}
  </button>
);

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="mt-7">
    <p className="mb-3 text-[15px] font-semibold text-muted">{label}</p>
    <div className="flex flex-wrap gap-2.5">{children}</div>
  </div>
);

export const GoalOnboardingQuiz: React.FC = () => {
  const { language, t, logout, user, today, saveGrowthProfile, setCurrentScreen } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [area, setArea] = useState<GoalArea | null>(user.growth?.area || null);
  const [levelFrom, setLevelFrom] = useState(user.growth?.levelFrom || '');
  const [levelTo, setLevelTo] = useState(user.growth?.levelTo || '');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>(user.growth?.timeSlot || 'morning');
  const [pace, setPace] = useState<Pace>(user.growth?.pace || 'medium');
  const [weakArea, setWeakArea] = useState(user.growth?.weakArea || '');
  const [city, setCity] = useState(() => {
    const mine = canonicalRegion(user.location);
    return REGION_NAMES.includes(mine) ? mine : 'Toshkent';
  });
  const [saving, setSaving] = useState(false);

  const info = areaById(area || undefined);
  const targetLevels = info.levels.filter((l) => info.levels.indexOf(l) > info.levels.indexOf(levelFrom));
  const canFinish = Boolean(area && levelFrom && levelTo);

  const finish = () => {
    if (!area || !canFinish) return;
    setSaving(true);
    const minutes = PACES.find((p) => p.id === pace)!.minutesPerDay;
    const goalTitle = `${pick(info.label, 'uz')}: ${levelFrom} → ${levelTo}`;
    saveGrowthProfile(
      {
        area,
        levelFrom,
        levelTo,
        timeSlot,
        pace,
        weakArea: weakArea || undefined,
        plannedWeekdays: [0, 1, 2, 3, 4, 5, 6],
        weeklyTargetMinutes: minutes * 7,
        trustSince: user.growth?.trustSince || today,
      },
      goalTitle,
      city
    );
    setCurrentScreen('matches');
  };

  return (
    <Screen withNav={false} className="min-h-[100dvh] flex flex-col">
      <div className="flex items-center justify-between">
        <BackButton onClick={() => (step === 1 ? logout() : setStep(1))} />
        <StepDots total={3} current={step} />
        <span className="w-14 text-right text-[16px] font-bold text-muted tabular">{step}/3</span>
      </div>

      {step === 1 ? (
        <>
          <h1 className="mt-8 text-[38px] leading-tight font-extrabold tracking-tight">
            {t("Qaysi sohada o'sasiz?", 'В чём будете расти?', 'What do you want to grow in?')}
          </h1>
          <p className="mt-2 text-[17px] text-muted">
            {t(
              'Bitta tanlang. Premium bilan 3 tagacha maqsad.',
              'Выберите одно. С Premium — до 3 целей.',
              'Pick one. Premium allows up to 3 goals.'
            )}
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3.5">
            {AREAS.map((a) => {
              const Icon = a.icon;
              const active = a.id === area;
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setArea(a.id);
                    setLevelFrom('');
                    setLevelTo('');
                    setWeakArea('');
                  }}
                  className={`text-left p-5 rounded-[26px] border transition-colors ${
                    active ? 'gm-card-accent border-accent' : 'bg-surface border-line'
                  }`}
                >
                  <span
                    className={`w-14 h-14 rounded-full flex items-center justify-center ${
                      active ? 'gm-pill-accent !shadow-none' : 'bg-surface-2 text-ink'
                    }`}
                  >
                    <Icon size={24} />
                  </span>
                  <p className="mt-5 text-[20px] font-extrabold">{pick(a.label, language)}</p>
                  <p className="mt-1 text-[15px] text-muted">{pick(a.hint, language)}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-auto pt-8">
            <PrimaryButton disabled={!area} onClick={() => setStep(2)}>
              {t('Davom etish', 'Продолжить', 'Continue')} <ArrowRight size={22} />
            </PrimaryButton>
          </div>
        </>
      ) : (
        <>
          <h1 className="mt-8 text-[38px] leading-tight font-extrabold tracking-tight">
            {t('Daraja va vaqt', 'Уровень и время', 'Level & time')}
          </h1>
          <p className="mt-2 text-[17px] text-muted">
            {t(
              'Sherik shu ma’lumotlar bo‘yicha tanlanadi.',
              'Партнёр подбирается по этим данным.',
              'We use this to pick your partner.'
            )}
          </p>

          <Field label={t('Hozirgi darajangiz', 'Текущий уровень', 'Current level')}>
            {info.levels.slice(0, -1).map((l) => (
              <OptionPill
                key={l}
                active={levelFrom === l}
                onClick={() => {
                  setLevelFrom(l);
                  // Default the target to the next level so the form is never silently incomplete.
                  if (!levelTo || info.levels.indexOf(levelTo) <= info.levels.indexOf(l)) {
                    setLevelTo(info.levels[info.levels.indexOf(l) + 1] || '');
                  }
                }}
              >
                {planText(l, language)}
              </OptionPill>
            ))}
          </Field>

          {levelFrom && (
            <Field label={t('Maqsad', 'Цель', 'Target')}>
              {targetLevels.map((l) => (
                <OptionPill key={l} active={levelTo === l} onClick={() => setLevelTo(l)}>
                  {planText(l, language)}
                </OptionPill>
              ))}
            </Field>
          )}

          <Field label={t('Qachon shug‘ullanasiz?', 'Когда занимаетесь?', 'When do you study?')}>
            {TIME_SLOTS.map((s) => (
              <OptionPill key={s.id} active={timeSlot === s.id} onClick={() => setTimeSlot(s.id)}>
                {pick(s.label, language)}
              </OptionPill>
            ))}
          </Field>

          <Field label={t('Temp', 'Темп', 'Pace')}>
            {PACES.map((p) => (
              <OptionPill key={p.id} active={pace === p.id} onClick={() => setPace(p.id)}>
                {pick(p.label, language)} · {p.minutesPerDay} {t('daq', 'мин', 'min')}
              </OptionPill>
            ))}
          </Field>

          <Field label={t('Zaif tomoningiz (ixtiyoriy)', 'Слабое место (необязательно)', 'Weak spot (optional)')}>
            {info.skills.map((s) => (
              <OptionPill key={s} active={weakArea === s} onClick={() => setWeakArea(weakArea === s ? '' : s)}>
                {planText(s, language)}
              </OptionPill>
            ))}
          </Field>

          <Field label={t('Hudud', 'Регион', 'Region')}>
            {REGION_NAMES.map((c) => (
              <OptionPill key={c} active={city === c} onClick={() => setCity(c)}>
                {regionLabel(c, language)}
              </OptionPill>
            ))}
          </Field>

          <div className="mt-auto pt-8">
            {!canFinish && (
              <p className="mb-3 text-center text-[15px] font-semibold text-muted">
                {!levelFrom
                  ? t('Hozirgi darajangizni tanlang', 'Выберите текущий уровень', 'Pick your current level')
                  : t('Maqsad darajasini tanlang', 'Выберите целевой уровень', 'Pick your target level')}
              </p>
            )}
            <PrimaryButton disabled={!canFinish} loading={saving} onClick={finish}>
              {t('Sherik topish', 'Найти партнёра', 'Find a partner')} <ArrowRight size={22} />
            </PrimaryButton>
          </div>
        </>
      )}
    </Screen>
  );
};
