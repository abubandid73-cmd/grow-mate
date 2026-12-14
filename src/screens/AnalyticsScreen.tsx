import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { addDays, minutesByDay, skillBreakdown, weekDays, weekStart } from '../services/growth';
import { dayMonth, minutesToHours, shortWeekdays } from '../services/format';
import { planText } from '../services/planTexts';
import { Screen, Segmented, StatTile } from '../components/ui';

type Range = 'week' | 'month';

interface Group {
  label: string;
  title: string;
  days: string[];
}

const BAR_AREA_PX = 176;

export const AnalyticsScreen: React.FC = () => {
  const { t, language, today, myCheckIns, partnerCheckIns, isPartnerConnected, activePartner, personalStreak, sharedStreak } =
    useApp();
  const [range, setRange] = useState<Range>('week');
  const [focus, setFocus] = useState<number | null>(null);

  const partnerName = isPartnerConnected ? activePartner.name.split(' ')[0] : '';

  const groups: Group[] = useMemo(() => {
    if (range === 'week') {
      const labels = shortWeekdays(language);
      return weekDays(today).map((d, i) => ({ label: labels[i], title: dayMonth(d, language), days: [d] }));
    }
    const thisWeek = weekStart(today);
    return [3, 2, 1, 0].map((back) => {
      const start = addDays(thisWeek, -7 * back);
      return {
        label: dayMonth(start, language).replace(/\s.*/, ''),
        title: `${dayMonth(start, language)} – ${dayMonth(addDays(start, 6), language)}`,
        days: Array.from({ length: 7 }, (_, i) => addDays(start, i)),
      };
    });
  }, [range, today, language]);

  const allDays = groups.flatMap((g) => g.days);
  const elapsedDays = allDays.filter((d) => d <= today);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const mine = groups.map((g) => sum(minutesByDay(myCheckIns, g.days)));
  const theirs = groups.map((g) => sum(minutesByDay(partnerCheckIns, g.days)));
  const myTotal = sum(mine);
  const partnerTotal = sum(theirs);
  const maxMinutes = Math.max(60, ...mine, ...(isPartnerConnected ? theirs : []));

  const inRange = myCheckIns.filter((c) => elapsedDays.includes(c.date));
  const proven = inRange.filter((c) => c.proofType !== 'none').length;
  const proofPct = inRange.length ? Math.round((proven / inRange.length) * 100) : 0;
  const skills = skillBreakdown(myCheckIns, elapsedDays);
  const maxSkill = Math.max(1, ...skills.map((s) => s.minutes));

  const diffH = minutesToHours(Math.abs(partnerTotal - myTotal));
  const comparison = !isPartnerConnected
    ? t('sherik bilan solishtirish uchun sherik toping', 'найдите партнёра для сравнения', 'find a partner to compare')
    : partnerTotal > myTotal
    ? t(`${partnerName} sizdan ${diffH} soat oldinda`, `${partnerName} впереди на ${diffH} ч`, `${partnerName} is ${diffH}h ahead`)
    : myTotal > partnerTotal
    ? t(`Siz ${partnerName}dan ${diffH} soat oldindasiz`, `Вы впереди ${partnerName} на ${diffH} ч`, `You are ${diffH}h ahead of ${partnerName}`)
    : t(`${partnerName} bilan teng`, `Наравне с ${partnerName}`, `Level with ${partnerName}`);

  const barHeight = (m: number) => (m <= 0 ? 4 : Math.max(6, Math.round((m / maxMinutes) * BAR_AREA_PX)));

  return (
    <Screen>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[34px] font-extrabold tracking-tight">{t('Analitika', 'Аналитика', 'Analytics')}</h1>
        <Segmented
          className="w-[200px]"
          value={range}
          onChange={(v) => {
            setRange(v);
            setFocus(null);
          }}
          options={[
            { id: 'week', label: t('Hafta', 'Неделя', 'Week') },
            { id: 'month', label: t('Oy', 'Месяц', 'Month') },
          ]}
        />
      </div>

      <section className="gm-hero mt-6 p-5">
        <div className="flex items-center gap-4">
          <span className="text-[72px] leading-[0.9] font-extrabold tabular">{minutesToHours(myTotal)}</span>
          <div className="min-w-0">
            <p className="text-[20px] font-extrabold">
              {range === 'week' ? t('soat bu hafta', 'ч на этой неделе', 'h this week') : t('soat 4 haftada', 'ч за 4 недели', 'h in 4 weeks')}
            </p>
            <p className="text-[15px] text-hero-muted">{comparison}</p>
          </div>
        </div>
        <div className="mt-5 flex gap-3">
          <StatTile value={`${inRange.length}/${elapsedDays.length}`} label={t('check-in', 'чек-ин', 'check-ins')} />
          <StatTile value={`${proofPct}%`} label={t('isbotli', 'с пруфом', 'with proof')} tone="accent" />
          <StatTile value={isPartnerConnected ? sharedStreak : personalStreak} label={t('ketma-ket', 'подряд', 'streak')} />
        </div>
      </section>

      <section className="gm-card mt-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[19px] font-extrabold">
            {range === 'week' ? t('Kunlik soatlar', 'Часы по дням', 'Daily hours') : t('Haftalik soatlar', 'Часы по неделям', 'Weekly hours')}
          </h2>
          <div className="flex items-center gap-3 text-[14px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--series-you)' }} />
              {t('Siz', 'Вы', 'You')}
            </span>
            {isPartnerConnected && (
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--series-partner)' }} />
                {partnerName}
              </span>
            )}
          </div>
        </div>

        <div className="relative mt-5">
          {focus !== null && (
            <div
              role="status"
              className="absolute -top-2 z-10 px-3 py-2 rounded-xl bg-invert text-invert-ink text-[13px] leading-snug pointer-events-none -translate-x-1/2 -translate-y-full whitespace-nowrap"
              style={{ left: `${((focus + 0.5) / groups.length) * 100}%` }}
            >
              <p className="font-bold">{groups[focus].title}</p>
              <p>
                {t('Siz', 'Вы', 'You')}: {minutesToHours(mine[focus])} {t('soat', 'ч', 'h')}
              </p>
              {isPartnerConnected && (
                <p>
                  {partnerName}: {minutesToHours(theirs[focus])} {t('soat', 'ч', 'h')}
                </p>
              )}
            </div>
          )}
          <div className="flex items-end" style={{ height: BAR_AREA_PX }} onMouseLeave={() => setFocus(null)}>
            {groups.map((g, i) => (
              <button
                key={g.label + i}
                type="button"
                aria-label={`${g.title}: ${minutesToHours(mine[i])}${isPartnerConnected ? ` / ${minutesToHours(theirs[i])}` : ''}`}
                onMouseEnter={() => setFocus(i)}
                onClick={() => setFocus(focus === i ? null : i)}
                className={`flex-1 h-full flex items-end justify-center gap-[2px] rounded-xl transition-opacity ${
                  focus !== null && focus !== i ? 'opacity-50' : ''
                }`}
              >
                {g.days[0] <= today && (
                  <span
                    className="w-3 rounded-t-[4px]"
                    style={{ height: barHeight(mine[i]), background: 'var(--series-you)' }}
                  />
                )}
                {isPartnerConnected && g.days[0] <= today && (
                  <span
                    className="w-3 rounded-t-[4px]"
                    style={{ height: barHeight(theirs[i]), background: 'var(--series-partner)' }}
                  />
                )}
              </button>
            ))}
          </div>
          <div className="mt-3 flex border-t border-line pt-3">
            {groups.map((g, i) => (
              <span key={g.label + i} className={`flex-1 text-center text-[14px] ${g.days.includes(today) ? 'font-bold text-ink' : 'text-muted'}`}>
                {g.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="gm-card mt-4 p-5">
        <h2 className="text-[19px] font-extrabold">{t("Ko'nikmalar bo'yicha (sizniki)", 'По навыкам (ваши)', 'By skill (yours)')}</h2>
        {skills.length === 0 ? (
          <p className="mt-3 text-[15px] text-muted">
            {t('Check-in qilganingizda shu yerda ko‘rinadi.', 'Появится после check-in.', 'Shows up after your check-ins.')}
          </p>
        ) : (
          <ul className="mt-4 space-y-3.5">
            {skills.slice(0, 6).map((s) => (
              <li key={s.skill} className="grid grid-cols-[96px_1fr_48px] items-center gap-3">
                <span className="text-[16px] font-semibold truncate">{planText(s.skill, language)}</span>
                <span className="h-2.5 rounded-full bg-surface-3 overflow-hidden">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${(s.minutes / maxSkill) * 100}%`, background: 'var(--series-you)' }}
                  />
                </span>
                <span className="text-right text-[15px] text-muted tabular">
                  {minutesToHours(s.minutes)} {t('s', 'ч', 'h')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Screen>
  );
};
