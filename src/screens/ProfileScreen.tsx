import React, { useState, useRef } from 'react';
import {
  Bell,
  Headphones,
  Camera,
  BadgeCheck,
  BookOpen,
  Target,
  Bookmark,
  Trophy,
  Settings,
  HelpCircle,
  Info,
  ChevronRight,
  LogOut,
  Sun,
  Moon,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ProfileScreen: React.FC = () => {
  const {
    user,
    updateUser,
    logout,
    tasks,
    goals,
    interests,
    goalPosts,
    people,
    badges,
    setSelectedBadge,
    openModal,
    themeMode,
    setThemeMode,
    showToast,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'bio' | 'goals' | 'saved' | 'challenges'>('bio');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const completedTasksCount = tasks.filter((tk) => tk.completed).length;
  const savedPosts = goalPosts.filter(
    (p) => p.memberIds.includes(user.id) || p.authorId === user.id
  );
  const cleanUsername = (user.username || 'growmate_user').replace(/^@+/, '');

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateUser({ avatar: reader.result });
        showToast(t('Profil rasmi yangilandi', 'Фото профиля обновлено', 'Profile photo updated'));
      }
    };
    reader.readAsDataURL(file);
  };

  const tabs: { id: 'bio' | 'goals' | 'saved' | 'challenges'; label: string; icon: React.ReactNode }[] = [
    { id: 'bio', label: t('Bio', 'Био', 'Bio'), icon: <BookOpen size={17} /> },
    { id: 'goals', label: t('Maqsadlar', 'Цели', 'Goals'), icon: <Target size={17} /> },
    { id: 'saved', label: t('Saqlangan', 'Сохраненные', 'Saved'), icon: <Bookmark size={17} /> },
    { id: 'challenges', label: t('Yutuqlar', 'Челленджи', 'Challenges'), icon: <Trophy size={17} /> },
  ];

  const settingsRows = [
    {
      label: t('Sozlamalar', 'Настройки', 'Settings'),
      sub: t('Til va hisob', 'Язык и аккаунт', 'Language & account'),
      icon: <Settings size={16} />,
      onClick: () => openModal('settings'),
    },
    {
      label: t('Yordam', 'Поддержка', 'Help & Support'),
      sub: t('Savol-javoblar (FAQ)', 'Частые вопросы', 'FAQ'),
      icon: <HelpCircle size={16} />,
      onClick: () => openModal('support'),
    },
    {
      label: t('Ilova haqida', 'О приложении', 'About Grow Mate'),
      sub: 'v2.0',
      icon: <Info size={16} />,
      onClick: () => openModal('about'),
    },
  ];

  return (
    <div className="pb-4 pt-2 px-5 max-w-md mx-auto space-y-4">
      {/* 1. AVATAR + BELL & HEADPHONES BUTTONS */}
      <div className="flex items-center gap-3">
        <div
          onClick={() => avatarInputRef.current?.click()}
          className="relative w-20 h-20 cursor-pointer shrink-0"
          title={t('Rasmni almashtirish', 'Сменить фото', 'Change photo')}
        >
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-[var(--gm-card-border)]"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#0B1641] text-white flex items-center justify-center text-2xl font-extrabold">
              {(user.name?.[0] || 'G').toUpperCase()}
            </div>
          )}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[var(--gm-elevated)] border border-[var(--gm-card-border)] flex items-center justify-center text-[var(--gm-text)] shadow-xs">
            <Camera size={12} />
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>

        <button
          type="button"
          onClick={() => openModal('notifications')}
          aria-label="Notifications"
          className="w-12 h-12 rounded-2xl gm-bento-elevated flex items-center justify-center text-[var(--gm-text)] active:scale-95 transition-transform"
        >
          <Bell size={18} />
        </button>

        <button
          type="button"
          onClick={() => openModal('support')}
          aria-label="Support"
          className="w-12 h-12 rounded-2xl gm-bento-elevated flex items-center justify-center text-[var(--gm-text)] active:scale-95 transition-transform"
        >
          <Headphones size={18} />
        </button>
      </div>

      {/* 3. IDENTITY BLOCK: Name, @username, Location, Verified Badge */}
      <div className="space-y-1">
        <h1 className="text-[22px] font-extrabold text-[var(--gm-text)] tracking-tight leading-tight">
          {user.name || 'Grow Mate Member'}
        </h1>
        <p className="text-xs font-medium text-[var(--gm-text-secondary)]">
          @{cleanUsername}
        </p>
        <p className="text-xs font-medium text-[var(--gm-text-secondary)]">
          {user.location || 'Tashkent, Uzbekistan'}
        </p>
        <div className="flex items-center gap-1.5 pt-0.5">
          <BadgeCheck size={15} className="text-[#22C55E] shrink-0" />
          <span className="text-[11px] font-semibold text-[var(--gm-text-secondary)]">
            {t(
              'Account verified by Grow Mate',
              'Аккаунт подтвержден Grow Mate',
              'Account verified by Grow Mate'
            )}
          </span>
        </div>
      </div>

      {/* 4. 4-TAB UNDERLINE BAR (Bio | Goals | Saved | Challenges) */}
      <div className="grid grid-cols-4 border-b border-[var(--gm-card-border)]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2.5 pt-1 flex flex-col items-center gap-1 border-b-2 transition-colors ${
                isActive
                  ? 'border-[var(--gm-text)] text-[var(--gm-text)]'
                  : 'border-transparent text-[var(--gm-text-muted)]'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] font-bold">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5. TAB CONTENT */}
      {activeTab === 'bio' && (
        <div className="space-y-4">
          <div className="py-1 border-b border-[var(--gm-card-border)] pb-3">
            <p className="text-xs font-medium text-[var(--gm-text)] leading-relaxed">
              {user.bio?.trim()
                ? user.bio
                : t(
                    'Hali bio kiritilmagan. "Edit profile" orqali o‘zingiz haqingizda yozing.',
                    'Био еще не заполнено.',
                    'No bio yet. Tap Edit profile to add one.'
                  )}
            </p>
          </div>

          {/* Interests Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {interests.length === 0 ? (
              <button
                type="button"
                onClick={() => openModal('edit-profile')}
                className="px-3.5 py-2 rounded-full gm-bento-elevated text-xs font-semibold text-[var(--gm-text-secondary)]"
              >
                + {t('Qiziqishlarni tanlang', 'Выбрать интересы', 'Add interests')}
              </button>
            ) : (
              interests.map((interest) => (
                <span
                  key={interest}
                  className="px-3.5 py-2 rounded-full gm-bento-elevated text-xs font-semibold text-[var(--gm-text)] capitalize"
                >
                  {interest}
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'goals' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--gm-text-secondary)]">
              {t('Faol maqsadlar', 'Активные цели', 'Active Goals')} ({goals.length})
            </span>
            <button
              type="button"
              onClick={() => openModal('add-goal')}
              className="px-3 py-1 rounded-full bg-[#0B1641] text-white text-[11px] font-bold flex items-center gap-1"
            >
              <Plus size={12} />
              <span>{t("Qo'shish", 'Добавить', 'Add')}</span>
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="p-4 rounded-2xl gm-bento-card text-center text-xs text-[var(--gm-text-secondary)]">
              {t('Hali maqsadlar yo‘q.', 'Целей пока нет.', 'No goals added yet.')}
            </div>
          ) : (
            goals.map((g) => (
              <div
                key={g.id}
                onClick={() => openModal('goal-milestones', g)}
                className="p-3.5 rounded-2xl gm-bento-card flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--gm-text)] truncate">
                    {g.icon || '🎯'} {g.title}
                  </p>
                  <p className="text-[11px] text-[var(--gm-text-secondary)] mt-0.5">
                    {g.completedSessions}/{g.totalSessions} {t('sessiya', 'сессий', 'sessions')}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[var(--gm-lavender-soft)] text-[var(--gm-text)] text-[11px] font-bold shrink-0">
                  {g.progress}% ›
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="space-y-2.5">
          {savedPosts.length === 0 ? (
            <div className="p-5 rounded-2xl gm-bento-card text-center text-xs text-[var(--gm-text-secondary)]">
              {t('Saqlangan e’lonlar hozircha yo‘q.', 'Сохраненных постов пока нет.', 'No saved posts yet.')}
            </div>
          ) : (
            savedPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => openModal('goal-post-detail', post)}
                className="p-3.5 rounded-2xl gm-bento-card flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[var(--gm-text)] truncate">{post.title}</p>
                  <p className="text-[11px] text-[var(--gm-text-secondary)] mt-0.5">
                    {post.authorName} • {post.location}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[var(--gm-lavender-soft)] text-[var(--gm-text)] text-[11px] font-bold shrink-0">
                  {t('Reja', 'План', 'View plan')} ›
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'challenges' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="gm-bento-card p-3 text-center">
              <p className="text-lg font-extrabold text-[var(--gm-text)]">{user.streak}</p>
              <p className="text-[10px] font-semibold text-[var(--gm-text-secondary)]">Streak</p>
            </div>
            <div className="gm-bento-card p-3 text-center">
              <p className="text-lg font-extrabold text-[var(--gm-text)]">{completedTasksCount}</p>
              <p className="text-[10px] font-semibold text-[var(--gm-text-secondary)]">
                {t('Sessiyalar', 'Сессии', 'Sessions')}
              </p>
            </div>
            <div className="gm-bento-card p-3 text-center">
              <p className="text-lg font-extrabold text-[var(--gm-text)]">{people.length}</p>
              <p className="text-[10px] font-semibold text-[var(--gm-text-secondary)]">
                {t('Hamrohlar', 'Партнеры', 'Matches')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {badges.map((badge) => (
              <div
                key={badge.id}
                onClick={() => {
                  setSelectedBadge(badge);
                  openModal('badge-detail', badge);
                }}
                className="p-3 rounded-2xl gm-bento-card flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[var(--gm-lavender-soft)] text-[var(--gm-text)] flex items-center justify-center">
                    <Trophy size={14} />
                  </div>
                  <p className="text-xs font-bold text-[var(--gm-text)]">{badge.title}</p>
                </div>
                <ChevronRight size={15} className="text-[var(--gm-text-muted)]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. BOTTOM ACCOUNT & PREFERENCES */}
      <div className="gm-bento-card p-4 space-y-2.5 mt-2">
        <h3 className="text-[11px] font-bold text-[var(--gm-text-secondary)] uppercase tracking-wider px-1">
          {t('Hisob va Sozlamalar', 'Аккаунт и Настройки', 'Account & Preferences')}
        </h3>

        <div className="p-2.5 rounded-2xl gm-bento-elevated flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--gm-text)] pl-1">
            {t('Mavzu (Theme)', 'Тема', 'Appearance')}
          </span>
          <div className="ios-segmented-container flex items-center p-1 gap-1">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all ${
                themeMode === 'light'
                  ? 'bg-[#0B1641] text-white'
                  : 'text-[var(--gm-text-secondary)]'
              }`}
            >
              <Sun size={12} />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all ${
                themeMode === 'dark'
                  ? 'bg-[#C5BBE6] text-[#080B18]'
                  : 'text-[var(--gm-text-secondary)]'
              }`}
            >
              <Moon size={12} />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {settingsRows.map((row) => (
          <button
            key={row.label}
            type="button"
            onClick={row.onClick}
            className="w-full p-2.5 rounded-2xl gm-bento-elevated flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full gm-bento-card flex items-center justify-center text-[var(--gm-text)]">
                {row.icon}
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--gm-text)]">{row.label}</p>
                <p className="text-[10px] text-[var(--gm-text-secondary)]">{row.sub}</p>
              </div>
            </div>
            <ChevronRight size={15} className="text-[var(--gm-text-muted)]" />
          </button>
        ))}

        <button
          type="button"
          onClick={logout}
          className="w-full h-11 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-extrabold flex items-center justify-center gap-1.5"
        >
          <LogOut size={14} />
          <span>{t('Hisobdan Chiqish', 'Выйти', 'Log Out')}</span>
        </button>
      </div>
    </div>
  );
};
