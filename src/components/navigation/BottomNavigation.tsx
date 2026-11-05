import React from 'react';
import { Home, Search, Folder, CheckSquare, User, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';

export const BottomNavigation: React.FC = () => {
  const { currentScreen, setCurrentScreen, openModal } = useApp();

  const isTabActive = (tab: string) => {
    if (tab === 'home' && currentScreen === 'home') return true;
    if (tab === 'search' && (currentScreen === 'ai' || currentScreen === 'analytics')) return true;
    if (tab === 'projects' && currentScreen === 'projects') return true;
    if (tab === 'tasks' && (currentScreen === 'calendar' || currentScreen === 'tasks')) return true;
    if (tab === 'profile' && currentScreen === 'profile') return true;
    return false;
  };

  return (
    <div className="sticky bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] px-3 py-2">
      <div className="max-w-md mx-auto flex items-center justify-between relative">
        {/* Tab 1: Home */}
        <button
          onClick={() => setCurrentScreen('home')}
          className={`flex flex-col items-center justify-center w-14 py-1 transition-all ${
            currentScreen === 'home'
              ? 'text-emerald-600 font-semibold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="Home"
        >
          <Home
            size={22}
            className={`transition-transform duration-200 ${
              currentScreen === 'home' ? 'scale-110 stroke-[2.5]' : 'stroke-[1.8]'
            }`}
          />
          <span className="text-[11px] mt-1 font-medium tracking-tight">Home</span>
        </button>

        {/* Tab 2: AI / Search */}
        <button
          onClick={() => setCurrentScreen('ai')}
          className={`flex flex-col items-center justify-center w-14 py-1 transition-all ${
            currentScreen === 'ai'
              ? 'text-emerald-600 font-semibold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="AI Search"
        >
          <Search
            size={22}
            className={`transition-transform duration-200 ${
              currentScreen === 'ai' ? 'scale-110 stroke-[2.5]' : 'stroke-[1.8]'
            }`}
          />
          <span className="text-[11px] mt-1 font-medium tracking-tight">Search</span>
        </button>

        {/* Center Floating (+) Action Button */}
        <div className="relative -top-5 flex flex-col items-center">
          <button
            onClick={() => openModal('quick-add')}
            className="w-13 h-13 w-[52px] h-[52px] rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-green-400 text-white flex items-center justify-center shadow-lg shadow-emerald-500/35 hover:shadow-emerald-500/50 hover:scale-105 active:scale-95 transition-all duration-200 border-[3.5px] border-white"
            aria-label="Add item"
          >
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              stroke="currentColor"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>

        {/* Tab 4: Projects */}
        <button
          onClick={() => setCurrentScreen('projects')}
          className={`flex flex-col items-center justify-center w-14 py-1 transition-all ${
            currentScreen === 'projects'
              ? 'text-emerald-600 font-semibold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="Projects"
        >
          <Folder
            size={22}
            className={`transition-transform duration-200 ${
              currentScreen === 'projects' ? 'scale-110 stroke-[2.5]' : 'stroke-[1.8]'
            }`}
          />
          <span className="text-[11px] mt-1 font-medium tracking-tight">Projects</span>
        </button>

        {/* Tab 5: Tasks / Calendar / Profile */}
        <button
          onClick={() => {
            // If on profile, toggle or go to calendar; if on calendar, go to profile
            if (currentScreen === 'profile') {
              setCurrentScreen('calendar');
            } else {
              setCurrentScreen('calendar');
            }
          }}
          className={`flex flex-col items-center justify-center w-14 py-1 transition-all ${
            currentScreen === 'calendar' || currentScreen === 'tasks'
              ? 'text-emerald-600 font-semibold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="Tasks & Calendar"
        >
          <CheckSquare
            size={22}
            className={`transition-transform duration-200 ${
              currentScreen === 'calendar' || currentScreen === 'tasks'
                ? 'scale-110 stroke-[2.5]'
                : 'stroke-[1.8]'
            }`}
          />
          <span className="text-[11px] mt-1 font-medium tracking-tight">Tasks</span>
        </button>
      </div>
    </div>
  );
};
