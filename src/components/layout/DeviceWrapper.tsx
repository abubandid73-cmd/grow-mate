import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Smartphone, LayoutGrid, Monitor, RotateCcw, Sparkles, Palette, Sun, Moon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType, WallpaperType } from '../../types';
import { TopBar } from '../navigation/TopBar';
import { BottomNavigation } from '../navigation/BottomNavigation';
import { HomeScreen } from '../../screens/HomeScreen';
import { DiscoverScreen } from '../../screens/DiscoverScreen';
import { CreateGoalScreen } from '../../screens/CreateGoalScreen';
import { AiAssistantScreen } from '../../screens/AiAssistantScreen';
import { TeamsScreen } from '../../screens/TeamsScreen';
import { ChatScreen } from '../../screens/ChatScreen';
import { AnalyticsScreen } from '../../screens/AnalyticsScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';
import { OnboardingScreen } from '../../screens/OnboardingScreen';
import { GoalOnboardingQuiz } from '../../screens/GoalOnboardingQuiz';
import { AchievementsScreen } from '../../screens/AchievementsScreen';
import { CalendarScreen } from '../../screens/CalendarScreen';
import { ProjectsScreen } from '../../screens/ProjectsScreen';

type ViewMode = 'phone' | 'full' | 'gallery';

