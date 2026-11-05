import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CheckCircle2, Clock, Flame, Trophy, TrendingUp, Sparkles, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GrowthArrow } from '../components/common/GrowthArrow';

export const AnalyticsScreen: React.FC = () => {
  const { weeklyAnalytics, user, showToast } = useApp();
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'yearly'>('weekly');

  const monthlyData = [
    { day: 'W1', score: 68, tasksCompleted: 22, focusHours: 9 },
    { day: 'W2', score: 74, tasksCompleted: 26, focusHours: 11 },
    { day: 'W3', score: 81, tasksCompleted: 31, focusHours: 13 },
    { day: 'W4', score: 86, tasksCompleted: 24, focusHours: 12 },
  ];

  const yearlyData = [
    { day: 'Jan', score: 60 },
    { day: 'Mar', score: 68 },
    { day: 'May', score: 74 },
    { day: 'Jul', score: 79 },
    { day: 'Sep', score: 82 },
    { day: 'Nov', score: 86 },
  ];

  const chartData = period === 'weekly' ? weeklyAnalytics : period === 'monthly' ? monthlyData : yearlyData;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs shadow-lg">
          <p className="font-bold">{label}</p>
          <p className="text-emerald-400 font-semibold">{payload[0].value}% Productivity</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Segmented Period Selector */}
      <div className="bg-slate-100 p-1 rounded-2xl flex items-center justify-between">
        {(['weekly', 'monthly', 'yearly'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setPeriod(tab)}
            className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all capitalize ${
              period === tab
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Your Progress Chart Card */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Your Progress</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xl font-extrabold text-emerald-600">+24%</span>
              <span className="text-emerald-600 font-bold">↑</span>
            </div>
            <p className="text-[11px] text-slate-400">Compared to last week</p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full shadow-sm">
            86%
          </div>
        </div>

        {/* Recharts Area Chart */}
        <div className="w-full h-44 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 500 }}
              />
              <YAxis domain={[50, 100]} hide />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#22C55E"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#progressGrad)"
                dot={{ stroke: '#22C55E', strokeWidth: 2, fill: '#FFFFFF', r: 3.5 }}
                activeDot={{ r: 6, fill: '#22C55E', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Key Stats Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-bold text-slate-900 text-sm">Key Stats</h2>
          <button
            onClick={() => showToast('Deep weekly metrics calculated successfully!')}
            className="text-xs font-semibold text-slate-400 hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        {/* 2x2 Stat Cards Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Stat 1: 24 Tasks Done */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm space-y-1">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
            <div className="pt-1">
              <span className="text-xl font-extrabold text-slate-900 leading-tight">24</span>
              <p className="text-[11px] text-slate-400 font-medium">Tasks Done</p>
            </div>
          </div>

          {/* Stat 2: 12h Focus Time */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm space-y-1">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Clock size={18} />
            </div>
            <div className="pt-1">
              <span className="text-xl font-extrabold text-slate-900 leading-tight">12h</span>
              <p className="text-[11px] text-slate-400 font-medium">Focus Time</p>
            </div>
          </div>

          {/* Stat 3: 5 Day Streak */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm space-y-1">
            <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center">
              <Flame size={18} />
            </div>
            <div className="pt-1">
              <span className="text-xl font-extrabold text-slate-900 leading-tight">5</span>
              <p className="text-[11px] text-slate-400 font-medium">Day Streak</p>
            </div>
          </div>

          {/* Stat 4: 92% Goal Achieved */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm space-y-1">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center">
              <Trophy size={18} />
            </div>
            <div className="pt-1">
              <span className="text-xl font-extrabold text-slate-900 leading-tight">92%</span>
              <p className="text-[11px] text-slate-400 font-medium">Goal Achieved</p>
            </div>
          </div>
        </div>
      </div>

      {/* Pro Tip Card */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
            <span className="text-lg">💡</span>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-xs">Pro Tip</h3>
            <p className="text-xs text-slate-500 leading-snug mt-0.5">
              You're <span className="text-emerald-600 font-bold">24% more productive</span> this week. Keep it up!
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <GrowthArrow size="sm" />
        </div>
      </div>
    </div>
  );
};
