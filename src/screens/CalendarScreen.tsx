import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, Check, CheckCircle2, Circle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const CalendarScreen: React.FC = () => {
  const {
    tasks,
    toggleTask,
    calendarEvents,
    toggleCalendarEvent,
    selectedDate,
    setSelectedDate,
    openModal,
    showToast,
  } = useApp();

  const [viewMode, setViewMode] = useState<'Month' | 'Week' | 'Day'>('Month');
  const [currentMonth, setCurrentMonth] = useState('November 2026');

  // Days of week
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Calendar dates matrix matching the exact reference:
  // Starts with Oct 26..31, then Nov 1 (Sunday), then Nov 2..29
  const calendarCells = [
    { day: 26, isCurrentMonth: false, fullDate: '2026-10-26' },
    { day: 27, isCurrentMonth: false, fullDate: '2026-10-27' },
    { day: 28, isCurrentMonth: false, fullDate: '2026-10-28' },
    { day: 29, isCurrentMonth: false, fullDate: '2026-10-29' },
    { day: 30, isCurrentMonth: false, fullDate: '2026-10-30' },
    { day: 31, isCurrentMonth: false, fullDate: '2026-10-31' },
    { day: 1, isCurrentMonth: true, fullDate: '2026-11-01', isReferenceActive: true },
    { day: 2, isCurrentMonth: true, fullDate: '2026-11-02' },
    { day: 3, isCurrentMonth: true, fullDate: '2026-11-03' },
    { day: 4, isCurrentMonth: true, fullDate: '2026-11-04' },
    { day: 5, isCurrentMonth: true, fullDate: '2026-11-05' },
    { day: 6, isCurrentMonth: true, fullDate: '2026-11-06' },
    { day: 7, isCurrentMonth: true, fullDate: '2026-11-07' },
    { day: 8, isCurrentMonth: true, fullDate: '2026-11-08' },
    { day: 9, isCurrentMonth: true, fullDate: '2026-11-09' },
    { day: 10, isCurrentMonth: true, fullDate: '2026-11-10' },
    { day: 11, isCurrentMonth: true, fullDate: '2026-11-11' },
    { day: 12, isCurrentMonth: true, fullDate: '2026-11-12' },
    { day: 13, isCurrentMonth: true, fullDate: '2026-11-13' },
    { day: 14, isCurrentMonth: true, fullDate: '2026-11-14' },
    { day: 15, isCurrentMonth: true, fullDate: '2026-11-15' },
    { day: 16, isCurrentMonth: true, fullDate: '2026-11-16' },
    { day: 17, isCurrentMonth: true, fullDate: '2026-11-17' },
    { day: 18, isCurrentMonth: true, fullDate: '2026-11-18' },
    { day: 19, isCurrentMonth: true, fullDate: '2026-11-19' },
    { day: 20, isCurrentMonth: true, fullDate: '2026-11-20' },
    { day: 21, isCurrentMonth: true, fullDate: '2026-11-21' },
    { day: 22, isCurrentMonth: true, fullDate: '2026-11-22' },
    { day: 23, isCurrentMonth: true, fullDate: '2026-11-23' },
    { day: 24, isCurrentMonth: true, fullDate: '2026-11-24' },
    { day: 25, isCurrentMonth: true, fullDate: '2026-11-25' },
    { day: 26, isCurrentMonth: true, fullDate: '2026-11-26' },
    { day: 27, isCurrentMonth: true, fullDate: '2026-11-27' },
    { day: 28, isCurrentMonth: true, fullDate: '2026-11-28' },
    { day: 29, isCurrentMonth: true, fullDate: '2026-11-29' },
  ];

  // Primary tasks shown in Reference:
  // 1. Learn English (30 min) [checked]
  // 2. Complete 6 tasks [checked]
  // 3. Read a book (20 min) [unchecked]
  const displayedTasks = tasks.slice(0, 3);

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Segmented View Selector */}
      <div className="bg-slate-100 p-1 rounded-2xl flex items-center justify-between">
        {(['Month', 'Week', 'Day'] as const).map((view) => (
          <button
            key={view}
            onClick={() => setViewMode(view)}
            className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
              viewMode === view
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {view}
          </button>
        ))}
      </div>

      {/* Calendar Card */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm">
        {/* Month Switcher Header */}
        <div className="flex items-center justify-between px-2 mb-3">
          <button
            onClick={() => showToast('Previous month')}
            className="p-1 rounded-full text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="font-extrabold text-slate-900 text-sm tracking-tight">
            {currentMonth}
          </span>

          <button
            onClick={() => showToast('Next month')}
            className="p-1 rounded-full text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Days of week */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {daysOfWeek.map((d) => (
            <span key={d} className="text-[11px] font-bold text-slate-400 py-1">
              {d}
            </span>
          ))}
        </div>

        {/* Calendar Matrix */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {calendarCells.map((cell, idx) => {
            const isSelected = selectedDate === cell.fullDate;
            const isRefActive = cell.isReferenceActive;

            return (
              <button
                key={idx}
                onClick={() => setSelectedDate(cell.fullDate)}
                className={`h-9 flex items-center justify-center rounded-full text-xs font-semibold transition-all relative ${
                  isRefActive || isSelected
                    ? 'bg-emerald-500 text-white font-bold shadow-md shadow-emerald-500/25 scale-105'
                    : cell.isCurrentMonth
                    ? 'text-slate-700 hover:bg-slate-100'
                    : 'text-slate-300 hover:bg-slate-50'
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* Today's Plan Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-slate-900 text-sm">Today's Plan</h3>
          <button
            onClick={() => openModal('all-tasks')}
            className="text-xs font-semibold text-slate-400 hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        {/* Plan Checklist Items */}
        <div className="space-y-2">
          {displayedTasks.map((t) => (
            <motion.div
              key={t.id}
              whileTap={{ scale: 0.99 }}
              onClick={() => toggleTask(t.id)}
              className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm flex items-center justify-between gap-3 cursor-pointer hover:border-emerald-200 transition-all"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                    t.completed
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'border-2 border-slate-300 text-transparent'
                  }`}
                >
                  <Check size={14} className="stroke-[3]" />
                </div>

                <span
                  className={`text-xs font-bold transition-all ${
                    t.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                >
                  {t.title} {t.duration ? `(${t.duration})` : ''}
                </span>
              </div>

              {t.completed && (
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Done
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* + Add Event Full Width Button */}
      <button
        onClick={() => openModal('add-event')}
        className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-white font-bold text-sm py-3.5 rounded-full shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
      >
        <Plus size={18} className="stroke-[2.8]" />
        <span>Add Event</span>
      </button>
    </div>
  );
};
