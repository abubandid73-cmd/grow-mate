import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Clock, Plus, Search, Target, MessageSquare, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { uzbekRegions } from '../services/initialData';
import { GoalPost } from '../types';
import { Photo, postLook, postMembers, postTopic } from '../components/goalpost/look';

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
    language,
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
          onClick={() => setCurrentScreen('create')}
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
        <section className="gm-card p-5">
          <h2 className="text-[18px] font-extrabold tracking-tight">
            {t('Sizga qo‘shilmoqchi', 'Хотят к вам', 'Want to join you')}{' '}
            <span className="text-amber tabular">{myIncomingGoalRequests.length}</span>
          </h2>
          <ul className="mt-4 space-y-5">
            {myIncomingGoalRequests.map(({ post, req }) => (
              <li key={`${post.id}-${req.userId}`}>
                <div className="flex items-center gap-3">
                  <Photo name={req.userName} seed={req.userId} src={req.userAvatar} size={44} />
                  <div className="min-w-0 leading-tight">
                    <p className="text-[16px] font-bold truncate">
                      {req.userName}
                      {req.userAge ? `, ${req.userAge}` : ''}
                    </p>
                    <p className="mt-0.5 text-[14px] text-muted truncate">{post.title}</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => acceptGoalJoinRequest(post.id, req.userId)}
                    className="flex-1 h-11 rounded-full bg-invert text-invert-ink text-[15px] font-bold active:scale-95 transition-transform"
                  >
                    {t('Qabul qilish', 'Принять', 'Accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectGoalJoinRequest(post.id, req.userId)}
                    className="h-11 px-5 rounded-full text-muted text-[15px] font-bold active:scale-95 transition-transform"
                  >
                    {t('Rad etish', 'Отклонить', 'Decline')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Results header + filters */}
      <div className="pt-1 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[22px] font-extrabold text-ink tracking-tight">
            {t("E'lonlar", 'Объявления', 'Goal posts')}{' '}
            <span className="text-muted tabular">{filteredPosts.length}</span>
          </h2>
          <span className="text-[13px] font-semibold text-muted tabular">
            {t(`${usedSlots}/${maxSlots} joy band`, `${usedSlots}/${maxSlots} слотов`, `${usedSlots}/${maxSlots} slots`)}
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
                  ...allRegions.map((reg) => ({ v: reg, l: reg })),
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
              onClick={() => setCurrentScreen('create')}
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
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const { icon: Icon, bg } = postLook(post);
            const members = postMembers(post, user, people);
            const spotsLeft = Math.max(0, post.peopleNeeded - members.length);
            const isSaved = savedPostIds.includes(post.id);
            const isAuthor = isSameUser(post.authorId);
            const isMember = members.some((m) => m.mine);
            const isPending = (post.pendingRequests || []).some((r) => isSameUser(r.userId));
            const pendingCount = post.pendingRequests?.length || 0;
            const action =
              'h-11 px-4 rounded-full text-[15px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition-transform';

            return (
              <motion.article
                key={post.id}
                whileTap={{ scale: 0.985 }}
                onClick={() => openModal('goal-post-detail', post)}
                className="gm-card overflow-hidden cursor-pointer"
              >
                <div className="relative overflow-hidden px-5 pt-4 pb-5 text-white" style={{ background: bg }}>
                  <Icon aria-hidden size={150} strokeWidth={1.2} className="absolute -right-7 -bottom-9 text-white/[0.14] rotate-[-10deg]" />
                  <div className="relative flex items-center justify-between gap-3">
                    <p className="min-w-0 text-[14px] font-bold text-white/85 truncate">
                      {postTopic(post, language)}
                      {post.boosted && ' · TOP'}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaveGoalPost(post.id);
                      }}
                      aria-label={t('Saqlash', 'Сохранить', 'Save')}
                      aria-pressed={isSaved}
                      className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center shrink-0"
                    >
                      <Bookmark size={21} className={isSaved ? 'fill-current' : ''} />
                    </button>
                  </div>
                  <h3 className="relative mt-3 text-[23px] leading-[1.15] font-extrabold tracking-tight line-clamp-3 break-words text-balance">{post.title}</h3>
                  <p className="relative mt-2 text-[15px] font-semibold text-white/85">
                    {post.durationDays} {t('kun', 'дней', 'days')} · {post.format === 'online' ? t('Onlayn', 'Онлайн', 'Online') : post.location}
                  </p>
                </div>

                <div className="px-5 py-4 flex items-center gap-3">
                  <div className="flex -space-x-2.5 shrink-0">
                    {members.slice(0, 3).map((m) => (
                      <Photo key={m.id} name={m.name} seed={m.id} src={m.avatar} size={40} className="ring-[3px] ring-[var(--surface)]" />
                    ))}
                  </div>
                  <div className="flex-1 min-w-0 leading-tight">
                    <p className="text-[15px] font-bold truncate">{members[0].mine ? t('Sizniki', 'Ваше', 'Yours') : members[0].name}</p>
                    <p className="mt-0.5 text-[14px] text-muted truncate">
                      {spotsLeft > 0
                        ? t(`${spotsLeft} joy bo‘sh`, `мест: ${spotsLeft}`, `${spotsLeft} open`)
                        : t('Guruh to‘ldi', 'Группа собрана', 'Full')}
                    </p>
                  </div>
                  <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                    {isAuthor && pendingCount > 0 ? (
                      <button type="button" onClick={() => openModal('goal-post-detail', post)} className={`${action} bg-amber-soft text-amber`}>
                        <Bell size={16} /> {pendingCount} {t('so‘rov', 'запр.', 'req.')}
                      </button>
                    ) : isMember ? (
                      <button type="button" onClick={() => openGoalGroupChat(post.id)} className={`${action} bg-surface-2 text-ink`}>
                        <MessageSquare size={16} /> {t('Chat', 'Чат', 'Chat')}
                      </button>
                    ) : isPending ? (
                      <span className={`${action} text-muted !px-0`}>
                        <Clock size={16} /> {t('Kutilmoqda', 'Ожидание', 'Pending')}
                      </span>
                    ) : spotsLeft > 0 ? (
                      <button type="button" onClick={() => requestJoinGoalPost(post.id)} className={`${action} bg-invert text-invert-ink`}>
                        {t('Qo‘shilish', 'Вступить', 'Join')}
                      </button>
                    ) : null}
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
