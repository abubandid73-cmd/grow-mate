import React from 'react';
import { motion } from 'framer-motion';
import { Target, Settings, Bell, HelpCircle, Info, ChevronRight, Crown, Flame, Zap, Edit3 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ProfileScreen: React.FC = () => {
  const { user, openModal, setCurrentScreen, showToast } = useApp();

  const menuItems = [
    {
      id: 'goals',
      title: 'My Goals',
      subtitle: 'Set and track your goals',
      icon: <Target size={18} className="text-emerald-600" />,
      onClick: () => openModal('all-goals'),
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Customize your app',
      icon: <Settings size={18} className="text-emerald-600" />,
      onClick: () => openModal('settings'),
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'Manage alerts',
      icon: <Bell size={18} className="text-emerald-600" />,
      onClick: () => openModal('notifications'),
    },
    {
      id: 'help',
      title: 'Help & Support',
      subtitle: 'Get help anytime',
      icon: <HelpCircle size={18} className="text-emerald-600" />,
      onClick: () => openModal('help'),
    },
    {
      id: 'about',
      title: 'About Grow Mate',
      subtitle: 'Version 1.0.0',
      icon: <Info size={18} className="text-emerald-600" />,
      onClick: () => openModal('about'),
    },
  ];

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-soft-sm flex flex-col items-center text-center space-y-3">
        {/* Avatar with glowing ring */}
        <div className="relative">
          <div className="w-20 h-20 rounded-full ring-4 ring-emerald-500/80 p-0.5 shadow-md shadow-emerald-500/20">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-full h-full rounded-full object-cover"
            />
          </div>

          <button
            onClick={() => openModal('edit-profile')}
            className="absolute bottom-0 right-0 w-7 h-7 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform"
            aria-label="Edit Profile"
          >
            <Edit3 size={13} />
          </button>
        </div>

        <div>
          <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">{user.name}</h2>
          <p className="text-xs text-slate-400 font-medium">{user.username}</p>
        </div>

        {/* 3 Stats Columns */}
        <div className="w-full grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
          {/* Level */}
          <div
            onClick={() => setCurrentScreen('achievements')}
            className="flex flex-col items-center cursor-pointer hover:bg-slate-50 py-1 rounded-xl transition-colors"
          >
            <div className="flex items-center gap-1 text-amber-500">
              <Crown size={14} />
              <span className="font-extrabold text-slate-900 text-base">{user.level}</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Level</span>
          </div>

          {/* XP */}
          <div
            onClick={() => setCurrentScreen('achievements')}
            className="flex flex-col items-center cursor-pointer hover:bg-slate-50 py-1 rounded-xl transition-colors border-x border-slate-100"
          >
            <div className="flex items-center gap-1 text-emerald-500">
              <Zap size={14} />
              <span className="font-extrabold text-slate-900 text-base">
                {(user.xp / 1000).toFixed(1)}K
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">XP</span>
          </div>

          {/* Day Streak */}
          <div
            onClick={() => setCurrentScreen('analytics')}
            className="flex flex-col items-center cursor-pointer hover:bg-slate-50 py-1 rounded-xl transition-colors"
          >
            <div className="flex items-center gap-1 text-orange-500">
              <Flame size={14} />
              <span className="font-extrabold text-slate-900 text-base">{user.streak}</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Day Streak</span>
          </div>
        </div>
      </div>

      {/* Menu Navigation Items */}
      <div className="space-y-2">
        {menuItems.map((item) => (
          <motion.button
            key={item.id}
            whileTap={{ scale: 0.99 }}
            onClick={item.onClick}
            className="w-full bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm flex items-center justify-between hover:border-emerald-200 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-xs group-hover:text-emerald-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">{item.subtitle}</p>
              </div>
            </div>

            <ChevronRight
              size={18}
              className="text-slate-300 group-hover:text-emerald-500 transition-colors"
            />
          </motion.button>
        ))}
      </div>
    </div>
  );
};
