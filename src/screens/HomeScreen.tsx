import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, ChevronDown, BookOpen, Sparkles, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GrowthArrow } from '../components/common/GrowthArrow';

export const HomeScreen: React.FC = () => {
  const {
    user,
    todayProgress,
    goals,
    setCurrentScreen,
    openModal,
    triggerConfetti,
    showToast,
  } = useApp();

  const [selectedGoalFilter, setSelectedGoalFilter] = useState<'This Week' | 'All Goals'>('This Week');

  // English goal from goals list
  const primaryGoal = goals.find((g) => g.id === 'g-1') || goals[0];

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Welcome Banner */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p className="text-slate-500 text-sm font-medium">Hello, {user.name} 👋</p>
          <h1 className="text-2xl font-extrabold text-slate-900 leading-tight tracking-tight mt-0.5">
            Let's Build <br />
            <span className="text-emerald-600">Momentum</span> Today
          </h1>
        </div>

        {/* Dynamic Growth Illustration */}
        <div
          onClick={() => {
            triggerConfetti();
            showToast('Momentum rising! Keep up the daily flow.');
          }}
          className="cursor-pointer"
        >
          <GrowthArrow size="md" />
        </div>
      </div>

      {/* Streak / Consistency Dual Cards */}
      <div className="grid grid-cols-2 gap-3">
        {/* Left Card: 7 Days */}
        <motion.div
          whileTap={{ scale: 0.98 }}
          onClick={() => setCurrentScreen('achievements')}
          className="bg-white rounded-2xl p-3.5 border border-slate-100/80 shadow-soft-sm flex items-center gap-3 cursor-pointer hover:border-emerald-200 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-xl shrink-0">
            🔥
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-slate-900 text-base">{user.streak} Days</span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Your Consistency 🔥</p>
          </div>
        </motion.div>

        {/* Right Card: Keep going! */}
        <motion.div
          whileTap={{ scale: 0.98 }}
          onClick={() => setCurrentScreen('analytics')}
          className="bg-white rounded-2xl p-3.5 border border-slate-100/80 shadow-soft-sm flex items-center gap-3 cursor-pointer hover:border-emerald-200 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-xl shrink-0">
            🍃
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-slate-900 text-base">Keep going!</span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">You're on fire 🔥</p>
          </div>
        </motion.div>
      </div>

      {/* Today's Progress Card */}
      <motion.div
        whileTap={{ scale: 0.99 }}
        className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-slate-900 text-sm">Today's Progress</span>
          <button
            onClick={() => setCurrentScreen('calendar')}
            className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100 hover:bg-slate-100 transition-colors"
          >
            <span>🗓️</span>
            <span>Sunday, Nov 1</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          {/* Circular Progress Gauge */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              {/* Track */}
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="3.2"
              />
              {/* Progress */}
              <motion.path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.2"
                strokeDasharray={`${todayProgress.percentage}, 100`}
                strokeLinecap="round"
                initial={{ strokeDasharray: '0, 100' }}
                animate={{ strokeDasharray: `${todayProgress.percentage}, 100` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-extrabold text-slate-900 text-base leading-none">
                {todayProgress.percentage}%
              </span>
            </div>
          </div>

          {/* Right Details */}
          <div className="flex-1 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-800">
                {todayProgress.completed}/{todayProgress.total} Tasks
              </span>
              <button
                onClick={() => setCurrentScreen('calendar')}
                className="text-xs text-emerald-600 font-semibold hover:underline"
              >
                View &gt;
              </button>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${todayProgress.percentage}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>

            <p className="text-[11px] font-medium text-amber-600 flex items-center gap-1">
              <span>⭐</span>
              <span>
                {todayProgress.percentage >= 100
                  ? "All tasks crushed today! 🏆"
                  : todayProgress.percentage >= 50
                  ? "You're halfway there!"
                  : "Let's gain some momentum!"}
              </span>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Weekly Goals Section */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-600">🎯</span>
            <span className="font-bold text-slate-900 text-sm">Weekly Goals</span>
          </div>

          <button
            onClick={() =>
              setSelectedGoalFilter((prev) => (prev === 'This Week' ? 'All Goals' : 'This Week'))
            }
            className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100 hover:bg-slate-100 transition-colors"
          >
            <span>{selectedGoalFilter}</span>
            <ChevronDown size={12} />
          </button>
        </div>

        {/* Goal Card: Learn English */}
        <div className="bg-slate-50/70 rounded-2xl p-3.5 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100/80 flex items-center justify-center text-emerald-700">
                <BookOpen size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{primaryGoal.title}</h3>
                <p className="text-[11px] text-slate-500">
                  {primaryGoal.completedSessions} of {primaryGoal.totalSessions} sessions completed
                </p>
              </div>
            </div>

            <span className="text-sm font-extrabold text-slate-900">{primaryGoal.progress}%</span>
          </div>

          {/* Goal Progress Bar */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-1">
            <motion.div
              className="h-full bg-emerald-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${primaryGoal.progress}%` }}
              transition={{ duration: 0.9 }}
            />
          </div>
        </div>
      </div>

      {/* Recommended For You Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <h2 className="font-bold text-slate-900 text-sm">Recommended For You</h2>
            <span>⭐</span>
          </div>
          <button
            onClick={() => setCurrentScreen('ai')}
            className="text-xs font-semibold text-slate-500 hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>See all</span>
            <span>&rarr;</span>
          </button>
        </div>

        {/* Recommended Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm flex items-start justify-between gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
            <Sparkles size={16} />
          </div>

          <div className="flex-1 space-y-1">
            <h3 className="font-bold text-slate-900 text-sm leading-snug">
              Optimize Your Study Routine
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Based on your progress, we recommend a 30-min daily study session.
            </p>
          </div>

          <button
            onClick={() => {
              openModal('add-event', {
                title: '30-min Study Routine',
                category: 'Study',
                duration: '30 min',
              });
            }}
            className="shrink-0 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-sm shadow-emerald-500/20 transition-all flex items-center gap-1 whitespace-nowrap self-center"
          >
            <span>Start Plan</span>
            <span>&rarr;</span>
          </button>
        </div>
      </div>

      {/* Quick Launch Shortcuts Row */}
      <div className="grid grid-cols-3 gap-2.5 pt-1">
        <button
          onClick={() => setCurrentScreen('community')}
          className="bg-white p-3 rounded-2xl border border-slate-100 text-center hover:border-emerald-200 transition-colors shadow-soft-sm group"
        >
          <span className="text-xl block mb-1">👥</span>
          <span className="text-xs font-bold text-slate-800 block group-hover:text-emerald-600">Community</span>
          <span className="text-[10px] text-slate-400">Join guilds</span>
        </button>

        <button
          onClick={() => setCurrentScreen('analytics')}
          className="bg-white p-3 rounded-2xl border border-slate-100 text-center hover:border-emerald-200 transition-colors shadow-soft-sm group"
        >
          <span className="text-xl block mb-1">📈</span>
          <span className="text-xs font-bold text-slate-800 block group-hover:text-emerald-600">Analytics</span>
          <span className="text-[10px] text-slate-400">+24% pace</span>
        </button>

        <button
          onClick={() => setCurrentScreen('achievements')}
          className="bg-white p-3 rounded-2xl border border-slate-100 text-center hover:border-emerald-200 transition-colors shadow-soft-sm group"
        >
          <span className="text-xl block mb-1">🏆</span>
          <span className="text-xs font-bold text-slate-800 block group-hover:text-emerald-600">Badges</span>
          <span className="text-[10px] text-slate-400">Level 12</span>
        </button>
      </div>
    </div>
  );
};
