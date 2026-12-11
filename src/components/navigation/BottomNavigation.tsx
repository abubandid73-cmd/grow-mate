import React from 'react';
import { motion } from 'framer-motion';
import { Home, MessageSquare, Plus, Users, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';

const HIDDEN_ON: ScreenType[] = ['chat', 'ai', 'aicoach', 'checkin', 'premium', 'matches', 'onboarding'];

export const BottomNavigation: React.FC = () => {
  const { isAuthenticated, needsGoalSetup, currentScreen, setCurrentScreen, setActiveThreadId, t } = useApp();

  if (!isAuthenticated || needsGoalSetup || HIDDEN_ON.includes(currentScreen)) {
    return null;
  }

  const items: { id: ScreenType; label: string; icon: React.ReactNode; match: ScreenType[] }[] = [
    { id: 'home', label: t('Bosh', 'Главная', 'Home'), icon: <Home size={24} />, match: ['home'] },
    {
      id: 'discover',
      label: t('Jamiyat', 'Сообщество', 'Community'),
      icon: <Users size={24} />,
      match: ['discover', 'teams', 'community'],
    },
    { id: 'chat', label: t('Chat', 'Чат', 'Chat'), icon: <MessageSquare size={24} />, match: ['chat'] },
    { id: 'profile', label: t('Profil', 'Профиль', 'Profile'), icon: <User size={24} />, match: ['profile'] },
  ];

  const renderItem = (item: (typeof items)[number]) => {
    const active = item.match.includes(currentScreen);
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          if (item.id === 'chat') setActiveThreadId('');
          setCurrentScreen(item.id);
        }}
        aria-current={active ? 'page' : undefined}
        className={`flex-1 h-[72px] rounded-full flex flex-col items-center justify-center gap-1 transition-colors ${
          active ? 'bg-surface-3 text-ink' : 'text-muted'
        }`}
      >
        {item.icon}
        <span className="text-[13px] font-semibold">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="absolute inset-x-0 bottom-0 z-40 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label={t('Asosiy menyu', 'Главное меню', 'Main navigation')}
        className="gm-nav pointer-events-auto rounded-full p-1.5 flex items-center gap-1"
      >
        {items.slice(0, 2).map(renderItem)}
        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={() => setCurrentScreen('checkin')}
          aria-label="Check-in"
          className="w-[76px] h-[76px] shrink-0 mx-1 rounded-full gm-pill-accent flex items-center justify-center"
        >
          <Plus size={34} strokeWidth={2.2} />
        </motion.button>
        {items.slice(2).map(renderItem)}
      </nav>
    </div>
  );
};
