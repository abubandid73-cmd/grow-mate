import React from 'react';
import { motion } from 'framer-motion';
import { Home, MessageSquare, Plus, Users, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';
import { LiquidBar, LiquidItem } from '../ui/LiquidBar';

const HIDDEN_ON: ScreenType[] = ['ai', 'aicoach', 'checkin', 'create', 'matches', 'onboarding'];

export const BottomNavigation: React.FC = () => {
  const { isAuthenticated, needsGoalSetup, currentScreen, setCurrentScreen, activeThreadId, setActiveThreadId, unreadChatCount, t } = useApp();

  // The chat list keeps the menu; an open conversation takes the whole screen.
  const inConversation = currentScreen === 'chat' && Boolean(activeThreadId);
  if (!isAuthenticated || needsGoalSetup || HIDDEN_ON.includes(currentScreen) || inConversation) {
    return null;
  }

  const chatIcon = (
    <span className="relative">
      <MessageSquare size={23} />
      {unreadChatCount > 0 && (
        <span className="absolute -top-1 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white text-[11px] font-bold flex items-center justify-center tabular">
          {unreadChatCount}
        </span>
      )}
    </span>
  );
  const items: LiquidItem<ScreenType>[] = [
    { id: 'home', label: t('Bosh', 'Главная', 'Home'), node: <Home size={23} /> },
    { id: 'discover', label: t('Jamiyat', 'Сообщество', 'Community'), node: <Users size={23} /> },
    {
      id: 'checkin',
      label: 'Check-in',
      width: 66,
      node: (
        <span className="w-[54px] h-[54px] rounded-full gm-pill-accent flex items-center justify-center">
          <Plus size={27} strokeWidth={2.4} />
        </span>
      ),
    },
    { id: 'chat', label: t('Chat', 'Чат', 'Chat'), node: chatIcon },
    { id: 'profile', label: t('Profil', 'Профиль', 'Profile'), node: <User size={23} /> },
  ];
  const page: ScreenType = currentScreen === 'teams' ? 'discover' : currentScreen;

  return (
    <motion.div
      initial={{ y: 90 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-x-0 bottom-0 z-40 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <nav aria-label={t('Asosiy menyu', 'Главное меню', 'Main navigation')} className="gm-nav-bar pointer-events-auto max-w-[340px] mx-auto">
        <LiquidBar
          items={items}
          value={page}
          height={66}
          onSelect={(id) => {
            if (id === 'chat') setActiveThreadId('');
            setCurrentScreen(id);
          }}
        />
      </nav>
    </motion.div>
  );
};
