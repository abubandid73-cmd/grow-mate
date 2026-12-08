import React from 'react';
import { motion } from 'framer-motion';
import { Home, Users, Compass, BarChart2, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';

export const BottomNavigation: React.FC = () => {
  const { isAuthenticated, needsGoalSetup, currentScreen, setCurrentScreen, t } = useApp();

  if (!isAuthenticated || needsGoalSetup || currentScreen === 'onboarding') {
    return null;
  }

  const navItems: {
    id: ScreenType;
    label: string;
    active: boolean;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'home',
      label: t('Asosiy', 'Главная', 'Home'),
      active: currentScreen === 'home' || currentScreen === 'calendar' || currentScreen === 'tasks',
      icon: <Home size={20} className="stroke-[2]" />,
    },
    {
      id: 'discover',
      label: t('Hamroh', 'Партнеры', 'Partners'),
      active: currentScreen === 'discover' || currentScreen === 'community',
      icon: <Users size={20} className="stroke-[2]" />,
    },
    {
      id: 'teams',
      label: t('Guruhlar', 'Группы', 'Groups'),
      active: currentScreen === 'teams' || currentScreen === 'chat',
      icon: <Compass size={20} className="stroke-[2]" />,
    },
    {
      id: 'analytics',
      label: t('Tahlil', 'Прогресс', 'Progress'),
      active: currentScreen === 'analytics' || currentScreen === 'achievements',
      icon: <BarChart2 size={20} className="stroke-[2]" />,
    },
    {
      id: 'profile',
      label: t('Profil', 'Профиль', 'Profile'),
      active: currentScreen === 'profile',
      icon: <User size={20} className="stroke-[2]" />,
    },
  ];

  return (
    <div className="shrink-0 z-40 pointer-events-auto">
      <nav aria-label="Bottom Navigation" className="gm-floating-nav px-3 py-2">
        <div className="max-w-md mx-auto flex items-center justify-between gap-1">
          {navItems.map((item) => (
            <motion.button
              key={item.id}
              whileTap={{ scale: 0.94 }}
              onClick={() => setCurrentScreen(item.id)}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-all duration-200 ${
                item.active
                  ? 'bg-[var(--gm-lavender-soft)] text-[var(--gm-text)] font-bold'
                  : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
              }`}
            >
              <span>{item.icon}</span>
              <span className="text-[10px] tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </motion.button>
          ))}
        </div>
      </nav>
    </div>
  );
};
