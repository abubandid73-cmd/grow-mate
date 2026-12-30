import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  MoreHorizontal,
  Monitor,
  MapPin,
  Clock,
  Users,
  Plus,
  Search,
  Target,
  MessageSquare,
  Check,
  X,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GoalPost } from '../types';
import { tierFrom } from '../services/referral';
import { TierLabel } from '../components/common/TierBadge';
import { REGION_NAMES, canonicalRegion, regionLabel } from '../services/regions';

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
    setEditingGoalPost,
    openModal,
    language,
    t,
  } = useApp();

  // Leaving the form with the phone's Back button keeps the post being edited; "new" must not open it.
  const newPost = () => {
    setEditingGoalPost(null);
    setCurrentScreen('create');
  };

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
    const set = new Set<string>([...REGION_NAMES, ...customLocations.map(canonicalRegion)]);
    goalPosts.forEach((p) => {
      if (p.location) set.add(canonicalRegion(p.location));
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

      if (regionFilter !== 'all' && canonicalRegion(post.location) !== regionFilter) {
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
        const inLoc = `${post.location} ${regionLabel(post.location, language)}`.toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inLoc) return false;
      }

      return true;
    }).sort((a, b) => Number(Boolean(b.boosted)) - Number(Boolean(a.boosted)));
  }, [goalPosts, selectedCategory, regionFilter, formatFilter, dateFilter, searchQuery, language]);

  const getAuthorInfo = (post: GoalPost) => {
    if (isSameUser(post.authorId)) {
      return {
        name: user.name || 'Member',
        age: user.age || 20,
        avatar: user.avatar,
        title: user.customTitle || post.authorTitle,
        tier: tierFrom(user),
      };
    }
    if (post.authorName) {
      return {
        name: post.authorName,
        age: post.authorAge || 20,
        avatar: post.authorAvatar,
        title: post.authorTitle,
        tier: tierFrom({ tier: post.authorTier, isPro: post.authorIsPro }),
      };
    }
    const found = people.find((p) => p.id === post.authorId);
    return {
      name: found?.name || 'Grow Mate Member',
      age: found?.age || 20,
      avatar: found?.avatar,
      title: post.authorTitle,
      tier: tierFrom({ tier: post.authorTier, isPro: post.authorIsPro }),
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

  const joinedCount = goalPosts.filter((p) => (p.memberIds || []).some((id) => isSameUser(id))).length;

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setRegionFilter('all');
    setFormatFilter('all');
    setDateFilter('all');
    setSearchQuery('');
  };

  const categoryLabel = (id: string) => categoryPills.find((c) => c.id === id)?.label || id;

  return (
    <div className="pb-4 pt-1 px-5 space-y-4 max-w-md mx-auto">
      {/* Search + new post */}
      <div className="flex items-center gap-2.5">
        <label className="flex-1 h-12 rounded-full bg-surface border border-line px-4 flex items-center gap-2.5">
          <Search size={18} className="text-dim shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Maqsad yoki hudud…', 'Цель или регион…', 'Goal or region…')}
            className="w-full bg-transparent text-[16px] font-semibold text-ink placeholder:text-dim focus:outline-none"
          />
        </label>

        <button
          type="button"
          onClick={newPost}
          className="h-12 px-5 rounded-full gm-pill-accent text-[15px] font-extrabold flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
        >
          <Plus size={18} strokeWidth={2.6} />
          <span>{t("E'lon", 'Создать', 'Post')}</span>
        </button>
      </div>

      {/* Category pills */}
      <div className="-mx-5 px-5 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {categoryPills.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedCategory(cat.id)}
              className={`h-10 px-4 rounded-full text-[14px] font-bold whitespace-nowrap transition-colors shrink-0 border ${
                isActive ? 'bg-invert text-invert-ink border-transparent' : 'bg-surface text-muted border-line'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* INCOMING JOIN REQUESTS BANNER (For Goal Post Authors) */}
      {myIncomingGoalRequests.length > 0 && (
        <div className="rounded-[24px] bg-surface p-4 shadow-[0_6px_22px_rgba(17,19,21,0.06)] border border-amber-400/40 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[15px] font-extrabold text-ink">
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
                className="p-2.5 rounded-2xl bg-surface-2 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-invert text-invert-ink flex items-center justify-center font-bold text-[13px] shrink-0 overflow-hidden">
                    {req.userAvatar && !req.userAvatar.includes('unsplash') ? (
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
                    <p className="text-[15px] font-bold text-ink truncate">
                      {req.userName}
                      {req.userAge ? `, ${req.userAge}` : ''} • {regionLabel(req.userLocation || 'Toshkent', language)}
                    </p>
                    <p className="text-[11px] font-medium text-muted truncate">
                      «{post.title}»
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptGoalJoinRequest(post.id, req.userId)}
                    className="h-8 px-2.5 rounded-full bg-invert text-invert-ink text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <Check size={12} />
                    <span>{t('Qabul', 'Принять', 'Accept')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectGoalJoinRequest(post.id, req.userId)}
                    aria-label={t('Rad etish', 'Отклонить', 'Decline')}
                    className="w-8 h-8 rounded-full bg-surface text-muted hover:text-rose-500 flex items-center justify-center border border-line active:scale-95 transition-transform"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results header + filters */}
      <div className="pt-1 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[22px] font-extrabold text-ink tracking-tight">
            {t("E'lonlar", 'Объявления', 'Goal posts')}{' '}
            <span className="text-muted tabular">{filteredPosts.length}</span>
          </h2>
          <span className="text-[13px] font-semibold text-muted tabular">
            {joinedCount > 0 && t(`${joinedCount} tasida qatnashasiz`, `Вы участвуете: ${joinedCount}`, `You are in ${joinedCount}`)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              {
                label: 'Region filter',
                value: regionFilter,
                set: setRegionFilter,
                options: [
                  { v: 'all', l: t('Hudud', 'Регион', 'Region') },
                  ...allRegions.map((reg) => ({ v: reg, l: regionLabel(reg, language) })),
                ],
              },
              {
                label: 'Format filter',
                value: formatFilter,
                set: setFormatFilter,
                options: [
                  { v: 'all', l: t('Format', 'Формат', 'Format') },
                  { v: 'online', l: t('Onlayn', 'Онлайн', 'Online') },
                  { v: 'offline', l: t('Oflayn', 'Офлайн', 'Offline') },
                  { v: 'hybrid', l: t('Aralash', 'Гибрид', 'Hybrid') },
                ],
              },
              {
                label: 'Duration filter',
                value: dateFilter,
                set: setDateFilter,
                options: [
                  { v: 'all', l: t('Muddat', 'Срок', 'Length') },
                  { v: '7', l: `7 ${t('kun', 'дней', 'days')}` },
                  { v: '30', l: `30 ${t('kun', 'дней', 'days')}` },
                  { v: '90', l: `90 ${t('kun', 'дней', 'days')}` },
                ],
              },
            ] as const
          ).map((f) => (
            <select
              key={f.label}
              aria-label={f.label}
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              className={`gm-input !h-11 !rounded-full !pl-4 !pr-9 !text-[14px] ${
                f.value !== 'all' ? '!border-accent !bg-accent-soft' : ''
              }`}
            >
              {f.options.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.l}
                </option>
              ))}
            </select>
          ))}
        </div>
      </div>

      {/* 4. NUMBERED GOAL CARDS LIST (1, 2, 3, 4...) */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-[26px] bg-surface p-7 text-center space-y-3.5 shadow-xs border border-line mt-2">
          <div className="w-12 h-12 rounded-full bg-surface-2 mx-auto flex items-center justify-center text-ink">
            <Target size={22} />
          </div>
          <div className="space-y-1">
            <p className="text-[15px] font-bold text-ink">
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
            <p className="text-[15px] font-medium text-muted max-w-[250px] mx-auto leading-relaxed">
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
                className="px-4 py-2.5 rounded-full bg-surface-2 text-ink text-[15px] font-bold active:scale-95 transition-transform"
              >
                {t('Filtrlarni tozalash', 'Сбросить фильтры', 'Broaden Preferences')}
              </button>
            )}
            <button
              type="button"
              onClick={newPost}
              className="px-5 py-2.5 rounded-full bg-invert text-invert-ink text-[15px] font-bold inline-flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform"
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

            const memberCount = post.memberIds?.length || 1;
            const fill = Math.min(100, Math.round((memberCount / Math.max(1, post.peopleNeeded)) * 100));

            return (
              <motion.article
                key={post.id}
                whileTap={{ scale: 0.99 }}
                onClick={() => openModal('goal-post-detail', post)}
                className="gm-card p-5 space-y-4 cursor-pointer"
              >
                {/* Title + bookmark */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="h-7 px-3 rounded-full bg-accent-soft text-accent text-[13px] font-bold inline-flex items-center">
                        {categoryLabel(post.categoryId)}
                      </span>
                      {post.boosted && (
                        <span className="h-7 px-3 rounded-full bg-amber-soft text-amber text-[13px] font-extrabold inline-flex items-center">
                          {t('TOP', 'ТОП', 'TOP')}
                        </span>
                      )}
                    </div>
                    <h3 className="text-[19px] leading-snug font-extrabold text-ink tracking-tight line-clamp-2">
                      {post.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveGoalPost(post.id);
                    }}
                    aria-label={t('Saqlash', 'Сохранить', 'Save')}
                    aria-pressed={isSaved}
                    className={`w-11 h-11 -mr-2 -mt-1 rounded-full flex items-center justify-center shrink-0 ${
                      isSaved ? 'text-accent' : 'text-dim'
                    }`}
                  >
                    <Bookmark size={21} className={isSaved ? 'fill-current' : ''} />
                  </button>
                </div>

                {/* Meta */}
                <div className="flex items-center gap-4 flex-wrap text-[14px] font-semibold text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    {post.format === 'online' ? <Monitor size={16} /> : <MapPin size={16} />}
                    {post.format === 'online' ? t('Onlayn', 'Онлайн', 'Online') : regionLabel(post.location, language)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={16} />
                    {post.durationDays} {t('kun', 'дней', 'days')}
                  </span>
                </div>

                {/* Spots */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[14px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <Users size={16} /> {t('A’zolar', 'Участники', 'Members')}
                    </span>
                    <span className="text-ink tabular">
                      {memberCount}/{post.peopleNeeded}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${fill}%` }} />
                  </div>
                </div>

                {/* Author + action */}
                <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-[15px] shrink-0 overflow-hidden ${badgeColor}`}
                    >
                      {author.avatar && !author.avatar.includes('unsplash') ? (
                        <img src={author.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span>{initialLetter}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-ink truncate leading-tight">
                        {author.name}
                        {author.age ? `, ${author.age}` : ''}
                        <TierLabel tier={author.tier} className="ml-1.5" />
                      </p>
                      <p className="text-[13px] font-medium text-dim leading-tight mt-0.5">
                        {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {(() => {
                      const isAuthor = isSameUser(post.authorId);
                      const isMember = isAuthor || (post.memberIds || []).some((id) => isSameUser(id));
                      const isPending = (post.pendingRequests || []).some((r) => isSameUser(r.userId));
                      const pendingCount = post.pendingRequests?.length || 0;
                      const isFull = memberCount >= post.peopleNeeded;
                      const base =
                        'h-11 px-4 rounded-full text-[14px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition-transform';

                      if (isAuthor && pendingCount > 0) {
                        return (
                          <button type="button" onClick={() => openModal('goal-post-detail', post)} className={`${base} bg-amber-soft text-amber`}>
                            <Bell size={16} /> {pendingCount} {t("so'rov", 'запр.', 'req.')}
                          </button>
                        );
                      }
                      if (isMember) {
                        return (
                          <button type="button" onClick={() => openGoalGroupChat(post.id)} className={`${base} bg-surface-2 text-ink`}>
                            <MessageSquare size={16} /> {t('Chat', 'Чат', 'Chat')}
                          </button>
                        );
                      }
                      if (isPending) {
                        return (
                          <span className={`${base} bg-surface-2 text-muted`}>
                            <Clock size={16} /> {t('Kutilmoqda', 'Ожидание', 'Pending')}
                          </span>
                        );
                      }
                      if (!isFull) {
                        return (
                          <button type="button" onClick={() => requestJoinGoalPost(post.id)} className={`${base} bg-invert text-invert-ink`}>
                            <Plus size={16} strokeWidth={2.6} /> {t("Qo'shilish", 'Вступить', 'Join')}
                          </button>
                        );
                      }
                      return (
                        <span className={`${base} bg-surface-2 text-dim`}>{t("To'lgan", 'Заполнено', 'Full')}</span>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => openModal('goal-post-actions', post)}
                      aria-label={t('Boshqa amallar', 'Ещё', 'More')}
                      className="w-11 h-11 rounded-full flex items-center justify-center text-muted"
                    >
                      <MoreHorizontal size={20} />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
