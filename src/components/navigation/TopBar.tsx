import React from 'react';
import {
  Bell,
  ArrowLeft,
  Plus,
  Sparkles,
  WifiOff,
  Crown,
  ShieldCheck,
  Trophy,
  Sun,
  Moon,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const AZIZBEK_AVATAR =
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400';

export const TopBar: React.FC = () => {
  const {
    isAuthenticated,
    needsGoalSetup,
    currentScreen,
    setCurrentScreen,
    navigateBack,
    user,
    unreadNotificationCount,
    openModal,
    isOffline,
    setIsOffline,
    themeMode,
    toggleThemeMode,
    t,
  } = useApp();

  if (!isAuthenticated || needsGoalSetup || currentScreen === 'onboarding' || currentScreen === 'chat') {
    return null;
  }

  return (
    <div className="relative z-10">
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-400/25 border-b border-amber-400/50 px-4 py-1.5 flex items-center justify-between text-[11px] font-bold text-[#111315]"
        >
          <div className="flex items-center gap-1.5">
            <WifiOff size={13} className="shrink-0" />
            <span>
              {t(
                'Oflayn rejim: O‘zgarishlar qurilmada saqlanadi',
                'Офлайн-режим: изменения сохранены локально',
                'Offline mode: Changes saved locally'
              )}
            </span>
          </div>
          <button
            onClick={() => setIsOffline(false)}
            className="underline font-extrabold ml-2"
          >
            {t('Ulanish', 'Подключить', 'Reconnect')}
          </button>
        </div>
      )}

      {/* 1. HOME HEADER (Deep Navy Brand Mark Left, Theme + Bell + Avatar Right) */}
      {currentScreen === 'home' && (
        <header className="px-5 pt-3 pb-1.5 flex items-center justify-between gap-2">
          <div
            onClick={() => setCurrentScreen('onboarding')}
            title="Replay Welcome & Onboarding"
            className="flex items-center gap-2 cursor-pointer group shrink-0"
          >
            <div className="w-8 h-8 rounded-xl bg-[var(--gm-accent)] text-[var(--gm-accent-fg)] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <TrendingUp size={15} className="stroke-[2.5]" />
            </div>
            <span className="text-[17px] font-extrabold text-[var(--gm-text)] tracking-tight">
              Grow Mate
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label="Toggle Theme"
              className="w-8 h-8 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
            >
              {themeMode === 'dark' ? (
                <Sun size={14} className="text-[#C5BBE6] stroke-[2.2]" />
              ) : (
                <Moon size={14} className="text-[#0B1641] stroke-[2.2]" />
              )}
            </button>

            <button
              onClick={() => openModal('notifications')}
              aria-label="Notifications"
              className="relative w-8 h-8 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
            >
              <Bell size={15} className="stroke-[2.1]" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#5A65BA] ring-2 ring-[var(--gm-card)] rounded-full" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentScreen('profile')}
              className="w-8 h-8 rounded-full bg-[var(--gm-lavender-soft)] text-[var(--gm-text)] font-extrabold text-xs flex items-center justify-center overflow-hidden ring-1 ring-[var(--gm-card-border)]"
            >
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                (user.name?.[0] || 'G').toUpperCase()
              )}
            </button>
          </div>
        </header>
      )}

      {/* 2. ANALYTICS HEADER */}
      {currentScreen === 'analytics' && (
        <header className="px-5 pt-2 pb-1 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCurrentScreen('home')}
              aria-label="Back to Home"
              className="w-9 h-9 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
            >
              <ArrowLeft size={17} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight">
              {t('Tahlil va Natija', 'Прогресс', 'Progress')}
            </h1>
          </div>
        </header>
      )}

      {/* 3. MATCHING / GOAL PARTNERS HEADER */}
      {(currentScreen === 'discover' || currentScreen === 'community') && (
        <header className="px-5 pt-2 pb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--gm-accent)] text-[var(--gm-accent-fg)] flex items-center justify-center shadow-xs">
              <TrendingUp size={15} className="stroke-[2.4]" />
            </div>
            <h1 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight">
              {t('Maqsaddoshlar', 'Партнеры', 'Goal partners')}
            </h1>
          </div>
        </header>
      )}

      {/* 4. AI GROWTH PLANNER HEADER */}
      {currentScreen === 'ai' && (
        <header className="px-6 pt-3 pb-1 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#6B7280]">
              {t('Aqlli bosqichlar', 'Умные шаги', 'Smart Milestones')}
            </p>
            <h1 className="text-[22px] font-bold text-[#111315] tracking-tight">
              {t('AI Rivojlanish Rejasi', 'ИИ План Роста', 'AI Growth Planner')}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openModal('edit-routine', null)}
              className="h-9 px-3.5 rounded-full bg-[#111315] text-white text-xs font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus size={14} />
              <span>{t('Qadam', 'Шаг', 'Step')}</span>
            </button>
          </div>
        </header>
      )}

      {/* 5. GROUPS & CLUBS HEADER */}
      {currentScreen === 'teams' && (
        <header className="px-6 pt-3 pb-1 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCurrentScreen('home')}
              aria-label="Back to Home"
              className="w-9 h-9 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
            >
              <ArrowLeft size={17} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[22px] font-bold text-[#111315] tracking-tight">
              {t('Guruhlar va Klublar', 'Группы и Клубы', 'Groups & Clubs')}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentScreen('analytics')}
              className="h-9 px-3.5 rounded-full ios-glass-button text-xs font-bold text-[#111315]"
            >
              {t('Tahlil', 'Аналитика', 'Analytics')}
            </button>
            <button
              onClick={() => setCurrentScreen('achievements')}
              className="h-9 px-3.5 rounded-full bg-white text-[#111315] text-xs font-bold shadow-xs border border-white"
            >
              {t('30K Challenge', '30Д Челлендж', '30D Challenge')}
            </button>
          </div>
        </header>
      )}

      {/* 6. CHALLENGE DETAILS / TASKS / CREATE / PROJECTS HEADERS */}
      {(currentScreen === 'achievements' ||
        currentScreen === 'calendar' ||
        currentScreen === 'tasks' ||
        currentScreen === 'create' ||
        currentScreen === 'projects') && (
        <header className="px-6 pt-3 pb-1 flex items-center justify-between">
          <button
            onClick={navigateBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
          >
            <ArrowLeft size={17} className="stroke-[2.2]" />
          </button>

          <h1 className="text-[16px] font-bold text-[#111315] tracking-tight">
            {currentScreen === 'achievements' && t('Challenge Tafsilotlari', 'Детали Челленджа', 'Challenge Details')}
            {(currentScreen === 'calendar' || currentScreen === 'tasks') &&
              t('Kunlik Vazifalar va Jadval', 'Задачи и Расписание', 'Daily Tasks & Schedule')}
            {currentScreen === 'create' && t('Yangi Maqsad Yaratish', 'Создать Новую Цель', 'Create New Goal')}
            {currentScreen === 'projects' && t('Umumiy Loyihalar', 'Совместные Проекты', 'Shared Projects')}
          </h1>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openModal('quick-add')}
              aria-label="Add"
              className="w-9 h-9 rounded-full ios-glass-button flex items-center justify-center active:scale-95 transition-all"
            >
              <Plus size={17} className="stroke-[2.2]" />
            </button>
          </div>
        </header>
      )}

      {/* 7. PROFILE HEADER (Clean Title + Edit profile, No PRO) */}
      {currentScreen === 'profile' && (
        <header className="px-5 pt-3 pb-1 flex items-center justify-between">
          <h1 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight">
            {t('Profil', 'Профиль', 'Profile')}
          </h1>

          <button
            type="button"
            onClick={() => openModal('edit-profile')}
            className="text-[13px] font-bold text-[#0EA5E9] hover:opacity-80 transition-opacity"
          >
            {t('Profilni tahrirlash', 'Редактировать', 'Edit profile')}
          </button>
        </header>
      )}
    </div>
  );
};
