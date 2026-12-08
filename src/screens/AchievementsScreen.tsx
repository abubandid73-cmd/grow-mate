import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Calendar,
  TrendingUp,
  Award,
  Crown,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AchievementsScreen: React.FC = () => {
  const {
    user,
    activePartner,
    badges,
    setSelectedBadge,
    openModal,
    showToast,
    triggerConfetti,
    setCurrentScreen,
    t,
  } = useApp();
  const [joinedChallenge, setJoinedChallenge] = useState(false);

  return (
    <div className="pb-24 px-6 pt-3 space-y-5 max-w-md mx-auto">
      {/* 1. STACKED GLASSMORPHIC CHALLENGE HERO CARDS */}
      <div className="relative pt-10">
        <div className="mx-8 h-12 rounded-t-[24px] bg-white/25 backdrop-blur-md border border-white/60 -mb-8 relative z-0" />
        <div className="mx-4 h-12 rounded-t-[26px] bg-white/40 backdrop-blur-md border border-white/75 -mb-7 relative z-10" />

        <div className="zenvest-hero-card p-5 space-y-4 relative z-20">
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#111315] text-white flex items-center justify-center">
                <Sparkles size={14} />
              </div>
              <span className="text-sm font-extrabold text-[#111315]">
                Grow Mate
              </span>
            </div>

            <span className="px-3 py-1 rounded-full bg-white/90 text-[#111315] text-[10px] font-extrabold shadow-2xs">
              {t('30 Kunlik Challenge', '30-Дневный Челлендж', '30 Days Challenge')}
            </span>
          </div>

          <div className="relative z-10 pt-2">
            <p className="text-[11px] font-medium text-[#6B7280]">
              {t('Asosiy Intizom Klubi', 'Главный Клуб Дисциплины', 'Featured Accountability Club')}
            </p>
            <h2 className="text-[22px] font-bold text-[#111315] tracking-tight leading-snug mt-0.5">
              {t(
                'Yaxshi Odatlar Klubi — 30 Kunlik Challenge',
                'Клуб Лучших Привычек — 30 Дней',
                'Better Habits Club — 30 Days Challenge'
              )}
            </h2>
          </div>

          <div className="relative z-10 flex items-center justify-between pt-2">
            <div>
              <p className="text-[10px] font-medium text-[#6B7280]">
                {t('Kunlik Majburiyat', 'Ежедневная норма', 'Daily Commitment')}
              </p>
              <p className="text-xs font-bold text-[#111315]">
                •••• {t('30 Daqiqa / Kun', '30 Мин / День', '30 Min / Day')}
              </p>
            </div>
            <span className="text-sm font-extrabold text-[#111315] tracking-wider">
              {t('DARAJA', 'УРОВЕНЬ', 'LEVEL')} {user.level}.0+
            </span>
          </div>
        </div>
      </div>

      {/* 2. 3 CIRCULAR / GLASS METRIC PILLS */}
      <div className="grid grid-cols-3 gap-3 pt-1">
        {[
          {
            icon: <Users size={17} className="text-[#111315]" />,
            value: joinedChallenge ? '1' : '0',
            label: t('Ishtirokchilar', 'Участники', 'Participants'),
          },
          {
            icon: <Calendar size={17} className="text-[#111315]" />,
            value: t('30 Kun', '30 Дней', '30 Days'),
            label: t('Muddat', 'Длительность', 'Duration'),
          },
          {
            icon: <TrendingUp size={17} className="text-[#10B981]" />,
            value: '+500 XP',
            label: t('Mukofot', 'Награда', 'Reward'),
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="flex flex-col items-center text-center space-y-1.5"
          >
            <div className="w-12 h-12 rounded-full ios-glass-button flex items-center justify-center shadow-xs">
              {metric.icon}
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#111315]">
                {metric.value}
              </p>
              <p className="text-[10px] font-medium text-[#6B7280]">
                {metric.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 3. DESCRIPTION & REWARDS BADGES */}
      <div className="ios-glass-card p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="text-xs font-extrabold text-[#111315] uppercase tracking-wider">
            {t('Challenge Haqida', 'О Челлендже', 'About Challenge')}
          </h3>
          <p className="text-xs font-medium text-[#6B7280] leading-relaxed">
            {t(
              'Kichik kunlik qadamlar katta natijalarga olib keladi. 30 kun davomida har kuni vazifalarni bajarib check-in qiling va maxsus Grow Mate mukofotlarini oching.',
              'Маленькие ежедневные шаги приводят к большим результатам. Выполняйте задачи 30 дней подряд и откройте эксклюзивные награды Grow Mate.',
              'Small daily actions compound into massive breakthroughs. Check in every day for 30 days with your partner and unlock exclusive Grow Mate rewards.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            {
              title: t('XP Mukofot', 'Награда XP', 'App Rewards'),
              sub: '+500 XP',
              icon: <Sparkles size={14} className="text-[#10B981]" />,
              onClick: () => triggerConfetti(),
            },
            {
              title: 'Premium',
              sub: t('Pro Imkoniyat', 'Pro Доступ', 'Pro Access'),
              icon: <Crown size={14} className="text-amber-500" />,
              onClick: () => openModal('pro'),
            },
            {
              title: t('Nishon', 'Значок', 'Badge'),
              sub: '30D Master',
              icon: <Award size={14} className="text-[#111315]" />,
              onClick: () => {
                if (badges[0]) {
                  setSelectedBadge(badges[0]);
                  openModal('badge-detail', badges[0]);
                }
              },
            },
          ].map((reward) => (
            <button
              key={reward.title}
              onClick={reward.onClick}
              className="p-2.5 rounded-2xl bg-white/85 border border-white text-center space-y-1 hover:bg-white transition-colors"
            >
              <div className="mx-auto w-7 h-7 rounded-full bg-[#F2F4F7] flex items-center justify-center">
                {reward.icon}
              </div>
              <p className="text-[11px] font-bold text-[#111315]">
                {reward.title}
              </p>
              <p className="text-[10px] font-semibold text-[#10B981]">
                {reward.sub}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 4. FULL-WIDTH PITCH-BLACK PILL "JOIN CHALLENGE" CTA */}
      <div className="space-y-2.5 pt-1">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setJoinedChallenge(!joinedChallenge);
            if (!joinedChallenge) {
              triggerConfetti();
              showToast(
                t(
                  '30 Kunlik Challengega qo‘shildingiz! 🎉',
                  'Вы присоединились к 30-дневному челленджу! 🎉',
                  'Joined Better Habits 30-Day Challenge! 🎉'
                )
              );
            } else {
              showToast(t('Challengedan chiqdingiz', 'Вы вышли из челленджа', 'Left challenge'));
            }
          }}
          className="w-full h-12 gm-btn-primary text-xs font-bold flex items-center justify-center gap-2"
        >
          {joinedChallenge ? (
            <>
              <CheckCircle2 size={16} className="text-[#10B981]" />
              <span>
                {t(
                  `Challenge Faol • ${user.streak}/30 Kun`,
                  `Челлендж активен • День ${user.streak}/30`,
                  `Challenge Joined • Day ${user.streak}/30`
                )}
              </span>
            </>
          ) : (
            <span>🏆 {t('Challengega Qo‘shilish', 'Участвовать в Челлендже', 'Join Challenge')}</span>
          )}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setCurrentScreen(activePartner ? 'chat' : 'discover')}
          className="w-full h-12 rounded-full bg-white text-[#111315] text-xs font-bold shadow-xs border border-white hover:bg-white/90 transition-colors"
        >
          {activePartner
            ? `${t('Hamrohni taklif qilish', 'Пригласить партнера', 'Invite Partner')} (${activePartner.name})`
            : t('Hamroh topish va taklif qilish', 'Найти и пригласить партнера', 'Find & Invite Partner')}
        </motion.button>
      </div>
    </div>
  );
};
