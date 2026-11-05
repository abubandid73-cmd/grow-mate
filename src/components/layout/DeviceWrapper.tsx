import React, { useState } from 'react';
import { Smartphone, LayoutGrid, Monitor, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';
import { TopBar } from '../navigation/TopBar';
import { BottomNavigation } from '../navigation/BottomNavigation';
import { HomeScreen } from '../../screens/HomeScreen';
import { AiAssistantScreen } from '../../screens/AiAssistantScreen';
import { AnalyticsScreen } from '../../screens/AnalyticsScreen';
import { AchievementsScreen } from '../../screens/AchievementsScreen';
import { CommunityScreen } from '../../screens/CommunityScreen';
import { CalendarScreen } from '../../screens/CalendarScreen';
import { ProjectsScreen } from '../../screens/ProjectsScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';

type ViewMode = 'phone' | 'full' | 'gallery';

export const DeviceWrapper: React.FC = () => {
  const { currentScreen, setCurrentScreen, triggerConfetti, resetAllData } = useApp();
  const [viewMode, setViewMode] = useState<ViewMode>('phone');

  const renderScreen = (screen: ScreenType) => {
    switch (screen) {
      case 'home':
        return <HomeScreen />;
      case 'ai':
        return <AiAssistantScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'achievements':
        return <AchievementsScreen />;
      case 'community':
        return <CommunityScreen />;
      case 'calendar':
      case 'tasks':
        return <CalendarScreen />;
      case 'projects':
        return <ProjectsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const screenList: { id: ScreenType; label: string; icon: string }[] = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'ai', label: 'AI Assistant', icon: '🤖' },
    { id: 'analytics', label: 'Analytics', icon: '📈' },
    { id: 'achievements', label: 'Achievements', icon: '🏆' },
    { id: 'community', label: 'Community', icon: '👥' },
    { id: 'calendar', label: 'Calendar', icon: '📅' },
    { id: 'projects', label: 'Projects', icon: '📁' },
    { id: 'profile', label: 'Profile', icon: '👤' },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans select-none">
      {/* Top Showcase Toolbar */}
      <nav className="h-14 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-4 flex items-center justify-between shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-extrabold text-sm tracking-tight text-white">
              Grow Mate <span className="text-emerald-400 font-normal text-xs">v1.0.0</span>
            </span>
          </div>

          {/* Quick Screen Pill Selectors */}
          <div className="hidden md:flex items-center gap-1 bg-slate-900 border border-slate-800 p-0.5 rounded-full ml-2">
            {screenList.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setCurrentScreen(s.id);
                  if (viewMode === 'gallery') setViewMode('phone');
                }}
                className={`text-xs px-2.5 py-1 rounded-full font-medium transition-all flex items-center gap-1 ${
                  currentScreen === s.id && viewMode !== 'gallery'
                    ? 'bg-emerald-500 text-white font-bold shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{s.icon}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* View Mode Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Action Tools */}
          <button
            onClick={triggerConfetti}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-400 hover:bg-slate-800 transition-colors"
            title="Trigger Confetti"
          >
            <Sparkles size={16} />
          </button>

          <button
            onClick={resetAllData}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Reset Seed Data"
          >
            <RotateCcw size={16} />
          </button>

          {/* Mode Switcher */}
          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center gap-1">
            <button
              onClick={() => setViewMode('phone')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'phone' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="iPhone 16 Pro Viewport"
            >
              <Smartphone size={16} />
            </button>
            <button
              onClick={() => setViewMode('gallery')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'gallery' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="8-Screens Reference Gallery"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('full')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'full' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Responsive Viewport"
            >
              <Monitor size={16} />
            </button>
          </div>
        </div>
      </nav>

      {/* Main View Area */}
      <main className="flex-1 flex items-center justify-center p-2 sm:p-6 overflow-x-auto">
        {/* VIEW MODE 1: PHONE FRAME (Default iPhone 16 Pro mockup) */}
        {viewMode === 'phone' && (
          <div className="relative w-full max-w-[390px] h-[844px] max-h-[92vh] bg-white rounded-[48px] shadow-[0_25px_70px_rgba(0,0,0,0.65)] ring-[10px] ring-slate-800/90 ring-offset-2 ring-offset-slate-950 flex flex-col overflow-hidden text-slate-900">
            {/* iOS Status Bar */}
            <div className="h-10 pt-2 px-7 flex items-center justify-between bg-white text-slate-900 shrink-0 z-40 select-none">
              <span className="text-[14px] font-bold tracking-tight">9:41</span>

              {/* Dynamic Island Pill */}
              <div className="w-24 h-5 bg-black rounded-full flex items-center justify-end px-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>

              {/* Status Icons */}
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[11px] font-semibold">5G</span>
                <div className="w-5 h-2.5 border border-slate-900 rounded-xs p-0.5 flex items-center">
                  <div className="w-full h-full bg-slate-900 rounded-2xs" />
                </div>
              </div>
            </div>

            {/* App Header */}
            <TopBar />

            {/* Scrollable Screen Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar bg-white">
              {renderScreen(currentScreen)}
            </div>

            {/* Bottom Nav Bar */}
            <BottomNavigation />

            {/* iOS Home Indicator Bar */}
            <div className="h-4 bg-white flex items-center justify-center shrink-0 z-40">
              <div className="w-32 h-1 bg-slate-300 rounded-full" />
            </div>
          </div>
        )}

        {/* VIEW MODE 2: RESPONSIVE / FULL SCREEN */}
        {viewMode === 'full' && (
          <div className="w-full max-w-2xl min-h-[820px] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 border border-slate-800/40">
            <TopBar />
            <div className="flex-1 overflow-y-auto p-2 bg-white">
              {renderScreen(currentScreen)}
            </div>
            <BottomNavigation />
          </div>
        )}

        {/* VIEW MODE 3: 8-SCREEN GALLERY (Side-by-side exact match to reference image!) */}
        {viewMode === 'gallery' && (
          <div className="w-full max-w-7xl py-4">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Grow Mate — Complete 8 Screens Showcase
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Pixel-accurate reconstruction of the reference design. Click any screen to interact directly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {screenList.map((screen) => (
                <div
                  key={screen.id}
                  onClick={() => {
                    setCurrentScreen(screen.id);
                    setViewMode('phone');
                  }}
                  className={`relative bg-white rounded-[36px] ring-4 cursor-pointer overflow-hidden shadow-2xl transition-all duration-300 hover:scale-[1.02] text-slate-900 flex flex-col h-[680px] ${
                    currentScreen === screen.id
                      ? 'ring-emerald-500 shadow-emerald-500/20'
                      : 'ring-slate-800 hover:ring-slate-700'
                  }`}
                >
                  {/* Miniature Status Bar */}
                  <div className="h-8 pt-1 px-5 flex items-center justify-between bg-white text-slate-900 shrink-0 select-none text-xs">
                    <span className="font-bold text-[12px]">9:41</span>
                    <div className="w-16 h-3.5 bg-black rounded-full" />
                    <span className="text-[10px]">100%</span>
                  </div>

                  {/* Header */}
                  <div className="pointer-events-none">
                    <TopBar />
                  </div>

                  {/* Content Container */}
                  <div className="flex-1 overflow-y-auto no-scrollbar pointer-events-none p-1">
                    {renderScreen(screen.id)}
                  </div>

                  {/* Bottom Bar */}
                  <div className="pointer-events-none">
                    <BottomNavigation />
                  </div>

                  {/* Indicator */}
                  <div className="h-3 bg-white flex items-center justify-center shrink-0">
                    <div className="w-24 h-0.5 bg-slate-300 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
