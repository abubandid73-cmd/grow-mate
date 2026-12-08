import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Edit3, Trash2, Calendar as CalendarIcon, Plus, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';

const TASK_PASTEL_CIRCLES = [
  { bg: 'bg-white text-[#111111]', emoji: '🎯' },
  { bg: 'pastel-circle-lavender', emoji: '📊' },
  { bg: 'pastel-circle-sky', emoji: '📚' },
  { bg: 'pastel-circle-peach', emoji: '🚀' },
  { bg: 'pastel-circle-blush', emoji: '💪' },
];

export const CalendarScreen: React.FC = () => {
  const {
    tasks,
    toggleTask,
    deleteTask,
    activePartner,
    calendarEvents,
    toggleCalendarEvent,
    deleteCalendarEvent,
    openModal,
    t,
  } = useApp();

  const [showEvents, setShowEvents] = useState(false);

  const partnerName = activePartner?.name || t('Hamroh', 'Партнер', 'Partner');

  return (
    <div className="pb-24 px-6 pt-2 space-y-4 max-w-md mx-auto">
      {/* Quick Filter & Add Bar */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5">
          <button
            onClick={() => openModal('all-tasks')}
            className="px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-bold"
          >
            Barchasi ({tasks.length})
          </button>
          <button
            onClick={() => setShowEvents(!showEvents)}
            className="px-3.5 py-1.5 rounded-full bg-[#F3F4F2] text-[#111111] text-[11px] font-bold flex items-center gap-1"
          >
            <CalendarIcon size={12} />
            <span>Tadbirlar ({calendarEvents.length})</span>
          </button>
        </div>

        <button
          onClick={() => openModal('quick-add')}
          className="text-xs font-extrabold text-[#111111] flex items-center gap-0.5"
        >
          <Plus size={14} />
          <span>Yangi vazifa</span>
        </button>
      </div>

      {/* DAILY TASKS & ACCOUNTABILITY STREAM (Top Featured Neon Lime Card + Clean Cards) */}
      <div className="space-y-3.5">
        {tasks.map((t, idx) => {
          const isFeaturedNeon = idx === 0;
          const circle = TASK_PASTEL_CIRCLES[idx % TASK_PASTEL_CIRCLES.length];

          return (
            <motion.div
              key={t.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleTask(t.id)}
              className={`rounded-[30px] p-5 space-y-3.5 cursor-pointer relative transition-all ${
                isFeaturedNeon
                  ? 'gm-neon-card shadow-[0_14px_30px_-8px_rgba(163,243,92,0.55)]'
                  : 'bg-[#F3F4F2] text-[#111111] border border-black/[0.03]'
              }`}
            >
              {/* Top Row: Circle Emblem with Check + Timestamp & Task Title + Actions */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div
                      className={`w-11 h-11 rounded-full ${circle.bg} flex items-center justify-center text-base shadow-2xs`}
                    >
                      {circle.emoji}
                    </div>
                    {t.completed && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#F7D154] text-[#111111] flex items-center justify-center shadow-2xs">
                        <Check size={10} className="stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-[#111111]/60">
                      {t.date} • {t.time || '09:00 AM'}
                    </p>
                    <h3
                      className={`text-[15px] font-bold text-[#111111] truncate mt-0.5 ${
                        t.completed ? 'line-through opacity-65' : ''
                      }`}
                    >
                      {t.title}
                    </h3>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => openModal('task-detail', t)}
                    aria-label="Tahrirlash"
                    className="w-7 h-7 rounded-full bg-white/75 flex items-center justify-center text-[#111111]"
                  >
                    <Edit3 size={12} />
                  </button>
                  <button
                    onClick={() => deleteTask(t.id)}
                    aria-label="O'chirish"
                    className="w-7 h-7 rounded-full bg-white/75 flex items-center justify-center text-[#111111]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Middle Pill Row: Duration, XP Reward & Priority */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1 bg-white rounded-full px-3.5 py-1.5 shadow-2xs">
                  <span className="text-[11px] font-extrabold text-[#111111]">
                    {t.duration || '30 min'}
                  </span>
                  <span className="text-xs">⏱️</span>
                </div>

                <div className="inline-flex items-center bg-white rounded-full px-3.5 py-1.5 shadow-2xs">
                  <span className="text-[11px] font-semibold text-[#111111]/80">
                    {t.completed ? 'Bajarildi ✓ (+30 XP)' : '+30 XP mukofot'}
                  </span>
                </div>

                {t.isSharedWithPartner && (
                  <div className="inline-flex items-center bg-white/75 rounded-full px-3 py-1.5">
                    <span className="text-[10px] font-bold text-[#111111]">
                      🤝 Sherik bilan
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom Centered Partner Accountability Status */}
              <div className="pt-1 text-center">
                <span className="text-[11px] font-bold text-[#111111] hover:underline">
                  {t.completed
                    ? `✓ ${partnerName} ga bajarilgani yuborildi`
                    : `Bajarish va ${partnerName} bilan ulashish`}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Scheduled Events */}
      {showEvents && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Rejalashtirilgan Uchrashuvlar
            </h3>
            <button
              onClick={() => openModal('add-event')}
              className="text-xs font-bold text-slate-900 underline"
            >
              + Tadbir qo'shish
            </button>
          </div>
          {calendarEvents.map((ev) => (
            <div
              key={ev.id}
              onClick={() => toggleCalendarEvent(ev.id)}
              className="rounded-3xl bg-[#F3F4F2] p-4 flex items-center justify-between text-xs cursor-pointer"
            >
              <div>
                <p className="font-bold text-[#111111]">{ev.title}</p>
                <p className="text-[11px] text-[#8A8A8E]">
                  {ev.date} • {ev.time} ({ev.duration})
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCalendarEvent(ev.id);
                }}
                className="p-1.5 text-[#111111]"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
