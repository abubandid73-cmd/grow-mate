import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Search,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  Flame,
  BookOpen,
  Dumbbell,
  Brain,
  Users,
  Trophy,
  Target,
  Trash2,
  Edit3,
  Snowflake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const HomeScreen: React.FC = () => {
  const {
    user,
    tasks,
    toggleTask,
    deleteTask,
    goals,
    activePartner,
    checkedInToday,
    setCurrentScreen,
    setActiveThreadId,
    openModal,
    streakFreezes,
    activateStreakFreeze,
    t,
  } = useApp();

  const [showStreakDetails, setShowStreakDetails] = useState(true);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [swipedTaskId, setSwipedTaskId] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const aiBubbleDraggedRef = useRef(false);

  const primaryGoal = goals[0] || null;

  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const totalTasksCount = tasks.length;
  const completionPct =
    totalTasksCount === 0
      ? 0
      : Math.round((completedTasksCount / totalTasksCount) * 100);

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'pending' && t.completed) return false;
    if (taskFilter === 'completed' && !t.completed) return false;
    if (searchText.trim() && !t.title.toLowerCase().includes(searchText.toLowerCase())) {
      return false;
    }
    return true;
  });

  const scrollToSlide = (index: number) => {
    setActiveSlide(index);
    if (carouselRef.current) {
      const cardWidth = carouselRef.current.clientWidth * 0.92 + 12;
      carouselRef.current.scrollTo({
        left: index * cardWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleCarouselScroll = () => {
    if (!carouselRef.current) return;
    const scrollLeft = carouselRef.current.scrollLeft;
    const cardWidth = carouselRef.current.clientWidth * 0.92;
    const idx = Math.round(scrollLeft / Math.max(1, cardWidth));
    if (idx !== activeSlide && idx >= 0 && idx <= 2) {
      setActiveSlide(idx);
    }
  };

  const getTaskIcon = (category: string) => {
    switch (category) {
      case 'study':
        return <BookOpen size={15} className="text-[#111315]" />;
      case 'fitness':
        return <Dumbbell size={15} className="text-[#111315]" />;
      case 'personal':
        return <Brain size={15} className="text-[#111315]" />;
      default:
        return <Sparkles size={15} className="text-[#111315]" />;
    }
  };

  return (
    <div className="pb-4 pt-1 flex flex-col justify-between max-w-md mx-auto relative">
      {/* UPPER ATMOSPHERIC SKY SECTION */}
      <div className="space-y-3">
        {/* 1. EDITORIAL GREETING BLOCK */}
        <div className="px-5 pt-0.5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--gm-text-secondary)]">
              {t("O'sish ko'rsatkichingiz", 'Ваш обзор роста', 'YOUR GROWTH OVERVIEW')}
            </p>
            <h2 className="text-[24px] font-extrabold text-[var(--gm-text)] tracking-tight leading-tight mt-0.5">
              {t('Salom', 'Привет', 'Hello')}, {user.name.split(' ')[0] || 'Member'}
            </h2>
          </div>

          <button
            type="button"
            onClick={activateStreakFreeze}
            title={t('Streak himoyasi (Freeze)', 'Заморозка стрика', 'Streak Freeze shield')}
            className="h-8 px-2.5 rounded-full gm-bento-elevated text-[11px] font-extrabold text-[var(--gm-text)] flex items-center gap-1 whitespace-nowrap active:scale-95 transition-transform shrink-0"
          >
            <Snowflake size={12} className="text-[var(--gm-periwinkle)]" />
            <span>{streakFreezes}</span>
          </button>
        </div>

        {/* 1B. 7-DAY CALENDAR STREAK STRIP (M 30 ... S 06) */}
        <div className="px-5">
          <div className="grid grid-cols-7 gap-1.5">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => {
              const now = new Date();
              const todayIdx = (now.getDay() + 6) % 7;
              const dateObj = new Date(now);
              dateObj.setDate(now.getDate() - (todayIdx - idx));
              const dayNum = String(dateObj.getDate()).padStart(2, '0');
              const isToday = idx === todayIdx;
              const isPastStreak =
                !isToday && user.streak > 0 && idx < todayIdx && todayIdx - idx < Math.min(7, user.streak);
              return (
                <div
                  key={`${day}-${idx}`}
                  className={`py-1.5 rounded-2xl flex flex-col items-center justify-center transition-all ${
                    isToday
                      ? 'bg-[#0B1641] text-white shadow-sm'
                      : isPastStreak
                      ? 'bg-[#C5BBE6] text-[#0B1641]'
                      : 'gm-bento-card text-[var(--gm-text-secondary)]'
                  }`}
                >
                  <span className="text-[9px] font-bold opacity-80">{day}</span>
                  <span className="text-[12px] font-extrabold leading-tight mt-0.5">{dayNum}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. SMOOTH HORIZONTAL PAGEVIEW CAROUSEL (Starts at 0 Days Streak & 0% Goal) */}
        <div className="space-y-2.5">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex items-stretch gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory px-6"
          >
            {/* CARD 1: DEEP NAVY ACTIVE GOAL HERO CARD */}
            <div
              onClick={() =>
                primaryGoal
                  ? openModal('goal-milestones', primaryGoal)
                  : openModal('add-goal')
              }
              className="w-[92%] shrink-0 snap-center p-5 rounded-[22px] bg-[#0B1641] text-white cursor-pointer relative overflow-hidden shadow-md"
            >
              {/* Subtle Periwinkle Wave Graphic */}
              <svg
                viewBox="0 0 180 120"
                className="absolute right-0 bottom-0 w-40 h-28 opacity-35 pointer-events-none"
                fill="none"
              >
                <path d="M10 110 C 60 80, 100 30, 175 15" stroke="#5A65BA" strokeWidth="2.5" />
                <path d="M20 118 C 75 90, 115 45, 180 35" stroke="#C5BBE6" strokeWidth="1.8" />
                <path d="M35 122 C 90 100, 130 65, 180 55" stroke="#5A65BA" strokeWidth="1.2" />
              </svg>

              <div className="relative z-10 space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#C5BBE6]">
                  {t('FAOL MAQSAD', 'АКТИВНАЯ ЦЕЛЬ', 'ACTIVE GOAL')}
                </p>

                <h3 className="text-[20px] font-extrabold text-white tracking-tight leading-snug truncate">
                  {primaryGoal
                    ? primaryGoal.title
                    : t('Birinchi maqsadingizni qo‘shing', 'Добавьте первую цель', 'Create your first goal')}
                </h3>

                <p className="text-xs font-semibold text-[#C5BBE6]">
                  {user.streak}-{t('kunlik streak', 'дн. стрик', 'day streak')}
                </p>

                <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${primaryGoal ? primaryGoal.progress : completionPct}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full bg-[#C5BBE6] rounded-full"
                  />
                </div>

                <p className="text-[11px] font-semibold text-white/80">
                  {completedTasksCount} {t('dan', 'из', 'of')} {totalTasksCount} {t('vazifa bugun', 'задач сегодня', 'tasks today')}
                </p>
              </div>
            </div>

            {/* CARD 2: 1:1 GROWTH PARTNER (Starts at 0 Partners) */}
            <div
              onClick={() =>
                activePartner
                  ? openModal('partner-profile', activePartner)
                  : setCurrentScreen('discover')
              }
              className="zenvest-hero-card w-[92%] shrink-0 snap-center p-5 cursor-pointer relative"
            >
              <div className="relative z-10 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-white/90 shadow-2xs flex items-center justify-center text-sm">
                      🤝
                    </div>
                    <span className="text-[13px] font-bold text-[#111315]">
                      {t('1:1 O‘sish Hamrohi', '1:1 Партнер Роста', '1:1 Growth Partner')}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/80 text-[#111315] text-[11px] font-extrabold">
                    {activePartner
                      ? `${activePartner.matchScore}% ${t('mos', 'совп.', 'match')}`
                      : t('0 Hamroh', '0 Партнеров', '0 Matches')}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-[#6B7280]">
                    {t('Mas’uliyat Hamrohi', 'Напарник по целям', 'Accountability Partner')}
                  </p>
                  <p className="text-[24px] font-bold text-[#111315] tracking-tight leading-tight mt-0.5">
                    {activePartner
                      ? activePartner.name
                      : t('Hali hamroh yo‘q', 'Пока нет партнера', 'No Partner Yet')}
                  </p>
                </div>

                <div className="w-full h-1.5 bg-black/10 rounded-full overflow-hidden">
                  <div
                    style={{ width: activePartner ? '100%' : '0%' }}
                    className="h-full bg-[#10B981] rounded-full"
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <div>
                    <p className="text-[10px] font-medium text-[#6B7280]">
                      {t('Hamroh Streak', 'Стрик партнера', 'Partner Streak')}
                    </p>
                    <p className="text-[12px] font-semibold text-[#111315] mt-0.5">
                      🔥 {activePartner ? `${activePartner.streak}` : '0'} {t('Kun', 'Дней', 'Days')}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (activePartner) {
                        setActiveThreadId(activePartner.id);
                        setCurrentScreen('chat');
                      } else {
                        setCurrentScreen('discover');
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#111315] text-white text-[11px] font-bold"
                  >
                    {activePartner
                      ? t('Chatni ochish →', 'Открыть чат →', 'Open Chat →')
                      : t('Hamroh topish →', 'Найти партнера →', 'Find Partner →')}
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Page Indicator Dots */}
          <div className="flex items-center justify-center gap-1.5">
            {[0, 1].map((idx) => (
              <button
                key={idx}
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  activeSlide === idx
                    ? 'w-5 bg-[var(--gm-accent)]'
                    : 'w-1.5 bg-[var(--gm-text-muted)]/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 3. 2-BUTTON ACTION ROW: Find a partner (Navy) + Create a goal (Outlined) */}
        <div className="px-5 grid grid-cols-2 gap-2.5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setCurrentScreen('discover')}
            className="h-11 rounded-2xl bg-[#0B1641] text-white text-xs font-bold flex items-center justify-center shadow-xs"
          >
            {t('Hamroh topish', 'Найти партнера', 'Find a partner')}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => openModal('add-goal')}
            className="h-11 rounded-2xl gm-bento-card text-xs font-bold text-[var(--gm-text)] flex items-center justify-center gap-1"
          >
            <Plus size={14} className="stroke-[2.5]" />
            <span>{t('Maqsad yaratish', 'Создать цель', 'Create a goal')}</span>
          </motion.button>
        </div>
      </div>

      {/* 4. WHITE ELEVATED BOTTOM SHEET ("Daily Tasks & Activity" — Starts at 0/0 tasks • 0%) */}
      <div className="zenvest-bottom-sheet mt-4 px-6 pt-5 pb-12 flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() =>
              setTaskFilter(
                taskFilter === 'all'
                  ? 'pending'
                  : taskFilter === 'pending'
                  ? 'completed'
                  : 'all'
              )
            }
            aria-label="Filter tasks"
            className="w-8 h-8 rounded-full hover:bg-[#F2F4F7] flex items-center justify-center text-[#111315] transition-colors"
          >
            <SlidersHorizontal size={16} className="stroke-[2.1]" />
          </button>

          <div className="text-center">
            <h3 className="text-[15px] font-bold text-[#111315] tracking-tight">
              {t('Kunlik Vazifalar va Faollik', 'Задачи и Активность', 'Daily Tasks & Activity')}
            </h3>
            <p className="text-[11px] font-semibold text-[#10B981]">
              {completedTasksCount}/{totalTasksCount} {t('vazifa', 'задач', 'tasks')} • {completionPct}%
            </p>
          </div>

          <button
            onClick={() => setShowSearch(!showSearch)}
            aria-label="Search tasks"
            className="w-8 h-8 rounded-full hover:bg-[#F2F4F7] flex items-center justify-center text-[#111315] transition-colors"
          >
            <Search size={16} className="stroke-[2.1]" />
          </button>
        </div>

        {showSearch && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t(
                'Kunlik vazifalarni qidirish...',
                'Поиск ежедневных задач...',
                'Search your daily tasks...'
              )}
              className="w-full h-9 px-3.5 rounded-full bg-[#F2F4F7] text-xs text-[#111315] placeholder:text-[#6B7280] focus:outline-none"
            />
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#6B7280]">
            {t('Bugun', 'Сегодня', 'Today')} ({filteredTasks.length})
          </span>
          <button
            type="button"
            onClick={() => openModal('checkin-proof')}
            className="text-[11px] font-bold text-[#111315] hover:underline flex items-center gap-1"
          >
            <Flame size={12} className="text-[#10B981]" />
            <span>
              {checkedInToday
                ? t('Check-in bajarildi ✓ (Isbot yuborish)', 'Check-in выполнен ✓', 'Streak Checked In ✓')
                : t('Kunlik Check-in + Isbot (+50 XP)', 'Check-in + Отчет (+50 XP)', 'Daily Check-in + Proof (+50 XP)')}
            </span>
          </button>
        </div>

        {/* Clean Empty State when 0 Tasks exist */}
        {filteredTasks.length === 0 ? (
          <div className="p-6 rounded-3xl bg-[#F2F4F7]/70 text-center space-y-3 my-2">
            <div className="w-12 h-12 rounded-full bg-white mx-auto flex items-center justify-center text-[#111315] shadow-2xs">
              <Target size={20} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#111315]">
                {t('Hali kunlik vazifalar yo‘q', 'Пока нет ежедневных задач', 'No daily tasks yet')}
              </p>
              <p className="text-xs font-medium text-[#6B7280] max-w-[240px] mx-auto">
                {t(
                  '0 dan boshlash uchun birinchi vazifangizni qo‘shing yoki AI yordamida reja tuzing.',
                  'Начните с нуля: добавьте первую задачу или создайте ИИ-план роста.',
                  'Start from zero by adding your first daily task or generating an AI growth plan.'
                )}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                onClick={() => openModal('quick-add')}
                className="px-4 py-2 rounded-full bg-[#111315] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
              >
                <Plus size={14} />
                <span>{t('Vazifa qo‘shish', 'Добавить задачу', 'Add First Task')}</span>
              </button>
              <button
                onClick={() => openModal('add-goal')}
                className="px-4 py-2 rounded-full bg-white text-[#111315] text-xs font-bold border border-black/10"
              >
                {t('+ Maqsad qo‘shish', '+ Добавить цель', '+ Add Goal')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((task) => {
              const isSwiped = swipedTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className="relative overflow-hidden rounded-2xl"
                >
                  {/* Revealed Swipe Actions (Edit & Delete) */}
                  <div className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-1.5 z-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSwipedTaskId(null);
                        openModal('task-detail', task);
                      }}
                      aria-label="Edit task"
                      className="w-11 h-11 rounded-2xl bg-[#4778F5] text-white flex items-center justify-center shadow-xs active:scale-95 transition-transform"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSwipedTaskId(null);
                        deleteTask(task.id);
                      }}
                      aria-label="Delete task"
                      className="w-11 h-11 rounded-2xl bg-[#E45D65] text-white flex items-center justify-center shadow-xs active:scale-95 transition-transform"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* Draggable Task Row */}
                  <motion.div
                    drag="x"
                    dragConstraints={{ left: -104, right: 0 }}
                    dragElastic={0.12}
                    animate={{ x: isSwiped ? -104 : 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    onDragEnd={(_e, info) => {
                      if (info.offset.x < -38 || info.velocity.x < -250) {
                        setSwipedTaskId(task.id);
                      } else {
                        setSwipedTaskId(null);
                      }
                    }}
                    onClick={() => {
                      if (isSwiped) {
                        setSwipedTaskId(null);
                      } else {
                        toggleTask(task.id);
                      }
                    }}
                    className="relative z-10 gm-bento-card flex items-center justify-between gap-3 py-2.5 px-3 rounded-2xl cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                          task.completed
                            ? 'bg-[#0B1641] text-white'
                            : 'border border-[var(--gm-card-border)] bg-[var(--gm-canvas)] text-transparent'
                        }`}
                      >
                        <Check size={14} className="stroke-[3]" />
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-bold truncate transition-colors ${
                            task.completed ? 'text-[var(--gm-text-muted)] line-through' : 'text-[var(--gm-text)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] font-medium text-[var(--gm-text-secondary)] mt-0.5 truncate">
                          {task.duration || '30 min'} • 🕒 {task.time || '08:30 AM'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pr-1">
                      <p
                        className={`text-[11px] font-extrabold ${
                          task.completed ? 'text-[var(--gm-accent-text)]' : 'text-[var(--gm-text-muted)]'
                        }`}
                      >
                        {task.completed
                          ? t('Bajarildi', 'Выполнено', 'Completed')
                          : t('← Surish', '← Свайп', '← Swipe')}
                      </p>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DRAGGABLE FLOATING AI PLANNER CIRCLE */}
      <motion.button
        type="button"
        drag
        dragMomentum={false}
        whileDrag={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        onDragStart={() => {
          aiBubbleDraggedRef.current = true;
        }}
        onDragEnd={() => {
          setTimeout(() => {
            aiBubbleDraggedRef.current = false;
          }, 120);
        }}
        onClick={() => {
          if (!aiBubbleDraggedRef.current) {
            setCurrentScreen('ai');
          }
        }}
        aria-label="Open AI Planner"
        title={t('AI Reja (Surib joylashtiring)', 'ИИ План (Перетащите)', 'AI Planner (Drag anywhere)')}
        className="fixed right-4 bottom-24 z-30 w-13 h-13 p-3.5 rounded-full bg-[#0B1641] text-white shadow-[0_10px_28px_rgba(11,22,65,0.35)] border border-[#C5BBE6]/40 flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        <Sparkles size={20} className="stroke-[2.3] text-[#C5BBE6]" />
      </motion.button>
    </div>
  );
};
