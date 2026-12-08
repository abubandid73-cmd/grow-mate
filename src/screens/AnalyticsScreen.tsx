import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';

const TIMEFRAME_LABELS = {
  '7D': {
    dropdownLabel: 'This week',
    labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  '30D': {
    dropdownLabel: 'This month',
    labels: ['W1', 'W2', 'W3', 'W4'],
  },
  '90D': {
    dropdownLabel: 'Last 90 days',
    labels: ['Sep', 'Oct', 'Nov'],
  },
} as const;

export const AnalyticsScreen: React.FC = () => {
  const { user, tasks, weeklyAnalytics, t } = useApp();

  const [timeframe, setTimeframe] = useState<'7D' | '30D' | '90D'>('7D');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const timeframeMap = {
    '7D': {
      dropdownLabel: t('Shu hafta', 'На этой неделе', 'This week'),
      labels: [
        t('Yak', 'Вс', 'Sun'),
        t('Du', 'Пн', 'Mon'),
        t('Se', 'Вт', 'Tue'),
        t('Cho', 'Ср', 'Wed'),
        t('Pay', 'Чт', 'Thu'),
        t('Ju', 'Пт', 'Fri'),
        t('Sha', 'Сб', 'Sat'),
      ],
    },
    '30D': {
      dropdownLabel: t('Shu oy', 'В этом месяце', 'This month'),
      labels: [t('1-h', '1н', 'W1'), t('2-h', '2н', 'W2'), t('3-h', '3н', 'W3'), t('4-h', '4н', 'W4')],
    },
    '90D': {
      dropdownLabel: t('Oxirgi 90 kun', 'Последние 90 дней', 'Last 90 days'),
      labels: [t('Sen', 'Сен', 'Sep'), t('Okt', 'Окт', 'Oct'), t('Noy', 'Ноя', 'Nov')],
    },
  } as const;

  const config = timeframeMap[timeframe];
  const bucketCount = config.labels.length;
  const activeIdx = Math.min(selectedIdx, bucketCount - 1);

  const handleTimeframeChange = (tf: '7D' | '30D' | '90D') => {
    setTimeframe(tf);
    setSelectedIdx(0);
  };

  // Pure Zero-Based Single Source of Truth Calculations (Tasks)
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const totalTasksCount = tasks.length;

  // Starts at 0% when no tasks exist or none completed
  const liveCompletionRate =
    totalTasksCount === 0
      ? 0
      : Math.min(100, Math.round((completedTasksCount / totalTasksCount) * 100));

  const totalFocusHours = Number(
    weeklyAnalytics.reduce((acc, d) => acc + d.focusHours, 0).toFixed(1)
  );

  // Build comb bars proportional to real liveCompletionRate (starts at flat 12% baseline when 0%)
  const totalBars = timeframe === '7D' ? 35 : timeframe === '30D' ? 28 : 27;
  const barsPerBucket = Math.floor(totalBars / bucketCount);
  const combBars = Array.from({ length: totalBars }, (_, idx) => {
    const progress = idx / Math.max(1, totalBars - 1);
    const heightPct =
      liveCompletionRate === 0
        ? 12
        : Math.round(14 + progress * (liveCompletionRate * 0.78));
    const bucket = Math.min(bucketCount - 1, Math.floor(idx / barsPerBucket));
    const isBucketCenter =
      bucket === activeIdx &&
      idx === bucket * barsPerBucket + Math.floor(barsPerBucket / 2);
    return { idx, heightPct, bucket, isBucketCenter };
  });

  const xStep = 280 / Math.max(1, bucketCount - 1);
  const activeX = Math.round(20 + activeIdx * xStep);
  const activeY = liveCompletionRate === 0 ? 72 : Math.max(28, 72 - Math.round(liveCompletionRate * 0.4));
  const tooltipLeftPct = Math.min(Math.max((activeX / 320) * 100 - 16, 4), 72);

  return (
    <div className="pb-4 px-5 pt-1 space-y-4 max-w-md mx-auto">
      {/* Timeframe Segmented Pills: 7D | 30D | 90D */}
      <div className="flex items-center justify-between">
        <div className="ios-segmented-container inline-flex items-center">
          {(['7D', '30D', '90D'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => handleTimeframeChange(tf)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                timeframe === tf
                  ? 'bg-[#0B1641] text-white font-extrabold shadow-xs'
                  : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* 1. GOAL COMPLETION RATE BENTO CARD */}
      <div className="gm-bento-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--gm-text-secondary)]">
            {t('Maqsad Bajarilish Ko‘rsatkichi', 'Уровень выполнения целей', 'Goal Completion Rate')}
          </span>
          <button
            onClick={() =>
              handleTimeframeChange(
                timeframe === '7D' ? '30D' : timeframe === '30D' ? '90D' : '7D'
              )
            }
            className="px-3 py-1 rounded-full gm-bento-elevated text-[11px] font-bold text-[var(--gm-text)] flex items-center gap-1"
          >
            <span>{config.dropdownLabel}</span>
            <ChevronDown size={12} />
          </button>
        </div>

        <div>
          <div className="flex items-baseline">
            <span className="text-[32px] font-extrabold text-[var(--gm-text)] tracking-tight leading-none">
              {liveCompletionRate}
            </span>
            <span className="text-[22px] font-normal text-[var(--gm-text-muted)] leading-none">
              .0%
            </span>
          </div>
          <p className="text-[11px] font-semibold text-[var(--gm-text-secondary)] mt-1.5 flex items-center gap-1">
            <span className="text-[var(--gm-accent-text)] font-extrabold">
              {completedTasksCount}/{totalTasksCount} {t('vazifa bajarildi', 'задач выполнено', 'tasks completed')}
            </span>
          </p>
        </div>

        {/* Vertical Comb Bar Chart */}
        <div className="pt-7 pb-1 relative">
          <motion.div
            key={`${timeframe}-${activeIdx}-${liveCompletionRate}`}
            initial={{ opacity: 0, y: 6, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -6 }}
            style={{ left: `${tooltipLeftPct}%` }}
            className="absolute top-0 z-20 px-3 py-1 rounded-full bg-[#0B1641] text-white text-[11px] font-extrabold shadow-lg pointer-events-none"
          >
            {liveCompletionRate}% • {config.labels[activeIdx]}
          </motion.div>

          <div className="h-24 flex items-end justify-between gap-[3px] px-1">
            {combBars.map((bar) => {
              if (bar.isBucketCenter) {
                return (
                  <motion.div
                    key={bar.idx}
                    layout
                    onClick={() => setSelectedIdx(bar.bucket)}
                    style={{ height: `${bar.heightPct}%` }}
                    className="w-5 rounded-t-md bg-[#0B1641] cursor-pointer shrink-0 shadow-sm"
                  />
                );
              }
              return (
                <div
                  key={bar.idx}
                  onClick={() => setSelectedIdx(bar.bucket)}
                  style={{ height: `${bar.heightPct}%` }}
                  className={`flex-1 rounded-full transition-colors cursor-pointer ${
                    bar.bucket === activeIdx
                      ? 'bg-[#5A65BA]'
                      : 'bg-[#C5BBE6]/55 hover:bg-[#5A65BA]/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between px-2 pt-2.5">
            {config.labels.map((label, idx) => (
              <button
                key={label}
                onClick={() => setSelectedIdx(idx)}
                className={`text-[11px] transition-colors ${
                  activeIdx === idx
                    ? 'font-extrabold text-[var(--gm-accent-text)]'
                    : 'font-medium text-[var(--gm-text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. ACTIVITY & STREAK BREAKDOWN BENTO CARD */}
      <div className="gm-bento-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--gm-text-secondary)]">
            {t('Faollik va Streak Tahlili', 'Статистика активности и стрика', 'Activity & Streak Breakdown')}
          </span>
          <button
            onClick={() => setSelectedIdx((prev) => (prev + 1) % bucketCount)}
            className="px-3 py-1 rounded-full gm-bento-elevated text-[11px] font-bold text-[var(--gm-text)] flex items-center gap-1"
          >
            <span>{config.dropdownLabel}</span>
            <ChevronDown size={12} />
          </button>
        </div>

        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[30px] font-extrabold text-[var(--gm-text)] tracking-tight leading-none">
              {completedTasksCount}
            </span>
            <span className="text-[16px] font-normal text-[var(--gm-text-secondary)] leading-none">
              {t('Bajarilgan Sessiya', 'Сессий выполнено', 'Sessions Done')}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full gm-bento-elevated text-[var(--gm-text)] text-[11px] font-bold">
              🔥 {user.streak} {t('Faol Streak', 'Активный стрик', 'Active Streak')}
            </span>
          </div>
        </div>

        <div className="pt-4 pb-1 relative">
          <div className="relative h-28 w-full">
            <motion.div
              key={`wave-${timeframe}-${activeIdx}-${completedTasksCount}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                left: `${tooltipLeftPct}%`,
                top: `${Math.max(activeY - 30, 0)}px`,
              }}
              className="absolute z-20 px-3 py-1 rounded-full bg-[#0B1641] text-white text-[11px] font-extrabold shadow-md pointer-events-none"
            >
              {completedTasksCount} {t('Sessiya', 'Сессий', 'Sessions')} • {config.labels[activeIdx]}
            </motion.div>

            <svg viewBox="0 0 320 100" className="w-full h-full overflow-visible">
              <line
                x1="8"
                y1="72"
                x2="312"
                y2="72"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
              {completedTasksCount === 0 ? (
                <line
                  x1="10"
                  y1="72"
                  x2="312"
                  y2="72"
                  stroke="#5A65BA"
                  strokeWidth="2.4"
                />
              ) : (
                <path
                  d={`M 10 72 C 90 72, 180 ${activeY}, 312 ${activeY}`}
                  fill="none"
                  stroke="#5A65BA"
                  strokeWidth="2.4"
                />
              )}
              <line
                x1={activeX}
                y1={activeY}
                x2={activeX}
                y2="92"
                stroke="#5A65BA"
                strokeOpacity="0.5"
                strokeWidth="1.5"
              />
              <circle
                cx={activeX}
                cy={activeY}
                r="5"
                fill="#0B1641"
                stroke="#C5BBE6"
                strokeWidth="2"
              />
            </svg>
          </div>

          <div className="flex items-center justify-between px-2 pt-1">
            {config.labels.map((label, idx) => (
              <button
                key={label}
                onClick={() => setSelectedIdx(idx)}
                className={`text-[11px] transition-colors ${
                  activeIdx === idx
                    ? 'font-extrabold text-[var(--gm-accent-text)]'
                    : 'font-medium text-[var(--gm-text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