export const DeviceWrapper: React.FC = () => {
  const {
    isAuthenticated,
    needsGoalSetup,
    currentScreen,
    setCurrentScreen,
    triggerConfetti,
    resetAllData,
    wallpaper,
    setWallpaper,
    themeMode,
    toggleThemeMode,
    isDynamicIslandExpanded,
    toggleDynamicIsland,
    showToast,
  } = useApp();

  const [viewMode, setViewMode] = useState<ViewMode>('phone');
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 640 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
      : false
  );

  React.useEffect(() => {
    const onResize = () => {
      const mobile =
        window.innerWidth < 640 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      setIsMobileDevice(mobile);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const getWallpaperClass = (wp: WallpaperType) => {
    switch (wp) {
      case 'aurora':
        return 'wallpaper-aurora';
      case 'sunset':
        return 'wallpaper-sunset';
      case 'crystal':
        return 'wallpaper-crystal';
      case 'ios18':
      default:
        return 'wallpaper-ios18';
    }
  };

  const renderScreen = (screen: ScreenType) => {
    // Authentication Gate: Unauthenticated users always land on the Login/Registration screen first
    if (!isAuthenticated) {
      return <OnboardingScreen />;
    }
    if (needsGoalSetup) {
      return <GoalOnboardingQuiz />;
    }
    switch (screen) {
      case 'home':
        return <HomeScreen />;
      case 'discover':
      case 'community':
        return <DiscoverScreen />;
      case 'create':
        return <CreateGoalScreen />;
      case 'ai':
        return <AiAssistantScreen />;
      case 'teams':
        return <TeamsScreen />;
      case 'chat':
        return <ChatScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'achievements':
        return <AchievementsScreen />;
      case 'calendar':
      case 'tasks':
        return <CalendarScreen />;
      case 'projects':
        return <ProjectsScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const screenList: { id: ScreenType; label: string; icon: string }[] = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'discover', label: 'Discover & Match', icon: '🧭' },
    { id: 'create', label: 'Maqsad Yaratish', icon: '➕' },
    { id: 'ai', label: 'AI Planner', icon: '✨' },
    { id: 'teams', label: 'Partner & Teams', icon: '🤝' },
    { id: 'chat', label: 'Chat', icon: '💬' },
    { id: 'analytics', label: 'Progress', icon: '📈' },
    { id: 'profile', label: 'Profile & Streak', icon: '👤' },
    { id: 'onboarding', label: 'Onboarding', icon: '🚀' },
  ];

  const wallpaperList: { id: WallpaperType; label: string; dotColor: string }[] = [
    { id: 'ios18', label: 'iOS 18', dotColor: 'bg-[#4778F5]' },
    { id: 'aurora', label: 'Aurora', dotColor: 'bg-[#28A879]' },
    { id: 'sunset', label: 'Sunset', dotColor: 'bg-[#EBAA45]' },
    { id: 'crystal', label: 'Minimal', dotColor: 'bg-slate-300' },
  ];

  const themeClass = themeMode === 'dark' ? 'dark-mode' : '';

  if (isMobileDevice) {
    return (
      <div
        className={`h-screen w-full overflow-hidden flex flex-col text-[#111827] select-none transition-colors duration-300 ${getWallpaperClass(
          wallpaper
        )} ${themeClass}`}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          <TopBar />
          {renderScreen(currentScreen)}
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* Top Showcase Toolbar */}
      <nav className="h-14 bg-slate-900/85 backdrop-blur-xl border-b border-slate-800/80 px-4 flex items-center justify-between shrink-0 sticky top-0 z-50 gap-2">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 shrink-0">
            <img src="/logo.png" alt="Grow Mate" className="w-7 h-7 rounded-lg object-cover" />
            <span className="font-extrabold text-sm tracking-tight text-white flex items-center gap-1.5">
              <span>Grow Mate</span>
              <span className="bg-[#14C4B5]/20 text-[#22E58A] border border-[#14C4B5]/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </span>
          </div>

          {/* Quick Screen Pill Selectors */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-950/60 border border-slate-800 p-0.5 rounded-full ml-1">
            {screenList.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setCurrentScreen(s.id);
                  if (viewMode === 'gallery') setViewMode('phone');
                }}
                className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition-all flex items-center gap-1 whitespace-nowrap ${currentScreen === s.id && viewMode !== 'gallery'
                  ? 'bg-[#4778F5] text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                <span>{s.icon}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* View Mode & Wallpaper Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1 bg-slate-950/60 border border-slate-800 p-0.5 rounded-full px-1.5">
            <Palette size={13} className="text-slate-400 ml-1 mr-0.5" />
            {wallpaperList.map((wp) => (
              <button
                key={wp.id}
                onClick={() => {
                  setWallpaper(wp.id);
                  showToast(`${wp.label} fon o'rnatildi`);
                }}
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium transition-all flex items-center gap-1 ${wallpaper === wp.id
                  ? 'bg-[#4778F5]/25 text-white font-bold border border-[#4778F5]/40'
                  : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${wp.dotColor}`} />
                <span>{wp.label}</span>
              </button>
            ))}
          </div>

          <button
            onClick={toggleThemeMode}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-xs font-bold"
            title="Toggle Light / Dark Mode"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun size={14} className="text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon size={14} className="text-[#14C4B5]" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            onClick={triggerConfetti}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-400 hover:bg-slate-800 transition-colors"
            title="Confetti"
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

          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center gap-1">
            <button
              onClick={() => setViewMode('phone')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'phone'
                ? 'bg-[#4778F5] text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
                }`}
              title="iPhone 16 Pro Viewport"
            >
              <Smartphone size={16} />
            </button>
            <button
              onClick={() => setViewMode('gallery')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'gallery'
                ? 'bg-[#4778F5] text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
                }`}
              title="All Screens Gallery"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('full')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'full'
                ? 'bg-[#4778F5] text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
                }`}
              title="Responsive Viewport"
            >
              <Monitor size={16} />
            </button>
          </div>
        </div>
      </nav>

      {/* Main View Area */}
      <main className="flex-1 flex items-center justify-center p-2 sm:p-5 overflow-x-auto">
        {/* VIEW MODE 1: IPHONE 16 PRO MOCKUP */}
        {viewMode === 'phone' && (
          <div className="relative">
            {/* Hardware Side Buttons */}
            <div className="absolute -left-[5px] top-28 w-[5px] h-9 bg-slate-700/80 rounded-l-md" />
            <div className="absolute -left-[5px] top-44 w-[5px] h-14 bg-slate-700/80 rounded-l-md" />
            <div className="absolute -left-[5px] top-62 w-[5px] h-14 bg-slate-700/80 rounded-l-md" />
            <div className="absolute -right-[5px] top-40 w-[5px] h-20 bg-slate-700/80 rounded-r-md" />

            {/* Titanium Frame */}
            <div className="relative w-full max-w-[394px] h-[852px] max-h-[92vh] p-[10px] rounded-[54px] bg-gradient-to-b from-[#3a3b40] via-[#242529] to-[#18191c] shadow-[0_25px_80px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.3)] ring-1 ring-white/10 flex flex-col">
              <div
                className={`relative w-full h-full rounded-[44px] overflow-hidden flex flex-col text-[#17191F] transition-colors duration-300 ${getWallpaperClass(
                  wallpaper
                )} ${themeClass}`}
              >
                {/* iOS Status Bar */}
                <div className="h-11 pt-2 px-6 flex items-center justify-between shrink-0 z-50 select-none text-[#17191F]">
                  <span className="text-[14px] font-bold tracking-tight">9:41</span>

                  {/* Interactive Dynamic Island */}
                  <motion.div
                    layout
                    onClick={toggleDynamicIsland}
                    className={`bg-black text-white cursor-pointer transition-all duration-300 shadow-lg ring-1 ring-white/10 flex items-center overflow-hidden ${isDynamicIslandExpanded
                      ? 'w-64 h-11 rounded-[22px] px-3 justify-between'
                      : 'w-24 h-6 rounded-full px-2 justify-between'
                      }`}
                    title="Dynamic Island Live Activity"
                  >
                    {isDynamicIslandExpanded ? (
                      <div className="w-full flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#4778F5]/30 border border-[#4778F5]/40 flex items-center justify-center text-xs">
                            🤝
                          </div>
                          <div className="text-left">
                            <p className="text-[10px] font-bold leading-tight">
                              IELTS 7.5+ Jamoasi
                            </p>
                            <p className="text-[9px] text-[#85AAFF] font-semibold">
                              Anvarbek va Madina onlayn
                            </p>
                          </div>
                        </div>
                        <span className="w-2 h-2 rounded-full bg-[#28A879] animate-pulse" />
                      </div>
                    ) : (
                      <>
                        <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700/60" />
                        <span className="w-2 h-2 rounded-full bg-[#28A879] animate-pulse" />
                      </>
                    )}
                  </motion.div>

                  {/* Status Icons */}
                  <div className="flex items-center gap-1.5 text-xs text-[#17191F]">
                    <span className="text-[11px] font-bold">5G</span>
                    <div className="w-5 h-2.5 border border-[#17191F] rounded-xs p-0.5 flex items-center relative">
                      <div className="w-[85%] h-full bg-[#17191F] rounded-2xs" />
                    </div>
                  </div>
                </div>

                {/* Scrollable Screen Content (TopBar scrolls naturally with content) */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
                  <TopBar />
                  {renderScreen(currentScreen)}
                </div>

                {/* Bottom Navigation */}
                <BottomNavigation />

                {/* iOS Home Indicator */}
                <div
                  onClick={() => setCurrentScreen('home')}
                  className="h-4 flex items-center justify-center shrink-0 z-40 cursor-pointer"
                  title="Bosh sahifaga qaytish"
                >
                  <div className="w-32 h-1 bg-black/35 rounded-full hover:bg-black/60 transition-colors" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW MODE 2: RESPONSIVE / FULL SCREEN */}
        {viewMode === 'full' && (
          <div
            className={`w-full max-w-2xl min-h-[820px] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[#17191F] border border-slate-800/40 ${getWallpaperClass(
              wallpaper
            )} ${themeClass}`}
          >
            <TopBar />
            <div className="flex-1 overflow-y-auto p-2 no-scrollbar">
              {renderScreen(currentScreen)}
            </div>
            <BottomNavigation />
          </div>
        )}

        {/* VIEW MODE 3: COMPLETE SCREENS GALLERY */}
        {viewMode === 'gallery' && (
          <div className="w-full max-w-7xl py-3">
            <div className="text-center mb-5">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Grow Mate — Complete UI/UX Specification 1.0 Gallery
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Find Your People. Build Your Future. Istalgan ekranni bosib interaktiv sinab ko'ring.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {screenList.slice(0, 8).map((screen) => (
                <div
                  key={screen.id}
                  onClick={() => {
                    setCurrentScreen(screen.id);
                    setViewMode('phone');
                  }}
                  className={`relative rounded-[36px] p-2 ring-2 cursor-pointer overflow-hidden shadow-2xl transition-all duration-300 hover:scale-[1.01] text-[#17191F] flex flex-col h-[690px] bg-slate-900 ${currentScreen === screen.id
                    ? 'ring-[#4778F5]'
                    : 'ring-slate-800 hover:ring-slate-700'
                    }`}
                >
                  <div
                    className={`relative w-full h-full rounded-[28px] overflow-hidden flex flex-col ${getWallpaperClass(
                      wallpaper
                    )} ${themeClass}`}
                  >
                    <div className="h-7 pt-1 px-4 flex items-center justify-between text-[#17191F] shrink-0 text-[11px] font-bold">
                      <span>9:41</span>
                      <span className="text-[10px] text-[#4778F5]">{screen.label}</span>
                      <span>5G</span>
                    </div>
                    <div className="flex-1 overflow-y-auto no-scrollbar pointer-events-none p-1">
                      {renderScreen(screen.id)}
                    </div>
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
