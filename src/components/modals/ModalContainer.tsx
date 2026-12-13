import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  MapPin,
  Clock,
  Users,
  Bookmark,
  Trophy,
  Trash2,
  ShieldAlert,
  Sparkles,
  WifiOff,
  Activity,
  Heart,
  Share2,
  Edit3,
  MessageCircle,
  Plus,
  Play,
  LogOut,
  KeyRound,
  HelpCircle,
  Monitor,
  Sun,
  Moon,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InviteFriendSheet, InviteSheet } from './InviteSheets';
import { REMINDER_TIMES, goalCategories, reminderTimeOf, uzbekRegions } from '../../services/initialData';
import { getAnalyticsLog } from '../../services/analytics';
import { apiPageUrl, openExternalPage } from '../../services/firebase';
import { timeAgo } from '../../services/format';
import { WallpaperType, TaskPriority, AIPlanRoutineItem, MatchPreferences } from '../../types';
import { canonicalRegion, regionLabel } from '../../services/regions';

export const ModalContainer: React.FC = () => {
  const {
    activeModal,
    closeModal,
    modalPayload,
    openModal,
    tasks,
    addTask,
    toggleTask,
    startTask,
    updateTask,
    deleteTask,
    addCalendarEvent,
    projects,
    addProject,
    updateProject,
    deleteProject,
    goals,
    addGoal,
    deleteGoal,
    updateGoalProgress,
    togglePauseGoal,
    addGoalMilestone,
    toggleGoalMilestone,
    deleteGoalMilestone,
    createTeam,
    updateTeam,
    deleteTeam,
    inviteTeamMember,
    user,
    updateUser,
    logout,
    deleteAccount,
    people,
    connectionStates,
    sendConnectionRequest,
    cancelConnectionRequest,
    endPartnership,
    schedulePartnerCheckIn,
    blockedUserIds,
    blockUser,
    unblockUser,
    reportUser,
    goalPosts,
    setEditingGoalPost,
    deleteGoalPost,
    toggleJoinGoalPost,
    requestJoinGoalPost,
    cancelGoalJoinRequest,
    acceptGoalJoinRequest,
    rejectGoalJoinRequest,
    leaveGoalPost,
    openGoalGroupChat,
    toggleLikeGoalPost,
    addGoalPostComment,
    shareGoalPost,
    savedPostIds,
    toggleSaveGoalPost,
    matchPreferences,
    updateMatchPreferences,
    activeAIPlan,
    setActiveAIPlan,
    updateAIRoutineItem,
    deleteAIRoutineItem,
    notifications,
    markAllNotificationsRead,
    deleteNotification,
    openNotification,
    notificationSettings,
    updateNotificationSettings,
    claimBadgeReward,
    subscription,
    selectSubscriptionPlan,
    cancelSubscription,
    resetAllData,
    showToast,
    wallpaper,
    setWallpaper,
    themePreference,
    setThemePreference,
    isOffline,
    setIsOffline,
    setCurrentScreen,
    setActiveThreadId,
    language,
    setLanguage,
    t,
    customCategories,
    addCustomCategory,
    customSubcategories,
    addCustomSubcategory,
    customLocations,
    addCustomLocation,
    streakFreezes,
    aiBonusCredits,
    buyXpShopItem,
    leaderboardUsers,
  } = useApp();

  // Task quick-add / edit states
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDuration, setTaskDuration] = useState('30 min');
  const [customTaskDuration, setCustomTaskDuration] = useState('');
  const [taskTime, setTaskTime] = useState('05:00 PM');
  const [taskDate, setTaskDate] = useState('2026-11-01');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskShared, setTaskShared] = useState(true);

  // All-tasks filter/sort states
  const [allTasksFilter, setAllTasksFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [allTasksSort, setAllTasksSort] = useState<'priority' | 'date'>('priority');

  // Team create / edit states
  const [teamName, setTeamName] = useState('');
  const [teamGoal, setTeamGoal] = useState('');
  const [teamCategory, setTeamCategory] = useState('education');
  const [customTeamCategory, setCustomTeamCategory] = useState('');
  const [teamLocation, setTeamLocation] = useState('Toshkent');
  const [customTeamLocation, setCustomTeamLocation] = useState('');
  const [teamCapacity, setTeamCapacity] = useState(8);

  // Profile edit states
  const [editName, setEditName] = useState(user.name);
  const [editUsername, setEditUsername] = useState(user.username);
  const [editLocation, setEditLocation] = useState(user.location || "Farg'ona, Farg'ona");
  const [editBio, setEditBio] = useState(user.bio);
  const [editAge, setEditAge] = useState(String(user.age || 18));
  const [editAvailability, setEditAvailability] = useState(user.availability || '60 daqiqa / kun');

  // Comment state for goal-post-detail
  const [commentText, setCommentText] = useState('');

  // Match preferences form state
  const [prefMinAge, setPrefMinAge] = useState(matchPreferences.minAge);
  const [prefMaxAge, setPrefMaxAge] = useState(matchPreferences.maxAge);
  const [prefLanguage, setPrefLanguage] = useState(matchPreferences.language);
  const [prefAvailability, setPrefAvailability] = useState(matchPreferences.availability);
  const [prefCommitment, setPrefCommitment] = useState<MatchPreferences['commitmentLevel']>(
    matchPreferences.commitmentLevel
  );

  // Check-in form state
  const [checkInDateTime, setCheckInDateTime] = useState('Bugun, 20:00');
  const [checkInTopic, setCheckInTopic] = useState('Kunlik natijalar va ertangi reja');

  // Calendar event form state
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('2026-11-01');
  const [eventTime, setEventTime] = useState('18:00');
  const [eventDuration, setEventDuration] = useState('45 min');
  const [customEventDuration, setCustomEventDuration] = useState('');

  // Project create / edit form state
  const [projTitle, setProjTitle] = useState('');
  const [projTotalTasks, setProjTotalTasks] = useState(10);
  const [projShared, setProjShared] = useState(false);

  // Goal create & milestone state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategoryId, setGoalCategoryId] = useState('education');
  const [customGoalCategory, setCustomGoalCategory] = useState('');
  const [goalSubcategoryId, setGoalSubcategoryId] = useState('data');
  const [customGoalSubcategory, setCustomGoalSubcategory] = useState('');
  const [goalLocation, setGoalLocation] = useState('Toshkent');
  const [customGoalLocation, setCustomGoalLocation] = useState('');
  const [goalTotalSessions, setGoalTotalSessions] = useState(20);
  const [milestoneTitle, setMilestoneTitle] = useState('');

  // AI Routine item edit/add state
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineDuration, setRoutineDuration] = useState('30 daqiqa');
  const [routineTime, setRoutineTime] = useState('08:00');
  const [routineFrequency, setRoutineFrequency] = useState<AIPlanRoutineItem['frequency']>('Daily');

  // Support / Feedback state
  const [supportMsg, setSupportMsg] = useState('');

  // Change password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [showPwdForm, setShowPwdForm] = useState(false);

  // Check-in Proof state
  const [paymentMethod, setPaymentMethod] = useState<'click' | 'payme' | 'uzum' | 'visa'>('click');

  // Account deletion is two-step: first tap asks, second tap deletes.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    if (activeModal !== 'settings') setConfirmDelete(false);
  }, [activeModal]);

  // Sync modal payload into local form state when modal opens
  useEffect(() => {
    if (activeModal === 'edit-profile') {
      setEditName(user.name);
      setEditUsername(user.username);
      setEditLocation(user.location || "Farg'ona, Farg'ona");
      setEditBio(user.bio);
      setEditAge(String(user.age || 18));
      setEditAvailability(user.availability || '60 daqiqa / kun');
    } else if (activeModal === 'task-detail' && modalPayload) {
      setTaskTitle(modalPayload.title || '');
      const presetDurations = ['15 min', '20 min', '30 min', '45 min', '60 min', '90 min', '120 min'];
      if (presetDurations.includes(modalPayload.duration)) {
        setTaskDuration(modalPayload.duration);
        setCustomTaskDuration('');
      } else if (modalPayload.duration) {
        setTaskDuration('other');
        setCustomTaskDuration(modalPayload.duration);
      } else {
        setTaskDuration('30 min');
        setCustomTaskDuration('');
      }
      setTaskTime(modalPayload.time || '05:00 PM');
      setTaskDate(modalPayload.date || '2026-11-01');
      setTaskPriority(modalPayload.priority || 'medium');
      setTaskShared(Boolean(modalPayload.isSharedWithPartner));
    } else if (activeModal === 'edit-team' && modalPayload) {
      setTeamName(modalPayload.name || '');
      setTeamGoal(modalPayload.goal || '');
      if (goalCategories.some((c) => c.id === modalPayload.categoryId)) {
        setTeamCategory(modalPayload.categoryId);
        setCustomTeamCategory('');
      } else if (modalPayload.categoryId) {
        setTeamCategory('other');
        setCustomTeamCategory(modalPayload.categoryId);
      } else {
        setTeamCategory('education');
      }
      if (uzbekRegions.includes(canonicalRegion(modalPayload.location))) {
        setTeamLocation(canonicalRegion(modalPayload.location));
        setCustomTeamLocation('');
      } else if (modalPayload.location) {
        setTeamLocation('other');
        setCustomTeamLocation(modalPayload.location);
      } else {
        setTeamLocation('Toshkent');
      }
      setTeamCapacity(modalPayload.capacity || 8);
    } else if (activeModal === 'project-options' && modalPayload) {
      setProjTitle(modalPayload.title || '');
      setProjTotalTasks(modalPayload.totalTasks || 10);
      setProjShared(Boolean(modalPayload.isShared));
    } else if (activeModal === 'edit-routine') {
      if (modalPayload && modalPayload.id) {
        setRoutineTitle(modalPayload.title || '');
        setRoutineDuration(modalPayload.duration || '30 daqiqa');
        setRoutineTime(modalPayload.time || '08:00');
        setRoutineFrequency(modalPayload.frequency || 'Daily');
      } else {
        setRoutineTitle('');
        setRoutineDuration('30 daqiqa');
        setRoutineTime('08:00');
        setRoutineFrequency('Daily');
      }
    } else if (activeModal === 'match-preferences') {
      setPrefMinAge(matchPreferences.minAge);
      setPrefMaxAge(matchPreferences.maxAge);
      setPrefLanguage(matchPreferences.language);
      setPrefAvailability(matchPreferences.availability);
      setPrefCommitment(matchPreferences.commitmentLevel);
    }
  }, [activeModal, modalPayload, user, matchPreferences]);

  if (!activeModal) return null;

  const analyticsEvents = getAnalyticsLog().slice(-6).reverse();

  // Live lookup for goal post / goal / project so updates reflect immediately inside open modal
  const liveGoalPost =
    (activeModal === 'goal-post-detail' || activeModal === 'goal-post-actions') && modalPayload
      ? goalPosts.find((p) => p.id === modalPayload.id) || modalPayload
      : null;

  const liveGoal =
    activeModal === 'goal-milestones' && modalPayload
      ? goals.find((g) => g.id === modalPayload.id) || modalPayload
      : null;

  const liveProject =
    activeModal === 'project-options' && modalPayload
      ? projects.find((p) => p.id === modalPayload.id) || modalPayload
      : null;

  const isSameUser = (id?: string) =>
    Boolean(id && (id === user.id || (user.uid && id === user.uid)));

  const getAuthorName = (authorId: string) => {
    if (isSameUser(authorId)) return user.name;
    if (liveGoalPost?.authorId === authorId && liveGoalPost.authorName) {
      return liveGoalPost.authorName;
    }
    return people.find((p) => p.id === authorId)?.name || 'Grow Mate User';
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-md">
        <div className="absolute inset-0" onClick={closeModal} />

        <motion.div
          initial={{ y: '100%', opacity: 0.5 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="relative w-full max-w-md bg-surface border-t sm:border border-line rounded-t-[32px] sm:rounded-[32px] px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar"
        >
          {/* Grabber */}
          <div className="w-11 h-1.5 bg-surface-3 rounded-full mx-auto mb-4 shrink-0" />

          {/* Header */}
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="text-[22px] font-extrabold text-ink tracking-tight leading-tight">
              {activeModal === 'goal-post-detail' && t('Maqsad tafsilotlari', 'Детали цели', 'Goal Details')}
              {activeModal === 'goal-post-actions' && t("E'lon amallari", 'Действия', 'Post Actions')}
              {activeModal === 'invite' && t('Sizga taklif bor', 'Вас пригласили', 'You are invited')}
              {activeModal === 'invite-friend' && t('Do‘stni taklif qilish', 'Пригласить друга', 'Invite a friend')}
              {activeModal === 'partner-profile' && t('Sherik profili', 'Профиль партнера', 'Partner Profile')}
              {activeModal === 'why-match' && t('Nega bu sherik mos?', 'Почему этот партнер подходит?', 'Why This Match?')}
              {activeModal === 'match-preferences' && t('Sherik tanlash mezonlari', 'Критерии подбора', 'Match Preferences')}
              {activeModal === 'create-team' && t('Yangi klub yaratish', 'Создать новый клуб', 'Create New Club')}
              {activeModal === 'edit-team' && t('Klubni tahrirlash', 'Редактировать клуб', 'Edit Club')}
              {activeModal === 'invite-member' && t("Jamoaga a'zo taklif qilish", 'Пригласить в клуб', 'Invite Member')}
              {activeModal === 'schedule-checkin' && t('Check-in belgilash', 'Назначить Check-in', 'Schedule Check-in')}
              {activeModal === 'report-block' && t('Xavfsizlik va Shikoyat', 'Безопасность и жалоба', 'Report & Block')}
              {activeModal === 'quick-add' && t("Bugungi vazifa qo'shish", 'Добавить задачу на сегодня', 'Add Daily Task')}
              {activeModal === 'task-detail' && t('Vazifani tahrirlash', 'Редактировать задачу', 'Edit Task')}
              {activeModal === 'all-tasks' && t('Barcha vazifalar', 'Все задачи', 'All Tasks')}
              {activeModal === 'add-event' && t("Kalendarga tadbir qo'shish", 'Добавить событие', 'Add Calendar Event')}
              {activeModal === 'add-project' && t('Yangi loyiha yaratish', 'Создать проект', 'Create New Project')}
              {activeModal === 'project-options' && t('Loyiha boshqaruvi', 'Управление проектом', 'Manage Project')}
              {activeModal === 'add-goal' && t("Yangi maqsad qo'shish", 'Добавить новую цель', 'Add New Goal')}
              {activeModal === 'goal-milestones' && t('Maqsad bosqichlari', 'Этапы цели', 'Goal Milestones')}
              {activeModal === 'edit-routine' &&
                (modalPayload?.id
                  ? t('Qadamni tahrirlash', 'Редактировать шаг', 'Edit Milestone')
                  : t("Yangi qadam qo'shish", 'Добавить шаг', 'Add Milestone'))}
              {activeModal === 'friends-list' && t("Do'stlar va sheriklar", 'Друзья и партнеры', 'Friends & Partners')}
              {activeModal === 'notifications' && t('Bildirishnomalar', 'Уведомления', 'Notifications')}
              {activeModal === 'edit-profile' && t('Profilni tahrirlash', 'Редактировать профиль', 'Edit Profile')}
              {activeModal === 'support' && t("Qo'llab-quvvatlash markazi", 'Центр поддержки', 'Help & Support')}
              {activeModal === 'about' && t('Ilova haqida', 'О приложении', 'About Grow Mate')}
              {activeModal === 'settings' && t('Sozlamalar va Tizim', 'Настройки и система', 'Settings & System')}
              {activeModal === 'pro' && t('Grow Mate PRO 👑', 'Grow Mate PRO 👑', 'Grow Mate PRO 👑')}
              {activeModal === 'xp-shop' && t("⚡ XP Do'koni (XP Shop)", '⚡ Магазин XP', '⚡ XP Reward Shop')}
              {activeModal === 'badge-detail' && t('Yutuq tafsiloti', 'Детали достижения', 'Achievement Detail')}
              {activeModal === 'leaderboard' && t('Foydalanuvchilar Reytingi 🏆', 'Рейтинг участников 🏆', 'Live Leaderboard 🏆')}
            </h2>

            <button
              onClick={closeModal}
              aria-label="Yopish"
              className="w-11 h-11 shrink-0 rounded-full bg-surface-2 flex items-center justify-center text-muted hover:text-ink active:scale-95 transition-transform"
            >
              <X size={20} />
            </button>
          </div>

          {/* 1. GOAL POST DETAIL MODAL (with Likes, Comments, Share, Edit/Delete) */}
          {activeModal === 'goal-post-detail' && liveGoalPost && (
            <div className="pt-2 space-y-4 -mb-[max(20px,env(safe-area-inset-bottom))]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[14px] font-bold text-accent bg-accent-soft px-3 py-1 rounded-full">
                    {goalCategories.find((c) => c.id === liveGoalPost.categoryId)?.label[language] ||
                      liveGoalPost.categoryId ||
                      t('Maqsad', 'Цель', 'Goal')}
                  </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleLikeGoalPost(liveGoalPost.id)}
                    className={`h-11 px-3.5 rounded-full border flex items-center gap-1 text-[15px] font-bold ${
                      liveGoalPost.likedByIds?.includes(user.id)
                        ? 'bg-coral-soft border-coral/30 text-coral'
                        : 'bg-surface-2 border-line text-muted'
                    }`}
                  >
                    <Heart
                      size={18}
                      className={liveGoalPost.likedByIds?.includes(user.id) ? 'fill-current' : ''}
                    />
                    <span>{liveGoalPost.likedByIds?.length || 0}</span>
                  </button>

                  <button
                    onClick={() => shareGoalPost(liveGoalPost.id)}
                    aria-label="Ulashish"
                    className="w-11 h-11 flex items-center justify-center rounded-full border bg-surface-2 border-line text-muted hover:text-ink"
                  >
                    <Share2 size={18} />
                  </button>

                  <button
                    onClick={() => toggleSaveGoalPost(liveGoalPost.id)}
                    aria-label="Saqlash"
                    className={`w-11 h-11 flex items-center justify-center rounded-full border ${
                      savedPostIds.includes(liveGoalPost.id)
                        ? 'bg-accent-soft border-accent text-accent'
                        : 'bg-surface-2 border-line text-muted'
                    }`}
                  >
                    <Bookmark
                      size={18}
                      className={savedPostIds.includes(liveGoalPost.id) ? 'fill-current' : ''}
                    />
                  </button>
                </div>
                </div>
                <h3 className="mt-3 text-[24px] leading-tight font-extrabold tracking-tight text-ink break-words">{liveGoalPost.title}</h3>
                <p className="mt-1.5 text-[15px] text-muted">
                  <b className="text-ink">{getAuthorName(liveGoalPost.authorId)}</b> ·{' '}
                  {timeAgo(liveGoalPost.createdAt, language) || liveGoalPost.createdAt}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="min-w-0 px-2 py-3.5 rounded-[18px] bg-surface-2 text-center">
                  <MapPin size={18} className="mx-auto text-accent mb-1.5" />
                  <p className="text-[16px] font-bold text-ink truncate">
                    {liveGoalPost.format === 'online' ? t('Onlayn', 'Онлайн', 'Online') : regionLabel(liveGoalPost.location, language)}
                  </p>
                  <p className="text-[13px] text-muted">{t('Joy', 'Место', 'Place')}</p>
                </div>
                <div className="min-w-0 px-2 py-3.5 rounded-[18px] bg-surface-2 text-center">
                  <Clock size={18} className="mx-auto text-accent mb-1.5" />
                  <p className="text-[15px] font-bold text-ink">
                    {liveGoalPost.durationDays} {t('kun', 'дней', 'days')}
                  </p>
                  <p className="text-[13px] text-muted">{t('Muddat', 'Срок', 'Length')}</p>
                </div>
                <div className="min-w-0 px-2 py-3.5 rounded-[18px] bg-surface-2 text-center">
                  <Users size={18} className="mx-auto text-accent mb-1.5" />
                  <p className="text-[15px] font-bold text-ink">
                    {liveGoalPost.memberIds?.length || 1}/{liveGoalPost.peopleNeeded}
                  </p>
                  <p className="text-[13px] text-muted">{t('A’zolar', 'Участники', 'Members')}</p>
                </div>
              </div>

              {/* Accepted Group Members List */}
              {(() => {
                const memberIds: string[] =
                  liveGoalPost.memberIds && liveGoalPost.memberIds.length > 0
                    ? liveGoalPost.memberIds
                    : [liveGoalPost.authorId];
                const allIds: string[] = Array.from(
                  new Set([liveGoalPost.authorId, ...memberIds])
                );
                const resolved = allIds.map((mid) => {
                  const meta = (liveGoalPost.members || []).find((m: any) => m.id === mid);
                  const peer = people.find((p) => p.id === mid);
                  const isOwner = mid === liveGoalPost.authorId;
                  const isMe = isSameUser(mid);
                  const name = isMe
                    ? user.name
                    : meta?.name ||
                      (isOwner ? liveGoalPost.authorName : undefined) ||
                      peer?.name ||
                      'Grow Mate User';
                  const avatar = isMe
                    ? user.avatar
                    : meta?.avatar || (isOwner ? liveGoalPost.authorAvatar : undefined) || peer?.avatar;
                  return { id: mid, name, avatar, isOwner, isMe, location: peer?.location };
                });

                return (
                  <div className="p-4 rounded-[22px] bg-surface-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-extrabold text-ink">
                        {t("Guruh a'zolari", 'Участники группы', 'Group Members')}
                      </span>
                      <span className="text-[14px] font-bold text-muted">
                        {resolved.length}/{liveGoalPost.peopleNeeded}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {resolved.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-3"
                        >
                          <div className="w-10 h-10 rounded-full bg-invert text-invert-ink flex items-center justify-center text-[13px] font-bold shrink-0 overflow-hidden">
                            {m.avatar && !m.avatar.includes('unsplash') ? (
                              <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{(m.name || 'M').trim().charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-bold text-ink truncate">
                              {m.name}
                              {m.isMe ? ` (${t('Siz', 'Вы', 'You')})` : ''}
                            </p>
                            {m.location && (
                              <p className="text-[13px] text-muted truncate">{regionLabel(m.location, language)}</p>
                            )}
                          </div>
                          <span
                            className={`text-[14px] font-semibold shrink-0 ${m.isOwner ? 'text-amber' : 'text-muted'}`}
                          >
                            {m.isOwner ? t('Muallif', 'Автор', 'Author') : t("A'zo", 'Участник', 'Member')}
                          </span>
                        </div>
                      ))}
                      {resolved.length < liveGoalPost.peopleNeeded && (
                        <p className="text-[14px] text-muted">
                          {t(
                            `Yana ${liveGoalPost.peopleNeeded - resolved.length} ta bo'sh joy bor`,
                            `Осталось мест: ${liveGoalPost.peopleNeeded - resolved.length}`,
                            `${liveGoalPost.peopleNeeded - resolved.length} spots left`
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="p-4 rounded-[22px] bg-surface-2 space-y-1.5">
                <span className="text-[15px] font-extrabold text-ink">{t('Tavsif', 'Описание', 'Description')}</span>
                <p className="text-[16px] text-ink leading-relaxed whitespace-pre-line break-words">
                  {liveGoalPost.description}
                </p>
              </div>

              {/* Author's Pending Join Requests Panel */}
              {isSameUser(liveGoalPost.authorId) &&
                (liveGoalPost.pendingRequests?.length || 0) > 0 && (
                  <div className="p-4 rounded-[22px] bg-amber-soft space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[15px] font-extrabold text-ink">
                        {t(
                          `Qo'shilish so'rovlari (${liveGoalPost.pendingRequests?.length || 0})`,
                          `Запросы на вступление (${liveGoalPost.pendingRequests?.length || 0})`,
                          `Pending Requests (${liveGoalPost.pendingRequests?.length || 0})`
                        )}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {(liveGoalPost.pendingRequests || []).map((req: any) => (
                        <div
                          key={req.userId}
                          className="space-y-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-invert text-invert-ink flex items-center justify-center font-bold text-[13px] shrink-0 overflow-hidden">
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
                                {req.userAge ? `, ${req.userAge}` : ''}
                              </p>
                              <p className="text-[13px] text-muted truncate">
                                {regionLabel(req.userLocation || 'Toshkent', language)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => acceptGoalJoinRequest(liveGoalPost.id, req.userId)}
                              className="flex-1 h-11 rounded-full bg-invert text-invert-ink text-[15px] font-bold"
                            >
                              {t('Qabul qilish', 'Принять', 'Accept')}
                            </button>
                            <button
                              onClick={() => rejectGoalJoinRequest(liveGoalPost.id, req.userId)}
                              className="flex-1 h-11 rounded-full bg-surface text-ink text-[15px] font-bold"
                            >
                              {t('Rad etish', 'Отклонить', 'Decline')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Comments Section */}
              <div className="space-y-2">
                <span className="text-[15px] font-bold text-ink">
                  {t('Izohlar', 'Комментарии', 'Comments')} ({liveGoalPost.comments?.length || 0})
                </span>
                <div className="space-y-2">
                  {(liveGoalPost.comments || []).map(
                    (c: { id: string; authorName: string; text: string; createdAt: string }) => (
                      <div
                        key={c.id}
                        className="px-4 py-3 rounded-[18px] bg-surface-2 text-[15px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-ink">{c.authorName}</span>
                          <span className="text-[13px] text-muted">{timeAgo(c.createdAt, language) || c.createdAt}</span>
                        </div>
                        <p className="text-[15px] text-ink mt-0.5 break-words">{c.text}</p>
                      </div>
                    )
                  )}
                  {(!liveGoalPost.comments || liveGoalPost.comments.length === 0) && (
                    <p className="text-[15px] text-muted">{t('Birinchi bo‘lib izoh qoldiring!', 'Оставьте первый комментарий!', 'Be the first to comment!')}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && commentText.trim()) {
                        addGoalPostComment(liveGoalPost.id, commentText);
                        setCommentText('');
                      }
                    }}
                    placeholder={t('Izoh yozing…', 'Комментарий…', 'Write a comment…')}
                    className="flex-1 min-w-0 h-12 px-4 rounded-full bg-surface-2 border border-line text-[16px] scroll-mb-28 focus:outline-none focus:border-accent"
                  />
                  <button
                    onClick={() => {
                      if (!commentText.trim()) return;
                      addGoalPostComment(liveGoalPost.id, commentText);
                      setCommentText('');
                    }}
                    className="px-5 h-12 rounded-full gm-btn-secondary text-[15px] font-bold"
                  >
                    {t('Yuborish', 'Отправить', 'Send')}
                  </button>
                </div>
              </div>

              {(() => {
                const isAuthor = isSameUser(liveGoalPost.authorId);
                const isMember =
                  isAuthor || (liveGoalPost.memberIds || []).some((id: string) => isSameUser(id));
                const isPending = (liveGoalPost.pendingRequests || []).some((r: any) =>
                  isSameUser(r.userId)
                );
                const memberCount = liveGoalPost.memberIds?.length || 1;
                const isFull = memberCount >= liveGoalPost.peopleNeeded;

                return (
                  <div className="sticky bottom-[calc(-1*max(20px,env(safe-area-inset-bottom)))] -mx-5 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] space-y-2.5 bg-surface border-t border-line">
                    {isPending && !isMember && (
                      <div className="text-[15px] leading-snug text-muted">
                        {t(
                          'So‘rov yuborildi. Muallif qabul qilsa, guruh chati ochiladi.',
                          'Запрос отправлен автору. После одобрения откроется групповой чат!',
                          'Request sent to the author. Group chat unlocks automatically once approved!'
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {isMember ? (
                        <>
                          <button
                            onClick={() => openGoalGroupChat(liveGoalPost.id)}
                            className="flex-1 h-12 rounded-full gm-btn-primary text-[15px] font-bold flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle size={16} />
                            <span>
                              {t(
                                'Guruh chati',
                                'Чат группы',
                                'Group chat'
                              )}
                            </span>
                          </button>
                          {!isAuthor && (
                            <button
                              onClick={() => leaveGoalPost(liveGoalPost.id)}
                              className="px-3.5 h-12 rounded-full bg-surface-2 text-muted text-[15px] font-bold"
                            >
                              {t('Chiqish', 'Выйти', 'Leave')}
                            </button>
                          )}
                        </>
                      ) : isPending ? (
                        <button
                          onClick={() => cancelGoalJoinRequest(liveGoalPost.id)}
                          className="flex-1 h-12 rounded-full bg-amber-soft text-amber text-[15px] font-bold flex items-center justify-center gap-1.5"
                        >
                          <span>{t("So'rovni bekor qilish", 'Отменить запрос', 'Cancel Request')}</span>
                        </button>
                      ) : isFull ? (
                        <button
                          disabled
                          className="flex-1 h-12 rounded-full bg-surface-2 text-dim text-[15px] font-bold flex items-center justify-center cursor-not-allowed"
                        >
                          {t("Joylar to'lgan", 'Места заполнены', 'Group Full')} ({memberCount}/
                          {liveGoalPost.peopleNeeded})
                        </button>
                      ) : (
                        <button
                          onClick={() => requestJoinGoalPost(liveGoalPost.id)}
                          className="flex-1 h-12 rounded-full gm-btn-primary text-[15px] font-bold flex items-center justify-center gap-1.5"
                        >
                          <Check size={16} />
                          <span>
                            {t(
                              "Qo'shilish so'rovi yuborish",
                              'Отправить запрос на вступление',
                              'Send Join Request'
                            )}
                          </span>
                        </button>
                      )}

                      {isAuthor && (
                        <>
                          <button
                            onClick={() => {
                              setEditingGoalPost(liveGoalPost);
                              closeModal();
                              setCurrentScreen('create');
                            }}
                            className="px-3.5 h-12 rounded-full bg-accent-soft text-accent text-[15px] font-bold flex items-center gap-1"
                          >
                            <Edit3 size={14} />
                            <span>{t('Tahrir', 'Изм.', 'Edit')}</span>
                          </button>
                          <button
                            onClick={() => deleteGoalPost(liveGoalPost.id)}
                            className="px-3.5 h-12 rounded-full bg-coral-soft text-coral text-[15px] font-bold"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 1B. GOAL POST ACTIONS MODAL (... menu) */}
          {activeModal === 'goal-post-actions' && liveGoalPost && (
            <div className="py-3.5 space-y-2">
              <button
                onClick={() => {
                  openModal('goal-post-detail', liveGoalPost);
                }}
                className="w-full p-3 rounded-2xl bg-surface-2 border border-line text-[15px] font-bold text-ink flex items-center justify-between"
              >
                <span>📄 E'lon tafsilotlari va izohlar</span>
                <span>&rarr;</span>
              </button>

              <button
                onClick={() => {
                  toggleSaveGoalPost(liveGoalPost.id);
                  closeModal();
                }}
                className="w-full p-3 rounded-2xl bg-surface-2 border border-line text-[15px] font-bold text-ink flex items-center justify-between"
              >
                <span>
                  {savedPostIds.includes(liveGoalPost.id)
                    ? "🔖 Saqlanganlardan olib tashlash"
                    : "🔖 Saqlanganlarga qo'shish"}
                </span>
                <Bookmark size={15} />
              </button>

              <button
                onClick={() => {
                  shareGoalPost(liveGoalPost.id);
                  closeModal();
                }}
                className="w-full p-3 rounded-2xl bg-surface-2 border border-line text-[15px] font-bold text-ink flex items-center justify-between"
              >
                <span>🔗 Havolani ulashish (Share)</span>
                <Share2 size={15} />
              </button>

              {isSameUser(liveGoalPost.authorId) ? (
                <>
                  <button
                    onClick={() => {
                      setEditingGoalPost(liveGoalPost);
                      closeModal();
                      setCurrentScreen('create');
                    }}
                    className="w-full p-3 rounded-2xl bg-accent-soft text-accent text-[15px] font-bold flex items-center justify-between"
                  >
                    <span>✏️ E'lonni tahrirlash</span>
                    <Edit3 size={15} />
                  </button>
                  <button
                    onClick={() => deleteGoalPost(liveGoalPost.id)}
                    className="w-full p-3 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold flex items-center justify-between"
                  >
                    <span>🗑️ E'lonni o'chirish</span>
                    <Trash2 size={15} />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    reportUser(liveGoalPost.authorId, "Maqsad e'loni bo'yicha shikoyat", {
                      type: 'goal_post',
                      id: liveGoalPost.id,
                    });
                  }}
                  className="w-full p-3 rounded-2xl bg-amber-soft text-ink text-[15px] font-bold flex items-center justify-between"
                >
                  <span>⚠️ Shikoyat yuborish (Report Post)</span>
                  <ShieldAlert size={15} className="text-amber" />
                </button>
              )}
            </div>
          )}

          {/* 2. PARTNER PROFILE MODAL */}
          {activeModal === 'invite' && modalPayload && <InviteSheet person={modalPayload} />}
          {activeModal === 'invite-friend' && <InviteFriendSheet />}
          {activeModal === 'partner-profile' && modalPayload && (
            <div className="pt-1 pb-1 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 shrink-0 rounded-full bg-surface-2 overflow-hidden flex items-center justify-center text-[24px] font-extrabold text-ink">
                  {modalPayload.avatar && !String(modalPayload.avatar).includes('unsplash') ? (
                    <img src={modalPayload.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (modalPayload.name || '?').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[20px] font-extrabold text-ink leading-tight truncate">
                    {modalPayload.name}
                    {modalPayload.age ? `, ${modalPayload.age}` : ''}
                  </h3>
                  <p className="text-[15px] font-semibold text-muted mt-0.5 truncate">
                    {[
                      modalPayload.location ? `📍 ${regionLabel(modalPayload.location, language)}` : '',
                      `🔥 ${modalPayload.streak || 0} ${t('kun', 'дн.', 'days')}`,
                    ]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </p>
                </div>
                {typeof modalPayload.matchScore === 'number' && modalPayload.matchScore > 0 && (
                  <span className="shrink-0 text-[14px] font-bold text-accent bg-accent-soft px-3 py-1.5 rounded-full">
                    {modalPayload.matchScore}% {t('mos', 'совп.', 'match')}
                  </span>
                )}
              </div>

              {modalPayload.bio && (
                <p className="text-[16px] text-ink leading-relaxed bg-surface-2 px-4 py-3.5 rounded-[20px]">
                  {modalPayload.bio}
                </p>
              )}

              {((modalPayload.goals || []).length > 0 || modalPayload.availability) && (
                <div>
                  <span className="gm-label">{t('Maqsad va vaqti', 'Цели и время', 'Goals & time')}</span>
                  {(modalPayload.goals || []).length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {(modalPayload.goals || []).map((g: string, i: number) => (
                        <span key={i} className="text-[14px] font-semibold bg-accent-soft text-accent px-3 py-1.5 rounded-full">
                          🎯 {g}
                        </span>
                      ))}
                    </div>
                  )}
                  {modalPayload.availability && (
                    <p className="text-[15px] font-semibold text-muted">
                      ⏰ {t("Bo'sh vaqti", 'Свободное время', 'Free time')}: {modalPayload.availability}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                {connectionStates[modalPayload.id] === 'connected' ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      setActiveThreadId(modalPayload.id);
                      setCurrentScreen('chat');
                    }}
                    className="w-full h-14 rounded-full gm-btn-primary text-[16px]"
                  >
                    {t('Xabar yozish', 'Написать', 'Message')}
                  </button>
                ) : connectionStates[modalPayload.id] === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => {
                      cancelConnectionRequest(modalPayload.id);
                      closeModal();
                    }}
                    className="w-full h-14 rounded-full gm-btn-secondary text-[16px]"
                  >
                    {t("So'rovni bekor qilish", 'Отменить запрос', 'Cancel request')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sendConnectionRequest(modalPayload.id);
                      closeModal();
                    }}
                    className="w-full h-14 rounded-full gm-btn-primary text-[16px]"
                  >
                    {t("Sheriklik so'rovi yuborish", 'Отправить запрос', 'Send partner request')}
                  </button>
                )}

                <div className="gm-group">
                  {connectionStates[modalPayload.id] === 'connected' && (
                    <button
                      type="button"
                      onClick={() => {
                        endPartnership(modalPayload.id);
                        closeModal();
                      }}
                      className="gm-row"
                    >
                      <span className="flex-1">{t('Sheriklikni tugatish', 'Завершить партнёрство', 'End partnership')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openModal('report-block', modalPayload)}
                    className="gm-row"
                  >
                    <span className="flex-1">{t('Shikoyat qilish', 'Пожаловаться', 'Report')}</span>
                    <ShieldAlert size={19} className="text-amber" />
                  </button>
                  <button type="button" onClick={() => blockUser(modalPayload.id)} className="gm-row !text-coral">
                    <span className="flex-1">{t('Bloklash', 'Заблокировать', 'Block')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. WHY THIS MATCH? MODAL */}
          {activeModal === 'why-match' && modalPayload && (
            <div className="py-3.5 space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-accent-soft flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-semibold text-accent">
                    {modalPayload.name} bilan moslik ko'rsatkichi
                  </p>
                  <p className="text-[11px] text-accent">
                    Sizning maqsadlaringiz va bo'sh vaqtingizga asoslangan
                  </p>
                </div>
                <span className="text-xl font-extrabold text-accent">
                  {modalPayload.matchScore || 94}%
                </span>
              </div>

              <div className="space-y-2.5">
                {(
                  modalPayload.matchBreakdown || [
                    {
                      criterion: 'Goals & Interests',
                      detail: "Bir xil yo'nalish va kunlik intizom",
                      score: 94,
                    },
                    {
                      criterion: 'Availability & Timezone',
                      detail: 'GMT+5 • Vaqt jadvali mos',
                      score: 92,
                    },
                  ]
                ).map((item: { criterion: string; detail: string; score: number }, i: number) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-surface-2 border border-line space-y-1"
                  >
                    <div className="flex items-center justify-between text-[15px] font-bold">
                      <span className="text-ink">{item.criterion}</span>
                      <span className="text-accent">{item.score}%</span>
                    </div>
                    <p className="text-[11px] text-muted">{item.detail}</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  if (connectionStates[modalPayload.id] === 'connected') {
                    closeModal();
                    setActiveThreadId(modalPayload.id);
                    setCurrentScreen('chat');
                  } else {
                    sendConnectionRequest(modalPayload.id);
                    closeModal();
                  }
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                {connectionStates[modalPayload.id] === 'connected'
                  ? 'Xabar yozish (Chat)'
                  : "Sheriklik so'rovi yuborish"}
              </button>
            </div>
          )}

          {/* 4. MATCHING PREFERENCES MODAL (Editable Form) */}
          {activeModal === 'match-preferences' && (
            <div className="py-3.5 space-y-3">
              <p className="text-[15px] text-muted">
                AI Match mezonlarini o'zgartiring va tavsiyalarni yangilang:
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Minimal yosh
                  </label>
                  <input
                    type="number"
                    min={14}
                    max={60}
                    value={prefMinAge}
                    onChange={(e) => setPrefMinAge(Number(e.target.value))}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Maksimal yosh
                  </label>
                  <input
                    type="number"
                    min={16}
                    max={70}
                    value={prefMaxAge}
                    onChange={(e) => setPrefMaxAge(Number(e.target.value))}
                    className="w-full gm-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Muloqot tili va hudud
                </label>
                <input
                  type="text"
                  value={prefLanguage}
                  onChange={(e) => setPrefLanguage(e.target.value)}
                  className="w-full gm-input"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Kunlik bo'sh vaqt
                </label>
                <select
                  value={prefAvailability}
                  onChange={(e) => setPrefAvailability(e.target.value)}
                  className="w-full gm-input"
                >
                  <option value="30 daqiqa / kun">30 daqiqa / kun</option>
                  <option value="60 daqiqa / kun">60 daqiqa / kun</option>
                  <option value="90 daqiqa / kun">90 daqiqa / kun</option>
                  <option value="2+ soat / kun">2+ soat / kun</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Mas'uliyat darajasi (Commitment)
                </label>
                <select
                  value={prefCommitment}
                  onChange={(e) =>
                    setPrefCommitment(e.target.value as MatchPreferences['commitmentLevel'])
                  }
                  className="w-full gm-input"
                >
                  <option value="intense">Yuqori (Har kuni)</option>
                  <option value="consistent">O'rtacha (Haftada 4-5 kun)</option>
                  <option value="casual">Moslashuvchan</option>
                  <option value="any">Barchasi</option>
                </select>
              </div>

              <button
                onClick={() => {
                  updateMatchPreferences({
                    minAge: prefMinAge,
                    maxAge: prefMaxAge,
                    language: prefLanguage,
                    availability: prefAvailability,
                    commitmentLevel: prefCommitment,
                  });
                  updateUser({ availability: prefAvailability });
                  closeModal();
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Mezonlarni saqlash
              </button>
            </div>
          )}

          {/* 5. CREATE TEAM & EDIT TEAM MODAL */}
          {(activeModal === 'create-team' || activeModal === 'edit-team') && (
            <div className="pt-2 pb-1 space-y-5">
              <div>
                <label className="gm-label" htmlFor="team-name">
                  {t('Klub nomi', 'Название клуба', 'Club name')}
                </label>
                <input
                  id="team-name"
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder={t('Masalan: IELTS 8.0 tonggi klub', 'Например: IELTS 8.0 утренний клуб', 'e.g. IELTS 8.0 Morning Club')}
                  className="w-full gm-input"
                />
              </div>

              <div>
                <label className="gm-label" htmlFor="team-goal">
                  {t('Umumiy maqsad', 'Общая цель', 'Shared goal')}
                </label>
                <input
                  id="team-goal"
                  type="text"
                  value={teamGoal}
                  onChange={(e) => setTeamGoal(e.target.value)}
                  placeholder={t('Masalan: 60 kunda Speaking 7.5+', 'Например: Speaking 7.5+ за 60 дней', 'e.g. Speaking 7.5+ in 60 days')}
                  className="w-full gm-input"
                />
              </div>

              <div>
                <span className="gm-label">{t('Yo‘nalish', 'Направление', 'Category')}</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    ...goalCategories.map((c) => ({ id: c.id, label: `${c.emoji} ${c.label[language as "uz" | "ru" | "en"] || c.label.uz}` })),
                    ...customCategories.map((c) => ({ id: c, label: `🏷️ ${c}` })),
                    { id: 'other', label: t('＋ Boshqa', '＋ Другое', '＋ Other') },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={teamCategory === c.id}
                      onClick={() => setTeamCategory(c.id)}
                      className="gm-choice h-11 px-4"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                {teamCategory === 'other' && (
                  <input
                    type="text"
                    value={customTeamCategory}
                    onChange={(e) => setCustomTeamCategory(e.target.value)}
                    placeholder={t('Yo‘nalish nomini yozing', 'Введите направление', 'Type a category')}
                    className="w-full gm-input mt-3"
                  />
                )}
              </div>

              <div>
                <label className="gm-label" htmlFor="team-location">
                  {t('Hudud', 'Регион', 'Location')}
                </label>
                <select
                  id="team-location"
                  value={teamLocation}
                  onChange={(e) => setTeamLocation(e.target.value)}
                  className="w-full gm-input"
                >
                  {uzbekRegions.map((r) => (
                    <option key={r} value={r}>
                      {regionLabel(r, language)}
                    </option>
                  ))}
                  {customLocations.map((cLoc) => (
                    <option key={cLoc} value={cLoc}>
                      {cLoc}
                    </option>
                  ))}
                  <option value="other">{t('Boshqa hudud…', 'Другой регион…', 'Other location…')}</option>
                </select>
                {teamLocation === 'other' && (
                  <input
                    type="text"
                    value={customTeamLocation}
                    onChange={(e) => setCustomTeamLocation(e.target.value)}
                    placeholder={t('Masalan: Andijon yoki Onlayn', 'Например: Андижан или Онлайн', 'e.g. Andijan or Online')}
                    className="w-full gm-input mt-3"
                  />
                )}
              </div>

              <div className="p-4 rounded-[20px] bg-surface-2">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-[15px] font-bold text-ink" htmlFor="team-capacity">
                    {t('A’zolar soni', 'Участников', 'Members')}
                  </label>
                  <span className="text-[22px] font-extrabold text-ink tabular">
                    {teamCapacity}
                    <span className="text-[14px] font-bold text-muted"> / 25</span>
                  </span>
                </div>
                <input
                  id="team-capacity"
                  type="range"
                  min={3}
                  max={25}
                  value={teamCapacity}
                  onChange={(e) => setTeamCapacity(Number(e.target.value))}
                  className="gm-range"
                  style={{ ['--fill' as any]: `${((teamCapacity - 3) / 22) * 100}%` }}
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  onClick={() => {
                    if (!teamName.trim()) {
                      showToast(t('Klub nomini kiriting', 'Введите название клуба', 'Enter a club name'));
                      return;
                    }
                    if (teamCategory === 'other' && customTeamCategory.trim()) {
                      addCustomCategory(customTeamCategory.trim());
                    }
                    if (teamLocation === 'other' && customTeamLocation.trim()) {
                      addCustomLocation(customTeamLocation.trim());
                    }
                    const finalCat =
                      teamCategory === 'other'
                        ? customTeamCategory.trim() || 'education'
                        : teamCategory;
                    const finalLoc =
                      teamLocation === 'other'
                        ? customTeamLocation.trim() || 'Online'
                        : teamLocation;
                    if (activeModal === 'edit-team' && modalPayload) {
                      updateTeam(modalPayload.id, {
                        name: teamName.trim(),
                        goal: teamGoal.trim() || 'Birgalikda maqsadga erishish',
                        categoryId: finalCat,
                        location: finalLoc,
                        capacity: teamCapacity,
                      });
                    } else {
                      createTeam({
                        name: teamName.trim(),
                        goal: teamGoal.trim() || 'Birgalikda maqsadga erishish',
                        categoryId: finalCat,
                        format: 'online',
                        location: finalLoc,
                        capacity: teamCapacity,
                      });
                    }
                    setTeamName('');
                    setTeamGoal('');
                  }}
                  disabled={!teamName.trim()}
                  className="flex-1 gm-sheet-btn gm-btn-primary"
                >
                  {activeModal === 'edit-team'
                    ? t('Saqlash', 'Сохранить', 'Save')
                    : t('Klub yaratish', 'Создать клуб', 'Create club')}
                </button>

                {activeModal === 'edit-team' && modalPayload && (
                  <button
                    onClick={() => deleteTeam(modalPayload.id)}
                    aria-label={t("O'chirish", 'Удалить', 'Delete')}
                    className="w-[58px] h-[58px] shrink-0 rounded-full bg-coral-soft text-coral flex items-center justify-center"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 5B. INVITE MEMBER TO TEAM MODAL */}
          {activeModal === 'invite-member' && modalPayload && (
            <div className="py-3.5 space-y-2.5">
              <p className="text-[15px] text-muted">
                <b>{modalPayload.name}</b> jamoasiga taklif qilish uchun sherik tanlang:
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
                {people.map((p) => {
                  const alreadyInTeam = modalPayload.memberIds?.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      className="p-2.5 rounded-2xl bg-surface-2 border border-line flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        {p.avatar ? (
                          <img
                            src={p.avatar}
                            alt={p.name}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-accent-soft text-accent flex items-center justify-center font-bold text-[13px]">
                            {p.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="text-[15px] font-bold text-ink">{p.name}</p>
                          <p className="text-[10px] text-muted">{regionLabel(p.location, language)}</p>
                        </div>
                      </div>
                      <button
                        disabled={alreadyInTeam}
                        onClick={() => inviteTeamMember(modalPayload.id, p.id)}
                        className={`px-3 py-1.5 rounded-xl text-[15px] font-bold ${
                          alreadyInTeam
                            ? 'bg-surface-2 text-muted'
                            : 'bg-accent text-accent-ink'
                        }`}
                      >
                        {alreadyInTeam ? "A'zo" : '+ Taklif qilish'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5C. SCHEDULE CHECK-IN MODAL */}
          {activeModal === 'schedule-checkin' && (
            <div className="py-3.5 space-y-3">
              <p className="text-[15px] text-muted">
                Sherigingiz bilan navbatdagi check-in vaqtini belgilang:
              </p>
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Sana va vaqt
                </label>
                <input
                  type="text"
                  value={checkInDateTime}
                  onChange={(e) => setCheckInDateTime(e.target.value)}
                  placeholder="Masalan: Ertaga, 20:00"
                  className="w-full gm-input"
                />
              </div>
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Check-in mavzusi
                </label>
                <input
                  type="text"
                  value={checkInTopic}
                  onChange={(e) => setCheckInTopic(e.target.value)}
                  placeholder="Masalan: Haftalik tahlil va vazifalar"
                  className="w-full gm-input"
                />
              </div>
              <button
                onClick={() => {
                  schedulePartnerCheckIn(
                    checkInDateTime.trim() || 'Bugun, 20:00',
                    checkInTopic.trim() || 'Kunlik check-in'
                  );
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Check-in belgilash va xabar yuborish
              </button>
            </div>
          )}

          {/* 6. REPORT / BLOCK USER MODAL */}
          {activeModal === 'report-block' && modalPayload && (
            <div className="pt-1 pb-1 space-y-5">
              <p className="text-[16px] text-muted leading-snug">
                {t(
                  `${modalPayload.name} haqida nima bo'ldi? Shikoyatni Grow Mate jamoasi ko'rib chiqadi.`,
                  `Что случилось с ${modalPayload.name}? Жалобу рассмотрит команда Grow Mate.`,
                  `What happened with ${modalPayload.name}? The Grow Mate team will review your report.`
                )}
              </p>
              <div>
                <span className="gm-label">{t('Sabab', 'Причина', 'Reason')}</span>
                <div className="gm-group">
                  {(
                    [
                      ['Spam yoki reklama', 'Спам или реклама', 'Spam or advertising'],
                      ["Haqorat yoki nojo'ya xatti-harakat", 'Оскорбления или неуместное поведение', 'Harassment or inappropriate behaviour'],
                      ["Soxta profil", 'Фейковый профиль', 'Fake profile'],
                      ["Boshqa", 'Другое', 'Other'],
                    ] as const
                  ).map(([uz, ru, en]) => (
                    <button
                      key={uz}
                      type="button"
                      onClick={() => reportUser(modalPayload.id, uz)}
                      className="gm-row"
                    >
                      <span className="flex-1">{t(uz, ru, en)}</span>
                      <ChevronRight size={18} className="text-muted" />
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => blockUser(modalPayload.id)}
                className="w-full h-14 rounded-full bg-coral-soft text-coral text-[16px] font-bold"
              >
                {t('Bloklash', 'Заблокировать', 'Block')}
              </button>
            </div>
          )}

          {/* 7. QUICK ADD TASK & TASK DETAIL MODAL */}
          {(activeModal === 'quick-add' || activeModal === 'task-detail') && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  {t('Vazifa nomi', 'Название задачи', 'Task Title')}
                </label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder={t(
                    "Masalan: 30 ta akademik so'z yodlash",
                    'Например: Выучить 30 академических слов',
                    'e.g. Learn 30 academic words'
                  )}
                  className="w-full gm-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t('Davomiyligi', 'Длительность', 'Duration')}
                  </label>
                  <select
                    value={taskDuration}
                    onChange={(e) => setTaskDuration(e.target.value)}
                    className="w-full gm-input"
                  >
                    <option value="15 min">{t('15 daqiqa', '15 минут', '15 min')}</option>
                    <option value="20 min">{t('20 daqiqa', '20 минут', '20 min')}</option>
                    <option value="30 min">{t('30 daqiqa', '30 минут', '30 min')}</option>
                    <option value="45 min">{t('45 daqiqa', '45 минут', '45 min')}</option>
                    <option value="60 min">{t('60 daqiqa', '60 минут', '60 min')}</option>
                    <option value="90 min">{t('90 daqiqa', '90 минут', '90 min')}</option>
                    <option value="120 min">{t('120 daqiqa', '120 минут', '120 min')}</option>
                    <option value="other">
                      {t("✨ Boshqa (o'zim yozaman)", '✨ Другое (ввести свое)', '✨ Other (custom)')}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t('Muhimlik', 'Приоритет', 'Priority')}
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full gm-input"
                  >
                    <option value="high">🔥 {t('Yuqori', 'Высокий', 'High')}</option>
                    <option value="medium">⚡ {t("O'rtacha", 'Средний', 'Medium')}</option>
                    <option value="low">🌱 {t('Past', 'Низкий', 'Low')}</option>
                  </select>
                </div>
              </div>

              {taskDuration === 'other' && (
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t(
                      "O'zingiz xohlagan davomiylikni yozing",
                      'Введите свою длительность',
                      'Enter custom duration'
                    )}
                  </label>
                  <input
                    type="text"
                    value={customTaskDuration}
                    onChange={(e) => setCustomTaskDuration(e.target.value)}
                    placeholder={t(
                      'Masalan: 10 daqiqa, 75 min yoki 2 soat',
                      'Например: 10 минут, 75 мин или 2 часа',
                      'e.g. 10 min, 75 min or 2 hours'
                    )}
                    className="w-full gm-input"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t('Sana', 'Дата', 'Date')}
                  </label>
                  <input
                    type="date"
                    value={taskDate}
                    onChange={(e) => setTaskDate(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t('Vaqt', 'Время', 'Time')}
                  </label>
                  <input
                    type="text"
                    value={taskTime}
                    onChange={(e) => setTaskTime(e.target.value)}
                    placeholder="05:00 PM"
                    className="w-full gm-input"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[15px] font-semibold text-ink px-3 py-2.5 rounded-2xl bg-surface-2 border border-line cursor-pointer">
                <input
                  type="checkbox"
                  checked={taskShared}
                  onChange={(e) => setTaskShared(e.target.checked)}
                  className="accent-accent"
                />
                <span>
                  🤝 {t('Sherik bilan birgalikda bajarish', 'Выполнять вместе с партнером', 'Share with accountability partner')}
                </span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (!taskTitle.trim()) {
                      showToast(t('Vazifa nomini kiriting', 'Введите название задачи', 'Please enter task title'));
                      return;
                    }
                    const rawCustomDur = customTaskDuration.trim();
                    const formattedCustomDur =
                      rawCustomDur && /^\d+$/.test(rawCustomDur)
                        ? `${rawCustomDur} min`
                        : rawCustomDur;
                    const finalDuration =
                      taskDuration === 'other'
                        ? formattedCustomDur || '30 min'
                        : taskDuration;
                    if (activeModal === 'task-detail' && modalPayload) {
                      updateTask(modalPayload.id, {
                        title: taskTitle.trim(),
                        duration: finalDuration,
                        date: taskDate,
                        time: taskTime,
                        priority: taskPriority,
                        isSharedWithPartner: taskShared,
                      });
                      closeModal();
                    } else {
                      addTask({
                        title: taskTitle.trim(),
                        duration: finalDuration,
                        completed: false,
                        date: taskDate,
                        time: taskTime,
                        priority: taskPriority,
                        category: 'study',
                        isSharedWithPartner: taskShared,
                      });
                      setTaskTitle('');
                      setCustomTaskDuration('');
                    }
                  }}
                  className="flex-1 h-12 rounded-2xl gm-btn-primary text-[15px] font-bold"
                >
                  {activeModal === 'task-detail'
                    ? t("O'zgarishlarni saqlash", 'Сохранить изменения', 'Save Changes')
                    : t("Vazifani qo'shish", 'Добавить задачу', 'Add Task')}
                </button>

                    { activeModal === 'task-detail' && modalPayload && (
                      <button
                        onClick={() => {
                          deleteTask(modalPayload.id);
                          closeModal();
                        }}
                        className="px-3.5 h-12 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
              </div>
            </div>
          )}

          {/* 7B. ALL TASKS MANAGER MODAL */}
          {activeModal === 'all-tasks' && (
            <div className="py-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(['all', 'pending', 'completed'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setAllTasksFilter(f)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                        allTasksFilter === f
                          ? 'bg-accent text-accent-ink'
                          : 'bg-surface-2 text-muted'
                      }`}
                    >
                      {f === 'all' ? 'Barchasi' : f === 'pending' ? 'Faol' : 'Bajarilgan'}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    setAllTasksSort((prev) => (prev === 'priority' ? 'date' : 'priority'))
                  }
                  className="text-[11px] font-bold text-accent bg-accent-soft px-2.5 py-1 rounded-full"
                >
                  Saralash: {allTasksSort === 'priority' ? 'Muhimlik' : 'Sana'}
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto no-scrollbar">
                {tasks
                  .filter((t) =>
                    allTasksFilter === 'all'
                      ? true
                      : allTasksFilter === 'completed'
                      ? t.completed
                      : !t.completed
                  )
                  .sort((a, b) => {
                    if (allTasksSort === 'priority') {
                      const rank = { high: 3, medium: 2, low: 1 };
                      return (rank[b.priority || 'medium'] || 2) - (rank[a.priority || 'medium'] || 2);
                    }
                    return a.date.localeCompare(b.date);
                  })
                  .map((t) => (
                    <div
                      key={t.id}
                      onClick={() => toggleTask(t.id)}
                      className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            t.completed
                              ? 'bg-accent text-accent-ink'
                              : 'border border-line-strong text-transparent'
                          }`}
                        >
                          <Check size={12} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-[15px] font-bold truncate ${
                              t.completed ? 'line-through text-muted' : 'text-ink'
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-[10px] text-muted">
                            {t.duration} • {t.date}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => openModal('task-detail', t)}
                          className="p-1.5 rounded-lg text-muted hover:text-ink"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 rounded-lg text-coral"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>

              <button
                onClick={() => openModal('quick-add')}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold flex items-center justify-center gap-1.5"
              >
                <Plus size={15} />
                <span>Yangi vazifa qo'shish</span>
              </button>
            </div>
          )}

          {/* 7C. ADD CALENDAR EVENT MODAL */}
          {activeModal === 'add-event' && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Tadbir nomi
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Masalan: Speaking Club Session"
                  className="w-full gm-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Sana
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Vaqt
                  </label>
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="18:00"
                    className="w-full gm-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Davomiyligi
                </label>
                <select
                  value={eventDuration}
                  onChange={(e) => setEventDuration(e.target.value)}
                  className="w-full gm-input"
                >
                  <option value="15 min">15 daqiqa</option>
                  <option value="30 min">30 daqiqa</option>
                  <option value="45 min">45 daqiqa</option>
                  <option value="60 min">60 daqiqa</option>
                  <option value="90 min">90 daqiqa</option>
                  <option value="120 min">120 daqiqa</option>
                  <option value="other">✨ Boshqa (o'zim yozaman)</option>
                </select>
              </div>
              {eventDuration === 'other' && (
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    O'zingiz xohlagan davomiylikni yozing
                  </label>
                  <input
                    type="text"
                    value={customEventDuration}
                    onChange={(e) => setCustomEventDuration(e.target.value)}
                    placeholder="Masalan: 25 daqiqa yoki 2 soat"
                    className="w-full gm-input"
                  />
                </div>
              )}
              <button
                onClick={() => {
                  if (!eventTitle.trim()) {
                    showToast('Tadbir nomini kiriting');
                    return;
                  }
                  const rawCustomEv = customEventDuration.trim();
                  const formattedCustomEv =
                    rawCustomEv && /^\d+$/.test(rawCustomEv)
                      ? `${rawCustomEv} min`
                      : rawCustomEv;
                  const finalEventDur =
                    eventDuration === 'other'
                      ? formattedCustomEv || '45 min'
                      : eventDuration;
                  addCalendarEvent({
                    title: eventTitle.trim(),
                    date: eventDate,
                    time: eventTime,
                    duration: finalEventDur,
                    category: 'study',
                    completed: false,
                  });
                  setEventTitle('');
                  setCustomEventDuration('');
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Kalendarga qo'shish
              </button>
            </div>
          )}

          {/* 7D. ADD PROJECT & PROJECT OPTIONS MODAL */}
          {activeModal === 'add-project' && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Loyiha nomi
                </label>
                <input
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Masalan: IELTS Writing Portfolio"
                  className="w-full gm-input"
                />
              </div>
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Jami vazifalar soni: {projTotalTasks} ta
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={projTotalTasks}
                  onChange={(e) => setProjTotalTasks(Number(e.target.value))}
                  className="w-full gm-input"
                />
              </div>
              <label className="flex items-center gap-2 text-[15px] font-semibold text-ink px-3 py-2.5 rounded-2xl bg-surface-2 border border-line cursor-pointer">
                <input
                  type="checkbox"
                  checked={projShared}
                  onChange={(e) => setProjShared(e.target.checked)}
                  className="accent-accent"
                />
                <span>🤝 Sherik bilan umumiy (Shared Project)</span>
              </label>
              <button
                onClick={() => {
                  if (!projTitle.trim()) {
                    showToast('Loyiha nomini kiriting');
                    return;
                  }
                  addProject({
                    title: projTitle.trim(),
                    description: `${projTotalTasks} ta vazifa`,
                    icon: 'book',
                    color: 'emerald',
                    isShared: projShared,
                  });
                  setProjTitle('');
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Loyihani yaratish
              </button>
            </div>
          )}

          {activeModal === 'project-options' && liveProject && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-bold text-ink">{liveProject.title}</p>
                  <p className="text-[11px] text-muted">
                    {liveProject.completedTasks}/{liveProject.totalTasks} vazifa bajarildi
                  </p>
                </div>
                <span className="text-sm font-extrabold text-accent">
                  {liveProject.progress}%
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Loyiha nomini tahrirlash
                </label>
                <input
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  className="w-full gm-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const nextCompleted = Math.min(
                      liveProject.totalTasks,
                      liveProject.completedTasks + 1
                    );
                    const nextProgress = Math.round(
                      (nextCompleted / Math.max(1, liveProject.totalTasks)) * 100
                    );
                    updateProject(liveProject.id, {
                      completedTasks: nextCompleted,
                      progress: nextProgress,
                    });
                  }}
                  className="p-3 rounded-2xl bg-accent-soft text-accent text-[15px] font-bold"
                >
                  +1 Vazifa bajarildi
                </button>
                <button
                  onClick={() =>
                    updateProject(liveProject.id, { isShared: !liveProject.isShared })
                  }
                  className="p-3 rounded-2xl bg-accent-soft text-accent text-[15px] font-bold"
                >
                  {liveProject.isShared ? 'Shaxsiy qilish' : 'Shared qilish'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (projTitle.trim()) {
                      updateProject(liveProject.id, { title: projTitle.trim() });
                    }
                    closeModal();
                  }}
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
                >
                  Saqlash
                </button>
                <button
                  onClick={() => deleteProject(liveProject.id)}
                  className="px-4 h-11 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold"
                >
                  O'chirish
                </button>
              </div>
            </div>
          )}

          {/* 7E. ADD PERSONAL GOAL & GOAL MILESTONES MODAL */}
          {activeModal === 'add-goal' && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Maqsad nomi
                </label>
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Masalan: 30 kunda 15 ta maqola yozish"
                  className="w-full gm-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Kategoriya
                  </label>
                  <select
                    value={goalCategoryId}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setGoalCategoryId(nextCat);
                      if (nextCat === 'other') {
                        setGoalSubcategoryId('other');
                      } else {
                        const firstSub = goalCategories.find((c) => c.id === nextCat)?.subcategories[0];
                        if (firstSub) setGoalSubcategoryId(firstSub.id);
                      }
                    }}
                    className="w-full gm-input"
                  >
                    {goalCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.label.uz}
                      </option>
                    ))}
                    {customCategories.map((cCat) => (
                      <option key={cCat} value={cCat}>
                        🏷️ {cCat}
                      </option>
                    ))}
                    <option value="other">✨ Boshqa (o'zim yozaman)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Sub kategoriya
                  </label>
                  <select
                    value={goalCategoryId === 'other' ? 'other' : goalSubcategoryId}
                    onChange={(e) => setGoalSubcategoryId(e.target.value)}
                    className="w-full gm-input"
                  >
                    {goalCategoryId !== 'other' &&
                      (
                        goalCategories.find((c) => c.id === goalCategoryId) || goalCategories[0]
                      ).subcategories.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.label.uz}
                        </option>
                      ))}
                    {customSubcategories.map((cSub) => (
                      <option key={cSub} value={cSub}>
                        🏷️ {cSub}
                      </option>
                    ))}
                    <option value="other">✨ Boshqa (o'zim yozaman)</option>
                  </select>
                </div>
              </div>

              {goalCategoryId === 'other' && (
                <input
                  type="text"
                  value={customGoalCategory}
                  onChange={(e) => setCustomGoalCategory(e.target.value)}
                  placeholder="Kategoriyani yozing (masalan: San'at, Tibbiyot...)"
                  className="w-full gm-input"
                />
              )}

              {(goalCategoryId === 'other' || goalSubcategoryId === 'other') && (
                <input
                  type="text"
                  value={customGoalSubcategory}
                  onChange={(e) => setCustomGoalSubcategory(e.target.value)}
                  placeholder="Sub-kategoriyani yozing (masalan: Grafik dizayn...)"
                  className="w-full gm-input"
                />
              )}

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Hudud
                </label>
                <select
                  value={goalLocation}
                  onChange={(e) => setGoalLocation(e.target.value)}
                  className="w-full gm-input"
                >
                  {uzbekRegions.map((reg) => (
                    <option key={reg} value={reg}>
                      {regionLabel(reg, language)}
                    </option>
                  ))}
                  {customLocations.map((cLoc) => (
                    <option key={cLoc} value={cLoc}>
                      📍 {cLoc}
                    </option>
                  ))}
                  <option value="other">📍 Boshqa hudud (o'zim yozaman)</option>
                </select>
              </div>

              {goalLocation === 'other' && (
                <input
                  type="text"
                  value={customGoalLocation}
                  onChange={(e) => setCustomGoalLocation(e.target.value)}
                  placeholder="Hududni yozing (masalan: Andijon, Online...)"
                  className="w-full gm-input"
                />
              )}

              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Maqsad hajmi (sessiyalar soni): {goalTotalSessions}
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={goalTotalSessions}
                  onChange={(e) => setGoalTotalSessions(Number(e.target.value))}
                  className="w-full gm-input"
                />
              </div>
              <button
                onClick={() => {
                  if (!goalTitle.trim()) {
                    showToast('Maqsad nomini kiriting');
                    return;
                  }
                  if (goalCategoryId === 'other' && customGoalCategory.trim()) {
                    addCustomCategory(customGoalCategory.trim());
                  }
                  if (
                    (goalCategoryId === 'other' || goalSubcategoryId === 'other') &&
                    customGoalSubcategory.trim()
                  ) {
                    addCustomSubcategory(customGoalSubcategory.trim());
                  }
                  if (goalLocation === 'other' && customGoalLocation.trim()) {
                    addCustomLocation(customGoalLocation.trim());
                  }
                  const chosenCategory =
                    goalCategoryId === 'other'
                      ? customGoalCategory.trim() || 'Shaxsiy'
                      : goalCategories.find((c) => c.id === goalCategoryId)?.label.uz ||
                        goalCategoryId ||
                        'Study';
                  addGoal({
                    title: goalTitle.trim(),
                    icon: 'book',
                    totalSessions: Math.max(1, goalTotalSessions),
                    category: chosenCategory,
                    period: 'weekly',
                  });
                  setGoalTitle('');
                  setCustomGoalCategory('');
                  setCustomGoalSubcategory('');
                  setCustomGoalLocation('');
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Maqsadni yaratish
              </button>
            </div>
          )}

          {activeModal === 'goal-milestones' && liveGoal && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-bold text-ink">{liveGoal.title}</p>
                  <p className="text-[11px] text-muted">
                    {liveGoal.completedSessions}/{liveGoal.totalSessions} sessiya
                  </p>
                </div>
                <span className="text-sm font-extrabold text-accent">
                  {liveGoal.progress}%
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[15px] font-bold text-ink">
                  Bosqichlar (Milestones)
                </span>
                {(liveGoal.milestones || []).map(
                  (ms: { id: string; title: string; completed: boolean }) => (
                    <div
                      key={ms.id}
                      onClick={() => toggleGoalMilestone(liveGoal.id, ms.id)}
                      className="p-2.5 rounded-xl bg-surface-2 border border-line flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center ${
                            ms.completed
                              ? 'bg-accent text-accent-ink'
                              : 'border border-line-strong text-transparent'
                          }`}
                        >
                          <Check size={11} />
                        </div>
                        <span
                          className={`text-[15px] font-semibold ${
                            ms.completed ? 'line-through text-muted' : 'text-ink'
                          }`}
                        >
                          {ms.title}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteGoalMilestone(liveGoal.id, ms.id);
                        }}
                        className="text-coral p-1"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="Yangi bosqich qo'shish..."
                  className="flex-1 h-12 px-3 rounded-xl bg-surface-2 border border-line text-[15px]"
                />
                <button
                  onClick={() => {
                    if (!milestoneTitle.trim()) return;
                    addGoalMilestone(liveGoal.id, milestoneTitle);
                    setMilestoneTitle('');
                  }}
                  className="px-3 h-12 rounded-xl gm-btn-primary text-[15px] font-bold"
                >
                  + Qo'shish
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => updateGoalProgress(liveGoal.id, 1)}
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
                >
                  +1 Sessiya bajarish
                </button>
                <button
                  onClick={() => togglePauseGoal(liveGoal.id)}
                  className="px-3.5 h-11 rounded-2xl bg-surface-2 border border-line text-[15px] font-bold text-ink"
                >
                  {liveGoal.paused ? 'Davom ettirish' : 'Pauza'}
                </button>
                <button
                  onClick={() => deleteGoal(liveGoal.id)}
                  className="px-3.5 h-11 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )}

          {/* 7F. EDIT OR ADD AI ROUTINE ITEM MODAL */}
          {activeModal === 'edit-routine' && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Odat / Vazifa nomi
                </label>
                <input
                  type="text"
                  value={routineTitle}
                  onChange={(e) => setRoutineTitle(e.target.value)}
                  placeholder="Masalan: IELTS Reading tahlili"
                  className="w-full gm-input"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Vaqt
                  </label>
                  <input
                    type="text"
                    value={routineTime}
                    onChange={(e) => setRoutineTime(e.target.value)}
                    placeholder="08:00"
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Davomiylik
                  </label>
                  <input
                    type="text"
                    value={routineDuration}
                    onChange={(e) => setRoutineDuration(e.target.value)}
                    placeholder="30 daqiqa"
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Takrorlanish
                  </label>
                  <select
                    value={routineFrequency}
                    onChange={(e) =>
                      setRoutineFrequency(e.target.value as AIPlanRoutineItem['frequency'])
                    }
                    className="w-full gm-input"
                  >
                    <option value="Daily">Har kuni</option>
                    <option value="Mon-Fri">Du-Ju</option>
                    <option value="Weekends">Dam olish</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (!routineTitle.trim()) {
                      showToast('Odat nomini kiriting');
                      return;
                    }
                    if (modalPayload && modalPayload.id) {
                      updateAIRoutineItem(modalPayload.id, {
                        title: routineTitle.trim(),
                        time: routineTime,
                        duration: routineDuration,
                        frequency: routineFrequency,
                      });
                    } else {
                      const newItem: AIPlanRoutineItem = {
                        id: `rt-${Date.now()}`,
                        title: routineTitle.trim(),
                        time: routineTime,
                        duration: routineDuration,
                        frequency: routineFrequency,
                        category: 'study',
                        completed: false,
                      };
                      setActiveAIPlan({
                        ...activeAIPlan,
                        routines: [...activeAIPlan.routines, newItem],
                      });
                      showToast("Yangi odat AI rejaga qo'shildi!");
                    }
                    closeModal();
                  }}
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
                >
                  Saqlash
                </button>

                {modalPayload && modalPayload.id && (
                  <button
                    onClick={() => {
                      deleteAIRoutineItem(modalPayload.id);
                      closeModal();
                    }}
                    aria-label="O'chirish"
                    className="px-4 h-11 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold flex items-center gap-1"
                  >
                    <Trash2 size={14} />
                    <span>O'chirish</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 7G. FRIENDS & PARTNERS LIST MODAL */}
          {activeModal === 'friends-list' && (
            <div className="py-3.5 space-y-2.5">
              <div className="space-y-2 max-h-72 overflow-y-auto no-scrollbar">
                {people.map((person) => (
                  <div
                    key={person.id}
                    className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between"
                  >
                    <div
                      onClick={() => openModal('partner-profile', person)}
                      className="flex items-center gap-2.5 cursor-pointer"
                    >
                      {person.avatar ? (
                        <img
                          src={person.avatar}
                          alt={person.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center font-bold text-[13px]">
                          {person.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-[15px] font-bold text-ink">{person.name}</p>
                        <p className="text-[10px] text-muted">
                          {regionLabel(person.location, language)} • 🔥 {person.streak}d
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (connectionStates[person.id] === 'connected') {
                          closeModal();
                          setActiveThreadId(person.id);
                          setCurrentScreen('chat');
                        } else {
                          sendConnectionRequest(person.id);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-accent-soft text-accent text-[15px] font-bold flex items-center gap-1"
                    >
                      <MessageCircle size={13} />
                      <span>
                        {connectionStates[person.id] === 'connected' ? 'Chat' : "Bog'lanish"}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. NOTIFICATIONS MODAL */}
          {activeModal === 'notifications' && (
            <div className="pt-1 pb-1 space-y-5">
              {notifications.length > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-muted">
                    {t(
                      `${notifications.filter((n) => !n.read).length} ta yangi`,
                      `Новых: ${notifications.filter((n) => !n.read).length}`,
                      `${notifications.filter((n) => !n.read).length} new`
                    )}
                  </span>
                  {notifications.some((n) => !n.read) && (
                    <button type="button" onClick={markAllNotificationsRead} className="text-[14px] font-bold text-accent">
                      {t("Hammasini o'qildi", 'Прочитать все', 'Mark all read')}
                    </button>
                  )}
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <div className="w-14 h-14 rounded-full bg-surface-2 flex items-center justify-center mx-auto text-[26px]">
                    🔔
                  </div>
                  <p className="text-[17px] font-bold text-ink">
                    {t("Hozircha bildirishnoma yo'q", 'Пока нет уведомлений', 'No notifications yet')}
                  </p>
                  <p className="text-[15px] text-muted max-w-[260px] mx-auto">
                    {t(
                      "Sheriklik so'rovlari va javoblar shu yerda chiqadi.",
                      'Здесь появятся запросы и ответы партнёров.',
                      'Partner requests and replies will show up here.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[52vh] overflow-y-auto no-scrollbar">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openNotification(n)}
                      onKeyDown={(e) => e.key === 'Enter' && openNotification(n)}
                      className={`relative p-4 pr-12 rounded-[20px] cursor-pointer transition-colors ${
                        n.read ? 'bg-surface-2' : 'bg-accent-soft'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {!n.read && <span className="mt-[7px] w-2 h-2 rounded-full bg-accent shrink-0" aria-hidden />}
                        <div className="min-w-0 flex-1">
                          <p className="text-[16px] font-bold text-ink leading-snug">{n.title}</p>
                          <p className="text-[15px] text-ink/80 leading-snug mt-0.5">{n.message}</p>
                          <p className="text-[13px] font-semibold text-muted mt-1.5">
                            {n.createdAt ? timeAgo(n.createdAt, language) : n.time}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(n.id);
                        }}
                        aria-label={t("O'chirish", 'Удалить', 'Delete')}
                        className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center text-muted active:bg-surface-3"
                      >
                        <X size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <span className="gm-label">{t('Bildirishnoma sozlamalari', 'Настройки уведомлений', 'Notification settings')}</span>
                <div className="gm-group">
                  {(
                    [
                      { key: 'partnerActivity', label: t("Sherik so'rovlari va faolligi", 'Запросы и активность партнёра', 'Partner requests & activity') },
                      { key: 'dailyReminder', label: t('Kechki eslatma', 'Вечернее напоминание', 'Evening reminder') },
                      { key: 'teamUpdates', label: t('Jamoa xabarlari', 'Новости команды', 'Team updates') },
                      { key: 'chatMessages', label: t('Chat xabarlari', 'Сообщения чата', 'Chat messages') },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={Boolean(notificationSettings[item.key])}
                      onClick={() => updateNotificationSettings({ [item.key]: !notificationSettings[item.key] })}
                      className="gm-row"
                    >
                      <span className="flex-1 min-w-0">{item.label}</span>
                      <span className="gm-switch" aria-checked={Boolean(notificationSettings[item.key])} />
                    </button>
                  ))}
                </div>
                {notificationSettings.dailyReminder && (
                  <div className="mt-4">
                    <span className="gm-label">
                      {t('Check-in qilmagan bo‘lsangiz, eslatish vaqti', 'Когда напомнить, если не было чек-ина', 'When to remind you if you have not checked in')}
                    </span>
                    <div className="grid grid-cols-5 gap-2">
                      {REMINDER_TIMES.map((time) => {
                        const active = reminderTimeOf(notificationSettings) === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateNotificationSettings({ reminderTime: time })}
                            className={`h-12 rounded-full text-[15px] font-bold border tabular ${
                              active ? 'bg-accent-soft border-accent text-ink' : 'bg-surface border-line text-muted'
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. EDIT PROFILE MODAL */}
          {activeModal === 'edit-profile' && (
            <div className="pt-2 pb-1 space-y-5">
              <div className="flex items-center gap-4 p-4 rounded-[20px] bg-surface-2">
                <div
                  className="w-16 h-16 shrink-0 rounded-full flex items-center justify-center text-[26px] font-extrabold text-[#06140e]"
                  style={{ background: 'var(--accent-grad)' }}
                >
                  {(editName.trim()[0] || user.name[0] || '?').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-[18px] font-extrabold text-ink truncate">{editName || user.name}</p>
                  <p className="text-[15px] font-semibold text-muted truncate">
                    @{(editUsername || user.username || '').replace(/^@/, '')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_96px] gap-3">
                <div>
                  <label className="gm-label" htmlFor="ep-name">
                    {t('Ism familiya', 'Имя и фамилия', 'Full name')}
                  </label>
                  <input
                    id="ep-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="gm-label" htmlFor="ep-age">
                    {t('Yosh', 'Возраст', 'Age')}
                  </label>
                  <input
                    id="ep-age"
                    type="number"
                    inputMode="numeric"
                    value={editAge}
                    onChange={(e) => setEditAge(e.target.value)}
                    className="w-full gm-input text-center"
                  />
                </div>
              </div>

              <div>
                <label className="gm-label" htmlFor="ep-username">Username</label>
                <div className="relative">
                  <span className="absolute left-[18px] top-1/2 -translate-y-1/2 text-[16px] font-bold text-dim">@</span>
                  <input
                    id="ep-username"
                    type="text"
                    autoCapitalize="none"
                    value={editUsername.replace(/^@/, '')}
                    onChange={(e) => setEditUsername('@' + e.target.value.replace(/^@+/, ''))}
                    className="w-full gm-input !pl-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="gm-label" htmlFor="ep-location">
                    {t('Hudud', 'Регион', 'Location')}
                  </label>
                  <input
                    id="ep-location"
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="gm-label" htmlFor="ep-time">
                    {t('Kunlik vaqt', 'Время в день', 'Daily time')}
                  </label>
                  <input
                    id="ep-time"
                    type="text"
                    value={editAvailability}
                    onChange={(e) => setEditAvailability(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
              </div>

              <div>
                <label className="gm-label" htmlFor="ep-bio">Bio</label>
                <textarea
                  id="ep-bio"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value.slice(0, 160))}
                  rows={3}
                  placeholder={t('O‘zingiz va maqsadingiz haqida qisqacha', 'Коротко о себе и своей цели', 'A line about you and your goal')}
                  className="w-full gm-input"
                />
                <p className="mt-1.5 text-right text-[13px] font-semibold text-dim tabular">{editBio.length}/160</p>
              </div>

              <button
                onClick={() => {
                  updateUser({
                    name: editName.trim() || user.name,
                    username: editUsername.trim() || user.username,
                    location: editLocation.trim() || user.location,
                    bio: editBio.trim(),
                    age: Number(editAge) || user.age,
                    availability: editAvailability,
                  });
                  closeModal();
                }}
                className="gm-sheet-btn gm-btn-primary"
              >
                {t('Saqlash', 'Сохранить', 'Save')}
              </button>
            </div>
          )}

          {/* 9B. SUPPORT & HELP CENTER MODAL */}
          {activeModal === 'support' && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-accent-soft text-[15px] text-accent space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <HelpCircle size={15} />
                  <span>Grow Mate Qo'llab-quvvatlash Markazi</span>
                </p>
                <p className="text-[11px]">
                  Savol, taklif yoki texnik muammo bo'lsa yozib qoldiring.
                </p>
              </div>

              <div className="space-y-1.5 text-[15px]">
                <p className="font-bold text-ink">Ko'p beriladigan savollar (FAQ):</p>
                <div className="p-2.5 rounded-xl bg-surface-2 border border-line">
                  <p className="font-bold text-ink">1. AI Match qanday ishlaydi?</p>
                  <p className="text-[11px] text-muted">
                    Sizning qiziqishlaringiz, yoshingiz, hududingiz va bo'sh vaqtingiz asosida eng mos sherikni topadi.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-2 border border-line">
                  <p className="font-bold text-ink">2. Streak qanday saqlanadi?</p>
                  <p className="text-[11px] text-muted">
                    Har kuni kamida 1 ta vazifa yoki maqsad sessiyasini bajarganingizda streak oshadi.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-bold text-ink mb-1">
                  Murojaat yoki fikr-mulohaza yuborish
                </label>
                <textarea
                  value={supportMsg}
                  onChange={(e) => setSupportMsg(e.target.value)}
                  rows={3}
                  placeholder="Xabaringizni yozing..."
                  className="w-full rounded-2xl border border-line p-3 text-[15px] text-ink resize-none"
                />
              </div>

              <button
                onClick={() => {
                  if (!supportMsg.trim()) {
                    showToast('Xabar matnini kiriting');
                    return;
                  }
                  showToast("Murojaatingiz qabul qilindi! Tez orada javob beramiz.");
                  setSupportMsg('');
                  closeModal();
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                Xabarni yuborish
              </button>
            </div>
          )}

          {/* ABOUT GROW MATE MODAL (Distinct from Help & Support) */}
          {activeModal === 'about' && (
            <div className="py-3 space-y-4">
              <div className="p-4 rounded-2xl gm-bento-elevated flex items-center gap-3">
                <img src="/logo.png" alt="Grow Mate" className="w-12 h-12 rounded-2xl object-cover shrink-0" />
                <div>
                  <h4 className="text-base font-extrabold text-[var(--ink)]">Grow Mate v2.0</h4>
                  <p className="text-[15px] font-medium text-[var(--muted)]">
                    {t(
                      'Shaxsiy o‘sish, odatlar va maqsaddoshlar platformasi',
                      'Платформа личного роста, привычек и единомышленников',
                      'Personal growth, daily habits & accountability partner platform'
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {[
                  {
                    title: t('AI Reja Arxitektori', 'ИИ Архитектор Плана', 'AI Plan Architect'),
                    desc: t('Maqsadingizni aniq kunlik qadamlarga ajratadi.', 'Разбивает вашу цель на понятные ежедневные шаги.', 'Breaks down your goal into clear daily milestones.'),
                  },
                  {
                    title: t('Maqsaddoshlar Hamjamiyati', 'Сообщество Партнеров', 'Goal Partners'),
                    desc: t('Siz bilan bir xil maqsadli insonlar bilan guruh bo‘lib ishlang.', 'Достигайте целей вместе с людьми со схожими целями.', 'Join goal-focused groups and stay accountable together.'),
                  },
                  {
                    title: t('Ketma-ketlik va analitika', 'Стрики и Аналитика', 'Streaks & Analytics'),
                    desc: t('Har kungi intizomingizni real vaqtda kuzatib boring.', 'Отслеживайте вашу ежедневную дисциплину в реальном времени.', 'Track your daily consistency in real time.'),
                  },
                ].map((item) => (
                  <div key={item.title} className="p-3 rounded-2xl gm-bento-card space-y-0.5">
                    <p className="text-[15px] font-extrabold text-[var(--ink)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--muted)]">{item.desc}</p>
                  </div>
                ))}
              </div>

              <p className="text-center text-[11px] text-[var(--dim)]">
                © 2026 Grow Mate • Tashkent, Uzbekistan
              </p>
            </div>
          )}

          {/* 10. SETTINGS MODAL (Language, Offline & Quick Links — No Dark/Light Mode) */}
          {activeModal === 'settings' && (
            <div className="pt-2 pb-1 space-y-6">
              <div>
                <span className="gm-label">{t('Ilova tili', 'Язык приложения', 'App language')}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'uz', label: "O'zbek" },
                      { id: 'ru', label: 'Русский' },
                      { id: 'en', label: 'English' },
                    ] as const
                  ).map((langItem) => (
                    <button
                      key={langItem.id}
                      type="button"
                      aria-pressed={language === langItem.id}
                      onClick={() => setLanguage(langItem.id)}
                      className="gm-choice"
                    >
                      {langItem.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="gm-label">{t('Mavzu', 'Тема', 'Appearance')}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'system', label: t('Tizim', 'Системная', 'System'), Icon: Monitor },
                      { id: 'light', label: t("Yorug'", 'Светлая', 'Light'), Icon: Sun },
                      { id: 'dark', label: t("Qorong'i", 'Тёмная', 'Dark'), Icon: Moon },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={themePreference === opt.id}
                      onClick={() => setThemePreference(opt.id)}
                      className="gm-choice !h-[76px] flex flex-col items-center justify-center gap-1.5"
                    >
                      <opt.Icon size={22} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="gm-group">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOffline}
                  onClick={() => setIsOffline(!isOffline)}
                  className="gm-row"
                >
                  <span className="w-10 h-10 rounded-full bg-amber-soft text-amber flex items-center justify-center shrink-0">
                    <WifiOff size={19} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block">{t('Oflayn rejim', 'Офлайн-режим', 'Offline mode')}</span>
                    <span className="block text-[13px] font-semibold text-muted">
                      {t('Internetsiz ishlash', 'Работа без интернета', 'Work without internet')}
                    </span>
                  </span>
                  <span className="gm-switch" aria-checked={isOffline} />
                </button>
              </div>

              {blockedUserIds.length > 0 && (
                <div>
                  <span className="gm-label">
                    {t('Bloklanganlar', 'Заблокированные', 'Blocked')} ({blockedUserIds.length})
                  </span>
                  <div className="gm-group">
                    {blockedUserIds.map((bid) => {
                      const bp = people.find((p) => p.id === bid);
                      return (
                        <div key={bid} className="gm-row">
                          <span className="flex-1 truncate">{bp?.name || bid}</span>
                          <button onClick={() => unblockUser(bid)} className="text-[15px] text-accent font-bold">
                            {t('Ochish', 'Разблокировать', 'Unblock')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="gm-group">
                <button
                  type="button"
                  onClick={() => void openExternalPage(apiPageUrl('/privacy'))}
                  className="gm-row"
                >
                  <span className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <FileText size={19} />
                  </span>
                  <span className="flex-1 min-w-0 text-left">
                    {t('Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy policy')}
                  </span>
                  <ChevronRight size={18} className="text-muted" />
                </button>
              </div>

              {confirmDelete ? (
                <div className="rounded-3xl bg-coral-soft p-4 space-y-3">
                  <p className="text-[14px] font-semibold text-ink leading-snug">
                    {t(
                      "Profil, check-in'lar, isbotlar, chatlar va e'lonlaringiz butunlay o'chiriladi. Buni qaytarib bo'lmaydi.",
                      'Профиль, чек-ины, доказательства, чаты и объявления будут удалены навсегда. Это нельзя отменить.',
                      'Your profile, check-ins, proofs, chats and posts will be deleted for good. This cannot be undone.'
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 h-12 rounded-full bg-surface text-ink text-[15px] font-bold"
                    >
                      {t('Bekor qilish', 'Отмена', 'Cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={async () => {
                        setDeleting(true);
                        try {
                          await deleteAccount();
                        } catch {
                          // deleteAccount already showed why
                        } finally {
                          setDeleting(false);
                        }
                      }}
                      className="flex-1 h-12 rounded-full bg-coral text-white text-[15px] font-bold disabled:opacity-60"
                    >
                      {deleting
                        ? t("O'chirilmoqda…", 'Удаление…', 'Deleting…')
                        : t("Ha, o'chirish", 'Да, удалить', 'Yes, delete')}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full h-14 rounded-full text-coral text-[15px] font-bold flex items-center justify-center gap-2 active:bg-coral-soft transition-colors"
                >
                  <Trash2 size={18} />
                  <span>{t("Hisobni o'chirish", 'Удалить аккаунт', 'Delete account')}</span>
                </button>
              )}
            </div>
          )}

          {/* 11. PRO / GO PREMIUM MODAL (Uzbekistan Pricing + Click/Payme/Uzum/Visa + XP Unlock) */}
          {activeModal === 'pro' && (
            <div className="py-4 space-y-4">
              <div className="text-center space-y-1.5">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-ink flex items-center justify-center mx-auto shadow-[0_12px_28px_-4px_rgba(245,158,11,0.55)] ring-4 ring-white">
                  <span className="text-2xl">👑</span>
                </div>
                <h3 className="text-base font-extrabold text-ink">
                  {t('Grow Mate PRO Imkoniyatlari', 'Преимущества Grow Mate PRO', 'Grow Mate PRO Benefits')}
                </h3>
                <p className="text-[15px] font-medium text-muted max-w-[260px] mx-auto leading-relaxed">
                  {t(
                    '2 barobar tezroq XP yig‘ing, e’lonlaringizni TOPda chiqaring va jiddiy maqsaddoshlarni toping.',
                    'Получайте 2x XP, поднимайте цели в ТОП и растите без ограничений.',
                    'Earn 2x XP per task, pin your goal posts to TOP, and unlock unlimited AI plans.'
                  )}
                </p>
              </div>

              {/* 4 Feature Checklist Cards */}
              <div className="space-y-1.5">
                {[
                  t('⚡ Har bir vazifa uchun 2x XP (+50 XP)', '⚡ 2x XP за каждую задачу (+50 XP)', '⚡ 2x XP reward for every daily task (+50 XP)'),
                  t("🚀 Maqsad e'lonlari 👑 PRO va ⚡ TOP belgisi bilan chiqadi", '🚀 Ваши цели выходят со значком 👑 PRO и ⚡ ТОП', '🚀 Goal posts highlighted with 👑 PRO & ⚡ TOP badge'),
                  t('🤖 Cheksiz AI Growth Planner va 90 kunlik chuqur analitika', '🤖 Безлимитный ИИ-планировщик и аналитика за 90 дней', '🤖 Unlimited AI Growth Planner & 90-day analytics'),
                  t('❄️ Har oy +3 ta bepul Streak Freeze himoya qalqoni', '❄️ +3 бесплатные Заморозки стрика каждый месяц', '❄️ +3 free Streak Freeze shields every month'),
                ].map((feature) => (
                  <div
                    key={feature}
                    className="p-2.5 rounded-2xl bg-surface-2 border border-line/80 flex items-center gap-2.5 text-[15px] font-bold text-ink"
                  >
                    <Check size={15} className="text-accent stroke-[2.8] shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              {/* 2 Pricing Cards: Monthly 29,000 so'm ($2.49) | Yearly 199,000 so'm ($15.99) */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => selectSubscriptionPlan('monthly')}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    subscription.planId === 'monthly'
                      ? 'bg-invert text-invert-ink border-invert shadow-md'
                      : 'bg-surface border-line text-ink'
                  }`}
                >
                  <p className="text-[11px] font-semibold opacity-75">
                    {t('Oylik obuna', 'На 1 месяц', 'Monthly')}
                  </p>
                  <p className="text-base font-extrabold mt-0.5">29,000 so'm</p>
                  <p className="text-[10px] opacity-75">$2.49 / {t('oy', 'мес', 'mo')}</p>
                </button>

                <button
                  type="button"
                  onClick={() => selectSubscriptionPlan('annual')}
                  className={`p-3 rounded-2xl border text-center transition-all relative ${
                    subscription.planId !== 'monthly'
                      ? 'bg-invert text-invert-ink border-invert shadow-md'
                      : 'bg-surface border-line text-ink'
                  }`}
                >
                  <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-accent text-accent-ink text-[9px] font-extrabold">
                    -43%
                  </span>
                  <p className="text-[11px] font-semibold opacity-75">
                    {t('Yillik obuna', 'На 1 год', 'Yearly')}
                  </p>
                  <p className="text-base font-extrabold mt-0.5">199,000 so'm</p>
                  <p className="text-[10px] opacity-75">
                    {t('16,500 so‘m/oy ($15.99)', '$15.99 / год', '$15.99 / yr')}
                  </p>
                </button>
              </div>

              {/* Payment Method Selector: Click | Payme | Uzum | Visa */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-muted">
                  {t("To'lov usulini tanlang:", 'Выберите способ оплаты:', 'Select payment method:')}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'click', label: '🔵 Click' },
                      { id: 'payme', label: '🩵 Payme' },
                      { id: 'uzum', label: '🟣 Uzum' },
                      { id: 'visa', label: '💳 Visa' },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`py-2 rounded-xl text-[11px] font-extrabold border transition-all ${
                        paymentMethod === pm.id
                          ? 'bg-invert text-invert-ink border-invert'
                          : 'bg-surface-2 text-ink border-line'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    updateUser({ isPro: true });
                    closeModal();
                    showToast(
                      t(
                        `👑 Grow Mate PRO (${paymentMethod.toUpperCase()}) orqali faollashtirildi!`,
                        `👑 Grow Mate PRO активирован через ${paymentMethod.toUpperCase()}!`,
                        `👑 Grow Mate PRO activated via ${paymentMethod.toUpperCase()}!`
                      )
                    );
                  }}
                  className="w-full h-12 gm-btn-primary text-[15px] font-bold"
                >
                  {t(
                    `👑 PRO ni Faollashtirish (${paymentMethod.toUpperCase()})`,
                    `👑 Активировать PRO (${paymentMethod.toUpperCase()})`,
                    `👑 Activate PRO (${paymentMethod.toUpperCase()})`
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeModal();
                    openModal('xp-shop');
                  }}
                  className="w-full h-12 rounded-full bg-amber-400/15 hover:bg-amber-400/25 text-amber-900 text-[15px] font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>⚡</span>
                  <span>
                    {t(
                      "Yoki yig'gan XP orqali bepul PRO oling (XP Do'koni) →",
                      'Или получите PRO бесплатно за XP (Магазин XP) →',
                      'Or unlock PRO for free using earned XP (XP Shop) →'
                    )}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* 11B. XP REWARD SHOP MODAL (Spend XP on Streak Freeze, Post Boost, AI Credits, Badges & 3-Day PRO) */}
          {activeModal === 'xp-shop' && (
            <div className="py-3.5 space-y-3.5">
              {/* Top Balance Banner */}
              <div className="p-4 rounded-2xl bg-invert text-invert-ink flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-white/70 font-medium">
                    {t('Sizning XP hisobingiz', 'Ваш баланс XP', 'Your XP Balance')}
                  </p>
                  <p className="text-2xl font-extrabold tracking-tight mt-0.5">
                    ⚡ {user.xp.toLocaleString()} XP
                  </p>
                </div>
                <div className="text-right text-[11px] text-white/80 space-y-0.5">
                  <p>❄️ {t('Qalqonlar', 'Заморозки', 'Freezes')}: <b>{streakFreezes}</b></p>
                  <p>🤖 {t('Bonus AI', 'Бонус ИИ', 'Bonus AI')}: <b>+{aiBonusCredits}</b></p>
                </div>
              </div>

              <p className="text-[15px] text-muted">
                {t(
                  "Kunlik vazifalar va Check-in orqali yig'gan XP laringizga quyidagi imkoniyatlarni xarid qiling:",
                  'Обменивайте заработанные за выполнение задач XP на бонусы и PRO-функции:',
                  'Spend the XP you earn from daily tasks and check-ins on boosts and PRO rewards:'
                )}
              </p>

              {/* 5 XP Shop Items */}
              <div className="space-y-2.5">
                {[
                  {
                    id: 'streak_freeze' as const,
                    icon: '❄️',
                    title: t('Streak Freeze (Muz qalqon)', 'Заморозка стрика (Streak Freeze)', 'Streak Freeze Shield'),
                    desc: t(
                      "1 kun vazifa bajara olmay qolsangiz, streak'ingiz kuyib ketmaydi.",
                      'Защищает ваш стрик, если вы пропустите 1 день.',
                      'Protects your growth streak if you miss a day.'
                    ),
                    cost: 100,
                  },
                  {
                    id: 'ai_credits' as const,
                    icon: '🤖',
                    title: t('+3 ta Qo‘shimcha AI Reja', '+3 Дополнительных ИИ-плана', '+3 Bonus AI Growth Plans'),
                    desc: t(
                      'AI Growth Planner orqali yangi maqsadlar uchun chuqur kunlik reja tuzish.',
                      'Дополнительные лимиты для генерации планов через ИИ.',
                      'Unlock 3 additional custom AI roadmap generations.'
                    ),
                    cost: 150,
                  },
                  {
                    id: 'post_boost' as const,
                    icon: '🚀',
                    title: t("E'lonni ⚡ TOPga chiqarish (24s)", 'Поднять цель в ⚡ ТОП (24ч)', 'Pin Goal Post to ⚡ TOP (24h)'),
                    desc: t(
                      "Maqsad e'loningiz Top goals ro'yxatida 1-o'ringa chiqib, ko'proq maqsaddosh yig'adi.",
                      'Ваша цель закрепляется на 1-м месте в списке со значком ⚡ ТОП.',
                      'Pins your goal post to the #1 spot in Matching with a ⚡ TOP badge.'
                    ),
                    cost: 250,
                  },
                  {
                    id: 'profile_title' as const,
                    icon: '🎖️',
                    title: t('Maxsus Profil Unvoni (Verified Badge)', 'Особый титул профиля (Badge)', 'Verified Profile Title Badge'),
                    desc: t(
                      'Ismingiz yonida "🔥 Intizomli" / "🎯 Top Achiever" nishoni ko‘rinib turadi.',
                      'Значок «🔥 Intizomli» / «🎯 Top Achiever» рядом с вашим именем.',
                      'Displays a verified badge next to your name on profile & goal posts.'
                    ),
                    cost: 400,
                  },
                  {
                    id: 'pro_3days' as const,
                    icon: '👑',
                    title: t('3 Kunlik Grow Mate PRO Obuna', '3 Дня Grow Mate PRO', '3-Day Grow Mate PRO Pass'),
                    desc: t(
                      "Pul to'lamasdan barcha PRO imkoniyatlar, 2x XP va oltin PRO nishonini oching!",
                      'Все функции PRO, 2x XP за задачи и золотой значок PRO бесплатно за XP!',
                      'Unlock all PRO features, 2x task XP, and the PRO crown badge with XP!'
                    ),
                    cost: 1200,
                  },
                ].map((item) => {
                  const canAfford = user.xp >= item.cost;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-surface border border-line flex items-center justify-center text-lg shrink-0 shadow-2xs">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[15px] font-extrabold text-ink truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-muted leading-snug mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => buyXpShopItem(item.id)}
                        className={`px-3 py-2 rounded-xl text-[15px] font-extrabold shrink-0 transition-all ${
                          canAfford
                            ? 'bg-invert text-invert-ink shadow-xs active:scale-95'
                            : 'bg-surface border border-line text-muted'
                        }`}
                      >
                        ⚡ {item.cost}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 12. BADGE DETAIL MODAL */}
          {activeModal === 'badge-detail' && modalPayload && (
            <div className="py-4 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
                <Trophy size={30} />
              </div>
              <h3 className="text-base font-bold text-ink">{modalPayload.title}</h3>
              <p className="text-[15px] text-muted">{modalPayload.description}</p>
              <button
                onClick={() => {
                  claimBadgeReward(modalPayload.id);
                  closeModal();
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                {modalPayload.isClaimed
                  ? 'Mukofot olingan ✓ (Yopish)'
                  : modalPayload.isUnlocked
                  ? `Mukofotni olish (+${modalPayload.xpReward} XP)`
                  : 'Yopish (Qulflangan)'}
              </button>
            </div>
          )}

          {/* 15. LIVE FIREBASE LEADERBOARD MODAL */}
          {activeModal === 'leaderboard' && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-surface-2 border border-line flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-bold text-ink">
                    {t('Grow Mate Onlayn Reyting', 'Онлайн-рейтинг Grow Mate', 'Grow Mate Live Leaderboard')}
                  </p>
                  <p className="text-[11px] text-muted">
                    {t(
                      'Eng faol foydalanuvchilar (XP va Streak bo‘yicha)',
                      'Самые активные участники по XP и стрику',
                      'Top members ranked by XP and daily streak'
                    )}
                  </p>
                </div>
                <Trophy size={20} className="text-amber-500" />
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto no-scrollbar">
                {leaderboardUsers.map((lu, idx) => (
                  <div
                    key={lu.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between ${
                      idx === 0
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-surface-2 border-line'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-extrabold text-[13px] text-ink">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                      </span>
                      <img
                        src={lu.avatar}
                        alt={lu.name}
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-ink truncate">{lu.name}</p>
                        <p className="text-[10px] text-muted truncate">
                          📍 {regionLabel(lu.location, language)} • 🔥 {lu.streak}d streak
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-surface border border-line text-[11px] font-extrabold text-ink shrink-0">
                      ⚡ {lu.xp} XP
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
