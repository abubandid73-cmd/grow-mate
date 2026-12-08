import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  ChevronRight,
  MoreHorizontal,
  Monitor,
  MapPin,
  Clock,
  Users,
  Plus,
  Search,
  LayoutGrid,
  ChevronDown,
  Target,
  MessageSquare,
  Check,
  X,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { uzbekRegions } from '../services/initialData';
import { GoalPost } from '../types';

const AVATAR_BADGE_COLORS = [
  'bg-amber-400 text-white',
  'bg-purple-500 text-white',
  'bg-sky-500 text-white',
  'bg-emerald-500 text-white',
  'bg-rose-500 text-white',
];

export const DiscoverScreen: React.FC = () => {
  const {
    user,
    people,
    goalPosts,
    savedPostIds,
    toggleSaveGoalPost,
    requestJoinGoalPost,
    acceptGoalJoinRequest,
    rejectGoalJoinRequest,
    openGoalGroupChat,
    customCategories,
    customLocations,
    setCurrentScreen,
    openModal,
    t,
  } = useApp();

  const isSameUser = (id?: string) =>
    Boolean(id && (id === user.id || (user.uid && id === user.uid)));

  const myIncomingGoalRequests = useMemo(() => {
    const items: { post: GoalPost; req: NonNullable<GoalPost['pendingRequests']>[number] }[] = [];
    for (const post of goalPosts) {
      if (!isSameUser(post.authorId)) continue;
      for (const req of post.pendingRequests || []) {
        items.push({ post, req });
      }
    }
    return items;
  }, [goalPosts, user.id, user.uid]);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSearch, setShowSearch] = useState<boolean>(false);

  const categoryPills = useMemo(() => {
    const base = [
      { id: 'all', label: t('Barchasi', 'Все', 'All') },
      { id: 'ielts', label: 'IELTS/SAT' },
      { id: 'sport', label: t('Sport', 'Спорт', 'Sport') },
      { id: 'education', label: t("Ta'lim", 'Образование', 'Education') },
      { id: 'coding', label: t('Dasturlash', 'IT / Кодинг', 'Coding') },
      { id: 'business', label: t('Biznes', 'Бизнес', 'Business') },
      { id: 'reading', label: t('Kitobxonlik', 'Чтение', 'Reading') },
      { id: 'growth', label: t('Intizom', 'Дисциплина', 'Discipline') },
    ];
    const extras = customCategories.map((c) => ({ id: c, label: c }));
    return [...base, ...extras];
  }, [customCategories, t]);

  const allRegions = useMemo(() => {
    const set = new Set<string>([...uzbekRegions, ...customLocations]);
    goalPosts.forEach((p) => {
      if (p.location) set.add(p.location);
    });
    return Array.from(set);
  }, [customLocations, goalPosts]);

  const filteredPosts = useMemo(() => {
    return goalPosts.filter((post) => {
      if (selectedCategory !== 'all') {
        const catMatch =
          post.categoryId?.toLowerCase() === selectedCategory.toLowerCase() ||
          post.subcategoryId?.toLowerCase() === selectedCategory.toLowerCase();
        if (!catMatch) return false;
      }

      if (regionFilter !== 'all' && post.location !== regionFilter) {
        return false;
      }

      if (formatFilter !== 'all' && post.format !== formatFilter) {
        return false;
      }

      if (dateFilter !== 'all') {
        const days = Number(dateFilter);
        if (!isNaN(days) && post.durationDays !== days) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = post.title.toLowerCase().includes(q);
        const inDesc = post.description?.toLowerCase().includes(q);
        const inLoc = post.location?.toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inLoc) return false;
      }

      return true;
    }).sort((a, b) => Number(Boolean(b.boosted)) - Number(Boolean(a.boosted)));
  }, [goalPosts, selectedCategory, regionFilter, formatFilter, dateFilter, searchQuery]);

  const getAuthorInfo = (post: GoalPost) => {
    if (isSameUser(post.authorId)) {
      return {
        name: user.name || 'Member',
        age: user.age || 20,
        avatar: user.avatar,
        title: user.customTitle || post.authorTitle,
        isPro: user.isPro || post.authorIsPro,
      };
    }
    if (post.authorName) {
      return {
        name: post.authorName,
        age: post.authorAge || 20,
        avatar: post.authorAvatar,
        title: post.authorTitle,
        isPro: post.authorIsPro,
      };
    }
    const found = people.find((p) => p.id === post.authorId);
    return {
      name: found?.name || 'Grow Mate Member',
      age: found?.age || 20,
      avatar: found?.avatar,
      title: post.authorTitle,
      isPro: post.authorIsPro,
    };
  };

  const formatRelativeTime = (createdAt: string) => {
    if (!createdAt) return t('Bugun', 'Сегодня', 'Today');
    const createdDate = new Date(createdAt);
    if (isNaN(createdDate.getTime())) return createdAt;
    const diffMs = Date.now() - createdDate.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    if (diffHours < 1) return t('Hozirgina', 'Только что', 'Just now');
    if (diffHours < 24) return t('Bugun', 'Сегодня', 'Today');
    if (diffDays === 1) return t('Kecha', 'Вчера', 'Yesterday');
    return `${diffDays} ${t('kun oldin', 'дн. назад', 'days ago')}`;
  };

  const activeCategoryLabel =
    categoryPills.find((c) => c.id === selectedCategory)?.label ||
    t('Barchasi', 'Все', 'All');

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    regionFilter !== 'all' ||
    formatFilter !== 'all' ||
    dateFilter !== 'all' ||
    Boolean(searchQuery.trim());

  const maxSlots = user.isPro ? 5 : 2;
  const usedSlots = Math.min(
    maxSlots,
    goalPosts.filter((p) => (p.memberIds || []).some((id) => isSameUser(id))).length
  );

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setRegionFilter('all');
    setFormatFilter('all');
    setDateFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="pb-4 pt-1 px-5 space-y-3.5 max-w-md mx-auto">
      {/* 1. SEARCH BAR (When toggled or active) */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-10 rounded-full bg-white/90 border border-black/[0.06] px-3.5 flex items-center gap-2 shadow-2xs">
          <Search size={15} className="text-[#6B7280] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t(
              "Maqsad yoki hudud bo'yicha qidirish...",
              'Поиск по целям или региону...',
              'Search goals or region...'
            )}
            className="w-full bg-transparent text-xs font-medium text-[#111315] placeholder:text-[#6B7280] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setCurrentScreen('create')}
          className="h-10 px-3.5 rounded-full bg-[#0B1641] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition-transform"
        >
          <Plus size={15} className="stroke-[2.5]" />
          <span>{t("E'lon", 'Создать', 'Post')}</span>
        </button>
      </div>

      {/* 2. HORIZONTAL CATEGORY PILLS ROW */}
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {categoryPills.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? 'bg-[#0B1641] text-white shadow-xs'
                    : 'gm-bento-card text-[var(--gm-text)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowSearch(!showSearch)}
          aria-label="Filter options"
          className="w-9 h-9 rounded-full bg-white/90 border border-black/[0.06] flex items-center justify-center text-[#111315] shrink-0 shadow-2xs"
        >
          <LayoutGrid size={15} />
        </button>
      </div>

      {/* INCOMING JOIN REQUESTS BANNER (For Goal Post Authors) */}
      {myIncomingGoalRequests.length > 0 && (
        <div className="rounded-[24px] bg-white p-4 shadow-[0_6px_22px_rgba(17,19,21,0.06)] border border-amber-400/40 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111315]">
              <Bell size={14} className="text-amber-500" />
              <span>
                {t(
                  `Kelgan qo'shilish so'rovlari (${myIncomingGoalRequests.length})`,
                  `Запросы на вступление (${myIncomingGoalRequests.length})`,
                  `Incoming Join Requests (${myIncomingGoalRequests.length})`
                )}
              </span>
            </span>
          </div>

          <div className="space-y-2">
            {myIncomingGoalRequests.map(({ post, req }) => (
              <div
                key={`${post.id}-${req.userId}`}
                className="p-2.5 rounded-2xl bg-[#F2F4F7]/90 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#111315] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                    {req.userAvatar ? (
                      <img
                        src={req.userAvatar}
                        alt={req.userName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{(req.userName || 'M').trim().charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111315] truncate">
                      {req.userName}
                      {req.userAge ? `, ${req.userAge}` : ''} • {req.userLocation || 'Toshkent'}
                    </p>
                    <p className="text-[11px] font-medium text-[#6B7280] truncate">
                      «{post.title}»
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptGoalJoinRequest(post.id, req.userId)}
                    className="h-8 px-2.5 rounded-full bg-[#111315] text-white text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <Check size={12} />
                    <span>{t('Qabul', 'Принять', 'Accept')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectGoalJoinRequest(post.id, req.userId)}
                    aria-label="Decline"
                    className="w-8 h-8 rounded-full bg-white text-[#6B7280] hover:text-rose-500 flex items-center justify-center border border-black/[0.06] active:scale-95 transition-transform"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. "Top goals" HEADER & 3 COMPACT INLINE FILTER DROPDOWNS (Region v | Format v | Date v) */}
      <div className="pt-1 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-extrabold text-[#111315] tracking-tight leading-tight">
            {t('Top maqsadlar', 'Топ целей', 'Top goals')}
          </h2>
          <p className="text-xs font-medium text-[#6B7280] mt-0.5">
            {activeCategoryLabel} ({filteredPosts.length}) •{' '}
            {t(
              `${usedSlots}/${maxSlots} faol joy band`,
              `${usedSlots} из ${maxSlots} слотов занято`,
              `${usedSlots} of ${maxSlots} partner slots used`
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-1 flex-wrap justify-end">
          {/* Region Dropdown */}
          <div className="relative inline-flex items-center">
            <select
              aria-label="Region filter"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="appearance-none bg-transparent pr-4 pl-1 py-1 text-xs font-bold text-[#111315] focus:outline-none cursor-pointer"
            >
              <option value="all">{t('Hudud', 'Регион', 'Region')}</option>
              {allRegions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-0 text-[#6B7280]"
            />
          </div>

          {/* Format Dropdown */}
          <div className="relative inline-flex items-center">
            <select
              aria-label="Format filter"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="appearance-none bg-transparent pr-4 pl-1 py-1 text-xs font-bold text-[#111315] focus:outline-none cursor-pointer"
            >
              <option value="all">{t('Format', 'Формат', 'Format')}</option>
              <option value="online">{t('Onlayn', 'Онлайн', 'Online')}</option>
              <option value="offline">{t('Oflayn', 'Офлайн', 'Offline')}</option>
              <option value="hybrid">{t('Aralash', 'Гибрид', 'Hybrid')}</option>
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-0 text-[#6B7280]"
            />
          </div>

          {/* Date / Duration Dropdown */}
          <div className="relative inline-flex items-center">
            <select
              aria-label="Duration filter"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="appearance-none bg-transparent pr-4 pl-1 py-1 text-xs font-bold text-[#111315] focus:outline-none cursor-pointer"
            >
              <option value="all">{t('Muddat', 'Срок', 'Date')}</option>
              <option value="7">7 {t('kun', 'дней', 'days')}</option>
              <option value="30">30 {t('kun', 'дней', 'days')}</option>
              <option value="90">90 {t('kun', 'дней', 'days')}</option>
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-0 text-[#6B7280]"
            />
          </div>
        </div>
      </div>

      {/* 4. NUMBERED GOAL CARDS LIST (1, 2, 3, 4...) */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-[26px] bg-white p-7 text-center space-y-3.5 shadow-xs border border-black/[0.04] mt-2">
          <div className="w-12 h-12 rounded-full bg-[#F2F4F7] mx-auto flex items-center justify-center text-[#111315]">
            <Target size={22} />
          </div>
          <div className="space-y-1">
            <p className="text-[15px] font-bold text-[#111315]">
              {hasActiveFilters
                ? t(
                    'Bu filtr bo‘yicha maqsadlar topilmadi',
                    'По выбранным фильтрам целей не найдено',
                    'No goals match your current filters'
                  )
                : t(
                    "Hozircha maqsad e'lonlari yo'q (0)",
                    'Пока нет опубликованных целей (0)',
                    'No goal posts yet (0)'
                  )}
            </p>
            <p className="text-xs font-medium text-[#6B7280] max-w-[250px] mx-auto leading-relaxed">
              {hasActiveFilters
                ? t(
                    `Tanlangan mezon: ${activeCategoryLabel}. Filtrlarni kengaytirib ko'ring yoki o'z maqsadingizni e'lon qiling.`,
                    `Текущий фильтр: ${activeCategoryLabel}. Сбросьте фильтры, чтобы увидеть все доступные цели.`,
                    `Current filter: ${activeCategoryLabel}. Broaden preferences to view all active peers.`
                  )
                : t(
                    "Birinchi bo'lib maqsadingizni e'lon qiling — maqsaddoshlar shu ro'yxat orqali sizga qo'shiladi!",
                    'Опубликуйте свою цель первым — единомышленники найдут вас в этом списке!',
                    'Be the first to post your goal — accountability partners will join you directly from this list!'
                  )}
            </p>
          </div>
          <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2.5 rounded-full bg-[#F2F4F7] text-[#111315] text-xs font-bold active:scale-95 transition-transform"
              >
                {t('Filtrlarni tozalash', 'Сбросить фильтры', 'Broaden Preferences')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCurrentScreen('create')}
              className="px-5 py-2.5 rounded-full bg-[#111315] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform"
            >
              <Plus size={15} />
              <span>
                {t(
                  "Maqsad e'lon qilish",
                  'Опубликовать цель',
                  'Post Your Goal'
                )}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post, idx) => {
            const author = getAuthorInfo(post);
            const isSaved = savedPostIds.includes(post.id);
            const badgeColor =
              AVATAR_BADGE_COLORS[idx % AVATAR_BADGE_COLORS.length];
            const initialLetter = (author.name || 'M').trim().charAt(0).toUpperCase();

            return (
              <motion.div
                key={post.id}
                whileTap={{ scale: 0.99 }}
                onClick={() => openModal('goal-post-detail', post)}
                className="rounded-[24px] bg-white p-4 shadow-[0_4px_18px_rgba(17,19,21,0.04)] border border-black/[0.04] space-y-3 cursor-pointer hover:border-black/10 transition-all"
              >
                {/* Top Row: Number + Goal Title + Boost Badge + Bookmark Icon */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[17px] font-bold text-[#9CA3AF] select-none shrink-0 w-4">
                      {idx + 1}
                    </span>
                    <h3 className="text-[16px] font-bold text-[#111315] tracking-tight truncate">
                      {post.title}
                    </h3>
                    {post.boosted && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-700 text-[10px] font-extrabold shrink-0">
                        ⚡ TOP
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveGoalPost(post.id);
                    }}
                    aria-label="Bookmark goal"
                    className={`p-1 rounded-lg transition-colors shrink-0 ${
                      isSaved
                        ? 'text-[#111315]'
                        : 'text-[#9CA3AF] hover:text-[#111315]'
                    }`}
                  >
                    <Bookmark
                      size={18}
                      className={isSaved ? 'fill-current' : ''}
                    />
                  </button>
                </div>

                {/* Middle Row: Format/Region • Duration Days • People Count */}
                <div className="pl-7 flex items-center gap-3.5 flex-wrap text-xs font-medium text-[#6B7280]">
                  <span className="inline-flex items-center gap-1">
                    {post.format === 'online' ? (
                      <>
                        <Monitor size={13} className="text-[#9CA3AF]" />
                        <span>{t('onlayn', 'онлайн', 'online')}</span>
                      </>
                    ) : (
                      <>
                        <MapPin size={13} className="text-[#9CA3AF]" />
                        <span>{post.location}</span>
                      </>
                    )}
                  </span>

                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} className="text-[#9CA3AF]" />
                    <span>
                      {post.durationDays} {t('kun', 'дней', 'days')}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1">
                    <Users size={13} className="text-[#9CA3AF]" />
                    <span>
                      {post.memberIds?.length || 1}/{post.peopleNeeded} {t('kishi', 'чел.', 'people')}
                    </span>
                  </span>
                </div>

                {/* Match Rationale & Activity Reliability Cue */}
                <div className="pl-7">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F4F7] text-[11px] font-semibold text-[#111315]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                    <span>
                      {t(
                        `Mos yo‘nalish (${post.categoryId}) • Kunlik check-in faol`,
                        `Общий фокус (${post.categoryId}) • Активен сегодня`,
                        `Shared focus (${post.categoryId}) • Active check-in window`
                      )}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Author Avatar + Name, Age & Relative Time + '>' Circle Button + '...' Menu */}
                <div className="pl-7 pt-0.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden ${badgeColor}`}
                    >
                      {author.avatar ? (
                        <img
                          src={author.avatar}
                          alt={author.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{initialLetter}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[13px] font-bold text-[#111315] truncate leading-tight">
                          {author.name}, {author.age}
                        </p>
                        {author.isPro && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-700 text-[9px] font-extrabold shrink-0">
                            👑 PRO
                          </span>
                        )}
                        {author.title && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[9px] font-extrabold shrink-0">
                            {author.title}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-[#9CA3AF] leading-tight mt-0.5">
                        {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(() => {
                      const isAuthor = isSameUser(post.authorId);
                      const isMember =
                        isAuthor || (post.memberIds || []).some((id) => isSameUser(id));
                      const isPending = (post.pendingRequests || []).some((r) =>
                        isSameUser(r.userId)
                      );
                      const pendingCount = post.pendingRequests?.length || 0;
                      const isFull = (post.memberIds?.length || 1) >= post.peopleNeeded;

                      if (isAuthor && pendingCount > 0) {
                        return (
                          <button
                            type="button"
                            onClick={() => openModal('goal-post-detail', post)}
                            className="h-8 px-2.5 rounded-full bg-amber-400/20 text-amber-800 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            <span>🔔 {pendingCount} {t("so'rov", 'запрос', 'req')}</span>
                          </button>
                        );
                      }
                      if (isMember) {
                        return (
                          <button
                            type="button"
                            onClick={() => openGoalGroupChat(post.id)}
                            className="h-8 px-3 rounded-full bg-[#EBE7F8] text-[#0B1641] text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            <MessageSquare size={11} />
                            <span>{t('Guruh chati', 'Чат группы', 'Group Chat')}</span>
                          </button>
                        );
                      }
                      if (isPending) {
                        return (
                          <button
                            type="button"
                            onClick={() => openModal('goal-post-detail', post)}
                            className="h-8 px-2.5 rounded-full bg-amber-500/15 text-amber-700 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            <span>⏳ {t('Kutilmoqda', 'Ожидание', 'Pending')}</span>
                          </button>
                        );
                      }
                      if (!isFull) {
                        return (
                          <button
                            type="button"
                            onClick={() => requestJoinGoalPost(post.id)}
                            className="h-8 px-3 rounded-full bg-[#0B1641] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors active:scale-95"
                          >
                            <Plus size={12} className="stroke-[2.5]" />
                            <span>{t("Qo'shilish", 'Вступить', 'Join')}</span>
                          </button>
                        );
                      }
                      return null;
                    })()}

                    <button
                      type="button"
                      onClick={() => openModal('goal-post-detail', post)}
                      aria-label="Open goal details"
                      className="w-9 h-9 rounded-full bg-[#F2F4F7] hover:bg-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111315] transition-colors"
                    >
                      <ChevronRight size={17} className="stroke-[2.2]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openModal('goal-post-actions', post)}
                      aria-label="More options"
                      className="w-8 h-8 rounded-full hover:bg-[#F2F4F7] flex items-center justify-center text-[#6B7280] hover:text-[#111315] transition-colors"
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
