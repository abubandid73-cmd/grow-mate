import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Trophy, BookOpen, ShieldCheck, Sun, Users, Gift, Lock, Award, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HexBadge } from '../components/common/HexBadge';
import { AchievementBadge } from '../types';

export const AchievementsScreen: React.FC = () => {
  const { user, badges, setSelectedBadge, openModal, triggerConfetti } = useApp();
  const [activeTab, setActiveTab] = useState<'badges' | 'rewards' | 'stats'>('badges');

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case 'flame':
        return <Flame className="text-orange-500" size={24} />;
      case 'trophy':
        return <Trophy className="text-amber-500" size={24} />;
      case 'book':
        return <BookOpen className="text-blue-500" size={24} />;
      case 'shield-check':
        return <ShieldCheck className="text-emerald-500" size={24} />;
      case 'sun':
        return <Sun className="text-amber-400" size={24} />;
      case 'users':
        return <Users className="text-cyan-500" size={24} />;
      case 'award':
        return <Award className="text-purple-500" size={24} />;
      default:
        return <Sparkles className="text-emerald-500" size={24} />;
    }
  };

  const getBadgeBg = (iconName: string) => {
    switch (iconName) {
      case 'flame':
        return 'bg-orange-50';
      case 'trophy':
        return 'bg-amber-50';
      case 'book':
        return 'bg-blue-50';
      case 'shield-check':
        return 'bg-emerald-50';
      case 'sun':
        return 'bg-amber-50/70';
      case 'users':
        return 'bg-cyan-50';
      default:
        return 'bg-slate-50';
    }
  };

  const filteredBadges = badges.filter((b) => {
    if (activeTab === 'badges') return b.category === 'badges';
    if (activeTab === 'rewards') return b.category === 'rewards' || b.id === 'b-7';
    return true;
  });

  const handleBadgeClick = (badge: AchievementBadge) => {
    setSelectedBadge(badge);
    openModal('badge-detail', badge);
  };

  const xpPercent = Math.round((user.xp / user.nextLevelXp) * 100);

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Hexagonal Hero Badge Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-soft-sm flex items-center gap-4">
        <div
          onClick={() => {
            triggerConfetti();
          }}
          className="shrink-0 cursor-pointer"
        >
          <HexBadge level={user.level} size={88} />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Level {user.level}
            </h2>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {xpPercent}%
            </span>
          </div>

          <p className="text-xs font-semibold text-slate-400">
            {user.xp.toLocaleString()} / {user.nextLevelXp.toLocaleString()} XP
          </p>

          {/* XP Progress Bar */}
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${xpPercent}%` }}
              transition={{ duration: 0.9 }}
            />
          </div>
        </div>
      </div>

      {/* Segmented Filter Pills */}
      <div className="bg-slate-100 p-1 rounded-2xl flex items-center justify-between">
        {(['badges', 'rewards', 'stats'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all capitalize ${
              activeTab === tab
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Badges Grid (6 in reference) */}
      <div className="grid grid-cols-3 gap-2.5">
        {filteredBadges.map((badge) => (
          <motion.div
            key={badge.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleBadgeClick(badge)}
            className={`bg-white rounded-2xl p-3 border border-slate-100 shadow-soft-sm flex flex-col items-center text-center cursor-pointer hover:border-emerald-200 transition-all ${
              !badge.isUnlocked ? 'opacity-50 grayscale' : ''
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl ${getBadgeBg(
                badge.icon
              )} flex items-center justify-center mb-2 shrink-0 relative`}
            >
              {getBadgeIcon(badge.icon)}
              {!badge.isUnlocked && (
                <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px] rounded-2xl flex items-center justify-center">
                  <Lock size={14} className="text-white" />
                </div>
              )}
            </div>

            <h3 className="font-bold text-slate-900 text-xs leading-tight line-clamp-1">
              {badge.title}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5 line-clamp-1">
              {badge.subtitle}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Next Achievement Card */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm space-y-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-emerald-600 font-bold text-xs">⭐ Next Achievement</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Gift size={22} />
          </div>

          <div className="flex-1 space-y-1.5">
            <p className="text-xs text-slate-600 font-medium leading-snug">
              Complete <span className="font-bold text-slate-900">10 more tasks</span> to unlock{' '}
              <span className="text-emerald-700 font-semibold">Task Master</span> badge.
            </p>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-emerald-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: '80%' }}
                  transition={{ duration: 0.8 }}
                />
              </div>
              <span className="text-[11px] font-bold text-slate-700 shrink-0">80%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
