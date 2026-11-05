import React from 'react';
import { ArrowLeft, Bell, Crown, Bookmark, Plus, Settings, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GrowMateLogo } from '../common/GrowMateLogo';

export const TopBar: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    navigateBack,
    user,
    unreadNotificationCount,
    openModal,
  } = useApp();

  // Screen 1: Home Dashboard Header
  if (currentScreen === 'home') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <GrowMateLogo size="md" />

        <div className="flex items-center gap-2.5">
          {/* Notification Bell */}
          <button
            onClick={() => openModal('notifications')}
            className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={21} className="stroke-[1.8]" />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {/* User Avatar - Clicking takes to Profile */}
          <button
            onClick={() => setCurrentScreen('profile')}
            className="relative rounded-full ring-2 ring-emerald-500 p-0.5 hover:scale-105 active:scale-95 transition-transform"
            aria-label="Profile"
          >
            <img
              src={user.avatar}
              alt={user.name}
              className="w-8 h-8 rounded-full object-cover"
            />
          </button>
        </div>
      </header>
    );
  }

  // Screen 2: AI Assistant Header
  if (currentScreen === 'ai') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30 border-b border-slate-50">
        <div className="flex items-center gap-3">
          <button
            onClick={navigateBack}
            className="p-1 rounded-full text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft size={20} className="stroke-[2.2]" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">AI Assistant</h1>
        </div>

        {/* Pro Badge */}
        <button
          onClick={() => openModal('pro')}
          className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm shadow-emerald-500/20 transition-all"
        >
          <Crown size={13} className="fill-current" />
          <span>Pro</span>
        </button>
      </header>
    );
  }

  // Screen 3: Analytics Header
  if (currentScreen === 'analytics') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Analytics</h1>
        </div>

        <button
          onClick={() => openModal('share-stats')}
          className="p-2 rounded-full text-slate-600 hover:bg-slate-50 transition-colors"
          aria-label="Share or Bookmark Analytics"
        >
          <Bookmark size={20} className="stroke-[1.8] text-emerald-600" />
        </button>
      </header>
    );
  }

  // Screen 4: Achievements Header
  if (currentScreen === 'achievements') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏆</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Achievements</h1>
        </div>

        <button
          onClick={() => setCurrentScreen('profile')}
          className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full hover:bg-emerald-100 transition-colors"
        >
          Level {user.level}
        </button>
      </header>
    );
  }

  // Screen 5: Community Header
  if (currentScreen === 'community') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">👥</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Community</h1>
        </div>

        <button
          onClick={() => openModal('add-community')}
          className="p-1.5 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
          aria-label="Create Community"
        >
          <Plus size={20} className="stroke-[2.5]" />
        </button>
      </header>
    );
  }

  // Screen 6: Calendar Header
  if (currentScreen === 'calendar' || currentScreen === 'tasks') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">📅</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Calendar</h1>
        </div>

        <button
          onClick={() => openModal('settings')}
          className="p-2 rounded-full text-slate-600 hover:bg-slate-50 transition-colors"
          aria-label="Calendar Settings"
        >
          <Settings size={20} className="stroke-[1.8]" />
        </button>
      </header>
    );
  }

  // Screen 7: Projects Header
  if (currentScreen === 'projects') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">📁</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Projects</h1>
        </div>

        <button
          onClick={() => openModal('add-project')}
          className="p-1.5 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
          aria-label="Add Project"
        >
          <Plus size={20} className="stroke-[2.5]" />
        </button>
      </header>
    );
  }

  // Screen 8: Profile Header
  if (currentScreen === 'profile') {
    return (
      <header className="px-5 pt-3 pb-2 flex items-center justify-between bg-white sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="text-xl">👤</span>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Profile</h1>
        </div>

        <button
          onClick={() => openModal('settings')}
          className="p-2 rounded-full text-slate-600 hover:bg-slate-50 transition-colors"
          aria-label="Settings"
        >
          <Settings size={20} className="stroke-[1.8]" />
        </button>
      </header>
    );
  }

  return null;
};
