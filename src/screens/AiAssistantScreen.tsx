import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Sparkles,
  Send,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AiAssistantScreen: React.FC = () => {
  const {
    activeAIPlan,
    toggleAIRoutineComplete,
    deleteAIRoutineItem,
    confirmAIPlanToTasks,
    sendChatMessage,
    isAiTyping,
    openModal,
    setCurrentScreen,
    triggerConfetti,
    showToast,
    t,
  } = useApp();

  const [periodFilter, setPeriodFilter] = useState<'Weekly' | 'Monthly' | 'Custom'>('Weekly');
  const [customGoalInput, setCustomGoalInput] = useState('');

  const completedCount = activeAIPlan.routines.filter((r) => r.completed).length;
  const totalCount = activeAIPlan.routines.length;

  const isDefaultEmptyPlan =
    activeAIPlan.id === 'plan-zero' || activeAIPlan.goalTitle === 'No AI Plan Generated Yet';

  const quickSuggestions = ['IELTS 9.0', 'German B1', 'Fitness'];

  const handleBuildPlan = (goalText: string) => {
    const trimmed = goalText.trim();
    if (!trimmed || isAiTyping) return;
    sendChatMessage(trimmed);
    setCustomGoalInput('');
  };

  return (
    <div className="pb-4 pt-1 px-5 space-y-3.5 max-w-md mx-auto">
      {/* HEADER + + STEP CTA */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--gm-accent-text)]">
            {t('Aqlli Bosqichlar', 'Умные вехи', 'Smart Milestones')}
          </p>
          <h1 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight leading-tight">
            {t('AI Rivojlanish Rejasi', 'ИИ План Роста', 'AI Growth Planner')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openModal('edit-routine', null)}
          className="h-9 px-3.5 rounded-full bg-[#C6FF00] text-[#07080C] text-xs font-extrabold flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
        >
          <Plus size={14} className="stroke-[2.8]" />
          <span>{t('Qadam', 'Шаг', 'Step')}</span>
        </button>
      </div>

      {/* SEGMENTED TIMEFRAME CONTROL */}
      <div className="ios-segmented-container flex items-center">
        {(
          [
            { id: 'Weekly', label: t('Haftalik', 'Неделя', 'Weekly') },
            { id: 'Monthly', label: t('Oylik', 'Месяц', 'Monthly') },
            { id: 'Custom', label: t('Maxsus', 'Свой план', 'Custom') },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPeriodFilter(tab.id)}
            className={`flex-1 py-2 rounded-full text-xs font-bold transition-all ${
              periodFilter === tab.id
                ? 'bg-[#C6FF00] text-[#07080C] font-extrabold shadow-xs'
                : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* AI PLAN ARCHITECT PROMPT BENTO CARD */}
      <div className="gm-bento-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--gm-text)]">
            <Sparkles size={14} className="text-[var(--gm-accent-text)]" />
            <span>{t('AI Reja Arxitektori', 'ИИ Архитектор Плана', 'AI Plan Architect')}</span>
          </span>
          {!isDefaultEmptyPlan && (
            <span className="px-2.5 py-0.5 rounded-full gm-bento-elevated text-[10px] font-bold text-[var(--gm-accent-text)]">
              {activeAIPlan.goalTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customGoalInput}
            onChange={(e) => setCustomGoalInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleBuildPlan(customGoalInput);
            }}
            placeholder={t(
              'Maqsadingizni yozing...',
              'Введите вашу цель...',
              'Enter your goal...'
            )}
            className="gm-input flex-1 h-10 text-xs"
          />
          <button
            type="button"
            disabled={isAiTyping}
            onClick={() => handleBuildPlan(customGoalInput)}
            className="h-10 px-4 rounded-2xl bg-[#C6FF00] text-[#07080C] text-xs font-extrabold flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform disabled:opacity-50"
          >
            <Send size={12} className="stroke-[2.5]" />
            <span>{isAiTyping ? '...' : t('Tuzish', 'Создать', 'Build')}</span>
          </button>
        </div>

        {/* One-tap suggestion chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {quickSuggestions.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleBuildPlan(chip)}
              className="px-3 py-1 rounded-full gm-bento-elevated text-[11px] font-bold text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)] transition-colors"
            >
              + {chip}
            </button>
          ))}
        </div>
      </div>

      {/* MILESTONE TIMELINE SECTION */}
      <div className="gm-bento-card p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold text-[var(--gm-text)] tracking-tight">
            {periodFilter === 'Weekly'
              ? t('Shu Haftalik Reja', 'План на неделю', "This Week's Plan")
              : periodFilter === 'Monthly'
              ? t('Shu Oylik Yo‘l Xaritasi', 'План на месяц', "This Month's Roadmap")
              : t('Maxsus AI Reja', 'Персональный ИИ План', 'Custom AI Plan')}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full gm-bento-elevated text-[11px] font-extrabold text-[var(--gm-accent-text)]">
            {completedCount}/{totalCount} {t('Bajarildi', 'Готово', 'Done')}
          </span>
        </div>

        {activeAIPlan.routines.length === 0 ? (
          <div className="p-4 rounded-2xl gm-bento-elevated text-center space-y-1.5">
            <p className="text-xs font-bold text-[var(--gm-text)]">
              {t('Maqsadingizni tanlang yoki "+ Qadam" bosing', 'Выберите цель выше или нажмите «+ Шаг»', 'Pick a goal chip above or tap + Step')}
            </p>
          </div>
        ) : (
          <div className="relative pl-4 space-y-2.5 before:content-[''] before:absolute before:left-[7px] before:top-4 before:bottom-4 before:w-[2px] before:bg-[var(--gm-card-border)]">
            {activeAIPlan.routines.map((item) => (
              <motion.div
                key={item.id}
                whileTap={{ scale: 0.99 }}
                onClick={() => toggleAIRoutineComplete(item.id)}
                className="relative p-3 rounded-2xl gm-bento-elevated flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
              >
                {/* Timeline dot */}
                <span
                  className={`absolute -left-[14px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--gm-card)] ${
                    item.completed ? 'bg-[#C6FF00]' : 'bg-[var(--gm-text-muted)]'
                  }`}
                />

                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      item.completed
                        ? 'bg-[#C6FF00] text-[#07080C]'
                        : 'bg-[var(--gm-card)] text-transparent border border-[var(--gm-card-border)]'
                    }`}
                  >
                    <Check size={14} className="stroke-[3]" />
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-[13px] font-bold truncate ${
                        item.completed
                          ? 'text-[var(--gm-text-muted)] line-through'
                          : 'text-[var(--gm-text)]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--gm-text-secondary)] mt-0.5 truncate">
                      {item.frequency} • {item.duration} • {item.time}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openModal('edit-routine', item)}
                    aria-label="Edit milestone"
                    className="w-7 h-7 rounded-full bg-[var(--gm-card)] flex items-center justify-center text-[var(--gm-text)] border border-[var(--gm-card-border)]"
                  >
                    <Edit3 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAIRoutineItem(item.id)}
                    aria-label="Delete milestone"
                    className="w-7 h-7 rounded-full bg-[#E45D65]/15 flex items-center justify-center text-[#E45D65]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </motion.div>
            ))}

            <button
              onClick={() => {
                confirmAIPlanToTasks(activeAIPlan);
                triggerConfetti();
                showToast(
                  t(
                    'AI qadamlar bugungi vazifalarga qo‘shildi! ✨',
                    'Шаги ИИ добавлены в задачи на сегодня! ✨',
                    'Synced AI milestones to Today’s Tasks! ✨'
                  )
                );
                setCurrentScreen('home');
              }}
              className="w-full h-11 gm-btn-primary text-xs font-extrabold mt-1"
            >
              {t(
                'Kunlik Vazifalarga O‘tkazish',
                'Перенести в ежедневные задачи',
                'Sync Milestones to Daily Checklist'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
