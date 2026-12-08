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
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { goalCategories, uzbekRegions } from '../../services/initialData';
import { getAnalyticsLog } from '../../services/analytics';
import { WallpaperType, TaskPriority, AIPlanRoutineItem, MatchPreferences } from '../../types';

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
    themeMode,
    setThemeMode,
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
    submitCheckInProof,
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
  const [proofNote, setProofNote] = useState('');
  const [proofTag, setProofTag] = useState('📸 Screenshot / Rasm');
  const [paymentMethod, setPaymentMethod] = useState<'click' | 'payme' | 'uzum' | 'visa'>('click');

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
      if (uzbekRegions.includes(modalPayload.location)) {
        setTeamLocation(modalPayload.location);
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
          className={`relative w-full max-w-md bg-white/95 backdrop-blur-2xl border-t sm:border border-[#E9EBF0] rounded-t-[30px] sm:rounded-[30px] p-5 shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar ${
            themeMode === 'dark' ? 'dark-mode !bg-[#131D23] !border-white/15' : ''
          }`}
        >
          {/* iOS Grabber Pill */}
          <div className="w-10 h-1.5 bg-[#E9EBF0] rounded-full mx-auto -mt-1 mb-3 shrink-0" />

          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#E9EBF0]">
            <h2 className="text-[16px] font-bold text-[#17191F] tracking-tight">
              {activeModal === 'goal-post-detail' && t('Maqsad tafsilotlari', 'Детали цели', 'Goal Details')}
              {activeModal === 'goal-post-actions' && t("E'lon amallari", 'Действия', 'Post Actions')}
              {activeModal === 'partner-profile' && t('Hamroh Profili', 'Профиль партнера', 'Partner Profile')}
              {activeModal === 'why-match' && t('Nega bu hamroh mos?', 'Почему этот партнер подходит?', 'Why This Match?')}
              {activeModal === 'match-preferences' && t('AI Match mezonlari', 'Критерии подбора', 'Match Preferences')}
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
              {activeModal === 'friends-list' && t("Do'stlar va Hamrohlar", 'Друзья и партнеры', 'Friends & Partners')}
              {activeModal === 'notifications' && t('Bildirishnomalar', 'Уведомления', 'Notifications')}
              {activeModal === 'edit-profile' && t('Profilni tahrirlash', 'Редактировать профиль', 'Edit Profile')}
              {activeModal === 'support' && t("Qo'llab-quvvatlash markazi", 'Центр поддержки', 'Help & Support')}
              {activeModal === 'about' && t('Ilova haqida', 'О приложении', 'About Grow Mate')}
              {activeModal === 'settings' && t('Sozlamalar va Tizim', 'Настройки и система', 'Settings & System')}
              {activeModal === 'pro' && t('Grow Mate PRO 👑', 'Grow Mate PRO 👑', 'Grow Mate PRO 👑')}
              {activeModal === 'xp-shop' && t("⚡ XP Do'koni (XP Shop)", '⚡ Магазин XP', '⚡ XP Reward Shop')}
              {activeModal === 'badge-detail' && t('Yutuq tafsiloti', 'Детали достижения', 'Achievement Detail')}
              {activeModal === 'checkin-proof' && t('Kunlik Check-in Isboti 🔥', 'Отчет Check-in 🔥', 'Daily Check-in Proof 🔥')}
              {activeModal === 'leaderboard' && t('Foydalanuvchilar Reytingi 🏆', 'Рейтинг участников 🏆', 'Live Leaderboard 🏆')}
            </h2>

            <button
              onClick={closeModal}
              aria-label="Yopish"
              className="w-8 h-8 rounded-full bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-center text-[#777E8B] hover:text-[#17191F]"
            >
              <X size={16} />
            </button>
          </div>

          {/* 1. GOAL POST DETAIL MODAL (with Likes, Comments, Share, Edit/Delete) */}
          {activeModal === 'goal-post-detail' && liveGoalPost && (
            <div className="py-3.5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-[#4778F5] bg-[#EAF0FF] px-2.5 py-0.5 rounded-full">
                    {goalCategories.find((c) => c.id === liveGoalPost.categoryId)?.label.uz ||
                      liveGoalPost.categoryId ||
                      'Maqsad'}
                  </span>
                  <h3 className="text-[18px] font-bold text-[#17191F] mt-1.5">
                    {liveGoalPost.title}
                  </h3>
                  <p className="text-[11px] text-[#777E8B]">
                    Muallif: <b className="text-[#17191F]">{getAuthorName(liveGoalPost.authorId)}</b> ({liveGoalPost.createdAt})
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleLikeGoalPost(liveGoalPost.id)}
                    className={`px-2.5 py-1.5 rounded-full border flex items-center gap-1 text-xs font-bold ${
                      liveGoalPost.likedByIds?.includes(user.id)
                        ? 'bg-[#E45D65]/10 border-[#E45D65]/30 text-[#E45D65]'
                        : 'bg-[#F7F8FA] border-[#E9EBF0] text-[#777E8B]'
                    }`}
                  >
                    <Heart
                      size={14}
                      className={liveGoalPost.likedByIds?.includes(user.id) ? 'fill-current' : ''}
                    />
                    <span>{liveGoalPost.likedByIds?.length || 0}</span>
                  </button>

                  <button
                    onClick={() => shareGoalPost(liveGoalPost.id)}
                    aria-label="Ulashish"
                    className="p-2 rounded-full border bg-[#F7F8FA] border-[#E9EBF0] text-[#777E8B] hover:text-[#17191F]"
                  >
                    <Share2 size={15} />
                  </button>

                  <button
                    onClick={() => toggleSaveGoalPost(liveGoalPost.id)}
                    aria-label="Saqlash"
                    className={`p-2 rounded-full border ${
                      savedPostIds.includes(liveGoalPost.id)
                        ? 'bg-[#EAF0FF] border-[#4778F5] text-[#4778F5]'
                        : 'bg-[#F7F8FA] border-[#E9EBF0] text-[#777E8B]'
                    }`}
                  >
                    <Bookmark
                      size={15}
                      className={savedPostIds.includes(liveGoalPost.id) ? 'fill-current' : ''}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-center">
                  <MapPin size={14} className="mx-auto text-[#4778F5] mb-0.5" />
                  <p className="text-xs font-bold text-[#17191F]">{liveGoalPost.location}</p>
                  <p className="text-[10px] text-[#777E8B]">Hudud</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-center">
                  <Clock size={14} className="mx-auto text-[#4778F5] mb-0.5" />
                  <p className="text-xs font-bold text-[#17191F]">
                    {liveGoalPost.durationDays} kun
                  </p>
                  <p className="text-[10px] text-[#777E8B]">Muddat</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-center">
                  <Users size={14} className="mx-auto text-[#4778F5] mb-0.5" />
                  <p className="text-xs font-bold text-[#17191F]">
                    {liveGoalPost.memberIds?.length || 1}/{liveGoalPost.peopleNeeded}
                  </p>
                  <p className="text-[10px] text-[#777E8B]">A'zolar</p>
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
                  <div className="p-3.5 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#17191F]">
                        👥 {t("Guruh a'zolari", 'Участники группы', 'Group Members')}
                      </span>
                      <span className="text-[11px] font-bold text-[#777E8B]">
                        {resolved.length}/{liveGoalPost.peopleNeeded}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {resolved.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#E9EBF0]"
                        >
                          <div className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                            {m.avatar ? (
                              <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{(m.name || 'M').trim().charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#17191F] truncate">
                              {m.name}
                              {m.isMe ? ` (${t('Siz', 'Вы', 'You')})` : ''}
                            </p>
                            {m.location && (
                              <p className="text-[10px] text-[#777E8B] truncate">{m.location}</p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                              m.isOwner
                                ? 'bg-amber-400/20 text-amber-800'
                                : 'bg-[#10B981]/15 text-[#0F9F6E]'
                            }`}
                          >
                            {m.isOwner ? `👑 ${t('Muallif', 'Автор', 'Author')}` : t("A'zo", 'Участник', 'Member')}
                          </span>
                        </div>
                      ))}
                      {resolved.length < liveGoalPost.peopleNeeded && (
                        <p className="text-[11px] text-[#777E8B] text-center pt-0.5">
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

              <div className="p-3.5 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] space-y-1">
                <span className="text-[11px] font-bold text-[#777E8B]">Tavsif</span>
                <p className="text-xs text-[#17191F] leading-relaxed">
                  {liveGoalPost.description}
                </p>
              </div>

              {/* Author's Pending Join Requests Panel */}
              {isSameUser(liveGoalPost.authorId) &&
                (liveGoalPost.pendingRequests?.length || 0) > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#17191F]">
                        🔔 {t(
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
                          className="p-2.5 rounded-xl bg-white border border-amber-100 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[#111315] text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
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
                              <p className="text-xs font-bold text-[#17191F] truncate">
                                {req.userName}
                                {req.userAge ? `, ${req.userAge}` : ''}
                              </p>
                              <p className="text-[10px] text-[#777E8B] truncate">
                                {req.userLocation || 'Toshkent'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => acceptGoalJoinRequest(liveGoalPost.id, req.userId)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#111315] text-white text-[11px] font-bold"
                            >
                              {t('Qabul qilish', 'Принять', 'Accept')}
                            </button>
                            <button
                              onClick={() => rejectGoalJoinRequest(liveGoalPost.id, req.userId)}
                              className="px-2 py-1.5 rounded-lg bg-[#F2F4F7] text-[#6B7280] text-[11px] font-bold"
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
                <span className="text-xs font-bold text-[#17191F]">
                  Izohlar ({liveGoalPost.comments?.length || 0})
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                  {(liveGoalPost.comments || []).map(
                    (c: { id: string; authorName: string; text: string; createdAt: string }) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#17191F]">{c.authorName}</span>
                          <span className="text-[10px] text-[#777E8B]">{c.createdAt}</span>
                        </div>
                        <p className="text-[11px] text-[#777E8B] mt-0.5">{c.text}</p>
                      </div>
                    )
                  )}
                  {(!liveGoalPost.comments || liveGoalPost.comments.length === 0) && (
                    <p className="text-[11px] text-[#777E8B]">Birinchi bo'lib izoh qoldiring!</p>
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
                    placeholder="Izoh yozing..."
                    className="flex-1 h-10 px-3 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs focus:outline-none focus:border-[#4778F5]"
                  />
                  <button
                    onClick={() => {
                      if (!commentText.trim()) return;
                      addGoalPostComment(liveGoalPost.id, commentText);
                      setCommentText('');
                    }}
                    className="px-3.5 h-10 rounded-xl gm-btn-primary text-xs font-bold"
                  >
                    Yuborish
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
                  <div className="space-y-2">
                    {isPending && !isMember && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
                        ⏳ {t(
                          "So'rovingiz muallifga yuborildi. Muallif tasdiqlashi bilan Telegram uslubidagi guruh chati ochiladi!",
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
                            className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle size={16} />
                            <span>
                              {t(
                                `Guruh Chatini Ochish (${memberCount})`,
                                `Открыть групповой чат (${memberCount})`,
                                `Open Group Chat (${memberCount})`
                              )}
                            </span>
                          </button>
                          {!isAuthor && (
                            <button
                              onClick={() => leaveGoalPost(liveGoalPost.id)}
                              className="px-3.5 h-11 rounded-2xl bg-[#F2F4F7] text-[#6B7280] text-xs font-bold"
                            >
                              {t('Chiqish', 'Выйти', 'Leave')}
                            </button>
                          )}
                        </>
                      ) : isPending ? (
                        <button
                          onClick={() => cancelGoalJoinRequest(liveGoalPost.id)}
                          className="flex-1 h-11 rounded-2xl bg-amber-500/15 text-amber-800 border border-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <span>⏳ {t("So'rovni bekor qilish", 'Отменить запрос', 'Cancel Request')}</span>
                        </button>
                      ) : isFull ? (
                        <button
                          disabled
                          className="flex-1 h-11 rounded-2xl bg-[#F2F4F7] text-[#9CA3AF] text-xs font-bold flex items-center justify-center cursor-not-allowed"
                        >
                          {t("Joylar to'lgan", 'Места заполнены', 'Group Full')} ({memberCount}/
                          {liveGoalPost.peopleNeeded})
                        </button>
                      ) : (
                        <button
                          onClick={() => requestJoinGoalPost(liveGoalPost.id)}
                          className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold flex items-center justify-center gap-1.5"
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
                            className="px-3.5 h-11 rounded-2xl bg-[#EAF0FF] text-[#4778F5] text-xs font-bold flex items-center gap-1"
                          >
                            <Edit3 size={14} />
                            <span>{t('Tahrir', 'Изм.', 'Edit')}</span>
                          </button>
                          <button
                            onClick={() => deleteGoalPost(liveGoalPost.id)}
                            className="px-3.5 h-11 rounded-2xl bg-[#E45D65]/10 text-[#E45D65] text-xs font-bold"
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
                className="w-full p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs font-bold text-[#17191F] flex items-center justify-between"
              >
                <span>📄 E'lon tafsilotlari va izohlar</span>
                <span>&rarr;</span>
              </button>

              <button
                onClick={() => {
                  toggleSaveGoalPost(liveGoalPost.id);
                  closeModal();
                }}
                className="w-full p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs font-bold text-[#17191F] flex items-center justify-between"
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
                className="w-full p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs font-bold text-[#17191F] flex items-center justify-between"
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
                    className="w-full p-3 rounded-2xl bg-[#EAF0FF] text-[#4778F5] text-xs font-bold flex items-center justify-between"
                  >
                    <span>✏️ E'lonni tahrirlash</span>
                    <Edit3 size={15} />
                  </button>
                  <button
                    onClick={() => deleteGoalPost(liveGoalPost.id)}
                    className="w-full p-3 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold flex items-center justify-between"
                  >
                    <span>🗑️ E'lonni o'chirish</span>
                    <Trash2 size={15} />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    reportUser(liveGoalPost.authorId, "Maqsad e'loni bo'yicha shikoyat");
                  }}
                  className="w-full p-3 rounded-2xl bg-[#EBAA45]/12 text-[#17191F] text-xs font-bold flex items-center justify-between"
                >
                  <span>⚠️ Shikoyat yuborish (Report Post)</span>
                  <ShieldAlert size={15} className="text-[#EBAA45]" />
                </button>
              )}
            </div>
          )}

          {/* 2. PARTNER PROFILE MODAL */}
          {activeModal === 'partner-profile' && modalPayload && (
            <div className="py-3.5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[17px] font-bold text-[#17191F]">
                    {modalPayload.name}, {modalPayload.age}
                  </h3>
                  <p className="text-xs text-[#777E8B]">
                    📍 {modalPayload.location} • 🔥 {modalPayload.streak || 10} kun streak
                  </p>
                </div>
                <span className="text-xs font-bold text-[#28A879] bg-[#28A879]/12 px-3 py-1 rounded-full">
                  {modalPayload.matchScore || 92}% Mos
                </span>
              </div>

              <p className="text-xs text-[#17191F] leading-relaxed bg-[#F7F8FA] p-3 rounded-2xl border border-[#E9EBF0]">
                {modalPayload.bio}
              </p>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#777E8B]">Maqsad va vaqti</span>
                <div className="flex flex-wrap gap-1.5">
                  {(modalPayload.goals || []).map((g: string, i: number) => (
                    <span
                      key={i}
                      className="text-[11px] font-semibold bg-[#EAF0FF] text-[#4778F5] px-2.5 py-1 rounded-full"
                    >
                      🎯 {g}
                    </span>
                  ))}
                </div>
                {modalPayload.availability && (
                  <p className="text-xs text-[#777E8B] pt-1">
                    ⏰ Bo'sh vaqti: {modalPayload.availability}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {connectionStates[modalPayload.id] === 'connected' ? (
                  <>
                    <button
                      onClick={() => {
                        closeModal();
                        setActiveThreadId(modalPayload.id);
                        setCurrentScreen('chat');
                      }}
                      className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold"
                    >
                      Xabar yozish (Chat)
                    </button>
                    <button
                      onClick={() => {
                        endPartnership(modalPayload.id);
                        closeModal();
                      }}
                      className="px-3 h-11 rounded-2xl bg-[#EBAA45]/15 text-[#17191F] text-xs font-bold"
                    >
                      Hamkorlikni tugatish
                    </button>
                  </>
                ) : connectionStates[modalPayload.id] === 'pending' ? (
                  <button
                    onClick={() => {
                      cancelConnectionRequest(modalPayload.id);
                      closeModal();
                    }}
                    className="flex-1 h-11 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] text-[#777E8B] text-xs font-bold"
                  >
                    ⏳ So'rovni bekor qilish
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      sendConnectionRequest(modalPayload.id);
                      closeModal();
                    }}
                    className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold"
                  >
                    Bog'lanish so'rovi yuborish
                  </button>
                )}

                <button
                  onClick={() => blockUser(modalPayload.id)}
                  className="px-3.5 h-11 rounded-2xl bg-[#E45D65]/10 text-[#E45D65] text-xs font-bold"
                >
                  Bloklash
                </button>
              </div>
            </div>
          )}

          {/* 3. WHY THIS MATCH? MODAL */}
          {activeModal === 'why-match' && modalPayload && (
            <div className="py-3.5 space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-[#EAF0FF] flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#315ED1]">
                    {modalPayload.name} bilan moslik ko'rsatkichi
                  </p>
                  <p className="text-[11px] text-[#4778F5]">
                    Sizning maqsadlaringiz va bo'sh vaqtingizga asoslangan
                  </p>
                </div>
                <span className="text-xl font-extrabold text-[#4778F5]">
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
                    className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#17191F]">{item.criterion}</span>
                      <span className="text-[#28A879]">{item.score}%</span>
                    </div>
                    <p className="text-[11px] text-[#777E8B]">{item.detail}</p>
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                {connectionStates[modalPayload.id] === 'connected'
                  ? 'Xabar yozish (Chat)'
                  : "Hamkorlik so'rovi yuborish"}
              </button>
            </div>
          )}

          {/* 4. MATCHING PREFERENCES MODAL (Editable Form) */}
          {activeModal === 'match-preferences' && (
            <div className="py-3.5 space-y-3">
              <p className="text-xs text-[#777E8B]">
                AI Match mezonlarini o'zgartiring va tavsiyalarni yangilang:
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                Mezonlarni saqlash
              </button>
            </div>
          )}

          {/* 5. CREATE TEAM & EDIT TEAM MODAL */}
          {(activeModal === 'create-team' || activeModal === 'edit-team') && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
                  Jamoa nomi
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Masalan: IELTS 8.0 Morning Guild"
                  className="w-full gm-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
                  Jamoa maqsadi
                </label>
                <input
                  type="text"
                  value={teamGoal}
                  onChange={(e) => setTeamGoal(e.target.value)}
                  placeholder="Masalan: 60 kunda Speaking va Writing 7.5+"
                  className="w-full gm-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={teamCategory}
                  onChange={(e) => setTeamCategory(e.target.value)}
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
                <select
                  value={teamLocation}
                  onChange={(e) => setTeamLocation(e.target.value)}
                  className="w-full gm-input"
                >
                  {uzbekRegions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  {customLocations.map((cLoc) => (
                    <option key={cLoc} value={cLoc}>
                      📍 {cLoc}
                    </option>
                  ))}
                  <option value="other">📍 Boshqa hudud...</option>
                </select>
              </div>

              {teamCategory === 'other' && (
                <input
                  type="text"
                  value={customTeamCategory}
                  onChange={(e) => setCustomTeamCategory(e.target.value)}
                  placeholder="Jamoa kategoriyasini yozing..."
                  className="w-full gm-input"
                />
              )}

              {teamLocation === 'other' && (
                <input
                  type="text"
                  value={customTeamLocation}
                  onChange={(e) => setCustomTeamLocation(e.target.value)}
                  placeholder="Hudud nomini yozing (masalan: Andijon, Online...)"
                  className="w-full gm-input"
                />
              )}

              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
                  Maksimal a'zolar soni: {teamCapacity} kishi
                </label>
                <input
                  type="range"
                  min={3}
                  max={25}
                  value={teamCapacity}
                  onChange={(e) => setTeamCapacity(Number(e.target.value))}
                  className="w-full accent-[#4778F5]"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (!teamName.trim()) {
                      showToast('Jamoa nomini kiriting');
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
                  className="flex-1 h-12 rounded-2xl gm-btn-primary text-xs font-bold"
                >
                  {activeModal === 'edit-team' ? 'Saqlash' : 'Jamoani yaratish'}
                </button>

                {activeModal === 'edit-team' && modalPayload && (
                  <button
                    onClick={() => deleteTeam(modalPayload.id)}
                    className="px-4 h-12 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold"
                  >
                    O'chirish
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 5B. INVITE MEMBER TO TEAM MODAL */}
          {activeModal === 'invite-member' && modalPayload && (
            <div className="py-3.5 space-y-2.5">
              <p className="text-xs text-[#777E8B]">
                <b>{modalPayload.name}</b> jamoasiga taklif qilish uchun hamroh tanlang:
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
                {people.map((p) => {
                  const alreadyInTeam = modalPayload.memberIds?.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      className="p-2.5 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        {p.avatar ? (
                          <img
                            src={p.avatar}
                            alt={p.name}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#EAF0FF] text-[#4778F5] flex items-center justify-center font-bold text-xs">
                            {p.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-[#17191F]">{p.name}</p>
                          <p className="text-[10px] text-[#777E8B]">{p.location}</p>
                        </div>
                      </div>
                      <button
                        disabled={alreadyInTeam}
                        onClick={() => inviteTeamMember(modalPayload.id, p.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                          alreadyInTeam
                            ? 'bg-[#E9EBF0] text-[#777E8B]'
                            : 'bg-[#4778F5] text-white'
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
              <p className="text-xs text-[#777E8B]">
                Hamrohingiz bilan navbatdagi check-in vaqtini belgilang:
              </p>
              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                Check-in belgilash va xabar yuborish
              </button>
            </div>
          )}

          {/* 6. REPORT / BLOCK USER MODAL */}
          {activeModal === 'report-block' && modalPayload && (
            <div className="py-3.5 space-y-2.5">
              <p className="text-xs text-[#777E8B]">
                Grow Mate xavfsizlik qoidalariga muvofiq <b>{modalPayload.name}</b> bo'yicha amal tanlang:
              </p>
              {[
                'Spam yoki reklama tarqatish',
                "Nojo'ya xatti-harakat yoki haqorat",
                "Soxta profil ma'lumotlari",
              ].map((reason, idx) => (
                <button
                  key={idx}
                  onClick={() => reportUser(modalPayload.id, reason)}
                  className="w-full p-3 rounded-2xl bg-[#EBAA45]/12 text-[#17191F] text-xs font-bold flex items-center justify-between"
                >
                  <span>⚠️ Shikoyat: {reason}</span>
                  <ShieldAlert size={16} className="text-[#EBAA45]" />
                </button>
              ))}
              <button
                onClick={() => blockUser(modalPayload.id)}
                className="w-full p-3 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold flex items-center justify-between"
              >
                <span>🚫 Foydalanuvchini bloklash (Block User)</span>
                <Trash2 size={16} />
              </button>
            </div>
          )}

          {/* 7. QUICK ADD TASK & TASK DETAIL MODAL */}
          {(activeModal === 'quick-add' || activeModal === 'task-detail') && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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

              <label className="flex items-center gap-2 text-xs font-semibold text-[#17191F] px-3 py-2.5 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={taskShared}
                  onChange={(e) => setTaskShared(e.target.checked)}
                  className="accent-[#4778F5]"
                />
                <span>
                  🤝 {t('Hamroh bilan birgalikda bajarish', 'Выполнять вместе с партнером', 'Share with accountability partner')}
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
                  className="flex-1 h-12 rounded-2xl gm-btn-primary text-xs font-bold"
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
                        className="px-3.5 h-12 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold"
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
                          ? 'bg-[#4778F5] text-white'
                          : 'bg-[#F7F8FA] text-[#777E8B]'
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
                  className="text-[11px] font-bold text-[#4778F5] bg-[#EAF0FF] px-2.5 py-1 rounded-full"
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
                      className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            t.completed
                              ? 'bg-[#28A879] text-white'
                              : 'border border-[#777E8B] text-transparent'
                          }`}
                        >
                          <Check size={12} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${
                              t.completed ? 'line-through text-[#777E8B]' : 'text-[#17191F]'
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-[10px] text-[#777E8B]">
                            {t.duration} • {t.date}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => openModal('task-detail', t)}
                          className="p-1.5 rounded-lg text-[#777E8B] hover:text-[#17191F]"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 rounded-lg text-[#E45D65]"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>

              <button
                onClick={() => openModal('quick-add')}
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold flex items-center justify-center gap-1.5"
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                Kalendarga qo'shish
              </button>
            </div>
          )}

          {/* 7D. ADD PROJECT & PROJECT OPTIONS MODAL */}
          {activeModal === 'add-project' && (
            <div className="py-3.5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
              <label className="flex items-center gap-2 text-xs font-semibold text-[#17191F] px-3 py-2.5 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={projShared}
                  onChange={(e) => setProjShared(e.target.checked)}
                  className="accent-[#4778F5]"
                />
                <span>🤝 Hamroh bilan umumiy (Shared Project)</span>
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                Loyihani yaratish
              </button>
            </div>
          )}

          {activeModal === 'project-options' && liveProject && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#17191F]">{liveProject.title}</p>
                  <p className="text-[11px] text-[#777E8B]">
                    {liveProject.completedTasks}/{liveProject.totalTasks} vazifa bajarildi
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#28A879]">
                  {liveProject.progress}%
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  className="p-3 rounded-2xl bg-[#28A879]/15 text-[#28A879] text-xs font-bold"
                >
                  +1 Vazifa bajarildi
                </button>
                <button
                  onClick={() =>
                    updateProject(liveProject.id, { isShared: !liveProject.isShared })
                  }
                  className="p-3 rounded-2xl bg-[#EAF0FF] text-[#4778F5] text-xs font-bold"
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
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold"
                >
                  Saqlash
                </button>
                <button
                  onClick={() => deleteProject(liveProject.id)}
                  className="px-4 h-11 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold"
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
                  Hudud
                </label>
                <select
                  value={goalLocation}
                  onChange={(e) => setGoalLocation(e.target.value)}
                  className="w-full gm-input"
                >
                  {uzbekRegions.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                Maqsadni yaratish
              </button>
            </div>
          )}

          {activeModal === 'goal-milestones' && liveGoal && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#17191F]">{liveGoal.title}</p>
                  <p className="text-[11px] text-[#777E8B]">
                    {liveGoal.completedSessions}/{liveGoal.totalSessions} sessiya
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#4778F5]">
                  {liveGoal.progress}%
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#17191F]">
                  Bosqichlar (Milestones)
                </span>
                {(liveGoal.milestones || []).map(
                  (ms: { id: string; title: string; completed: boolean }) => (
                    <div
                      key={ms.id}
                      onClick={() => toggleGoalMilestone(liveGoal.id, ms.id)}
                      className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center ${
                            ms.completed
                              ? 'bg-[#28A879] text-white'
                              : 'border border-[#777E8B] text-transparent'
                          }`}
                        >
                          <Check size={11} />
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            ms.completed ? 'line-through text-[#777E8B]' : 'text-[#17191F]'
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
                        className="text-[#E45D65] p-1"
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
                  className="flex-1 h-10 px-3 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs"
                />
                <button
                  onClick={() => {
                    if (!milestoneTitle.trim()) return;
                    addGoalMilestone(liveGoal.id, milestoneTitle);
                    setMilestoneTitle('');
                  }}
                  className="px-3 h-10 rounded-xl gm-btn-primary text-xs font-bold"
                >
                  + Qo'shish
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => updateGoalProgress(liveGoal.id, 1)}
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold"
                >
                  +1 Sessiya bajarish
                </button>
                <button
                  onClick={() => togglePauseGoal(liveGoal.id)}
                  className="px-3.5 h-11 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] text-xs font-bold text-[#17191F]"
                >
                  {liveGoal.paused ? 'Davom ettirish' : 'Pauza'}
                </button>
                <button
                  onClick={() => deleteGoal(liveGoal.id)}
                  className="px-3.5 h-11 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold"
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
                <label className="block text-xs font-bold text-[#17191F] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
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
                  className="flex-1 h-11 rounded-2xl gm-btn-primary text-xs font-bold"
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
                    className="px-4 h-11 rounded-2xl bg-[#E45D65]/12 text-[#E45D65] text-xs font-bold flex items-center gap-1"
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
                    className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between"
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
                        <div className="w-10 h-10 rounded-full bg-[#EAF0FF] text-[#4778F5] flex items-center justify-center font-bold text-xs">
                          {person.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-bold text-[#17191F]">{person.name}</p>
                        <p className="text-[10px] text-[#777E8B]">
                          {person.location} • 🔥 {person.streak}d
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
                      className="px-3 py-1.5 rounded-xl bg-[#EAF0FF] text-[#4778F5] text-xs font-bold flex items-center gap-1"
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
            <div className="py-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#777E8B]">
                  So'nggi xabarlar ({notifications.filter((n) => !n.read).length} yangi)
                </span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-xs font-semibold text-[#4778F5]"
                >
                  Hammasini o'qilgan qilish
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => openNotification(n)}
                    className={`p-3 rounded-2xl border text-xs cursor-pointer flex items-start justify-between gap-2 ${
                      n.read
                        ? 'bg-[#F7F8FA] border-[#E9EBF0] text-[#777E8B]'
                        : 'bg-[#EAF0FF]/60 border-[#4778F5]/30 text-[#17191F] font-medium'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[#17191F]">{n.title}</span>
                        <span className="text-[10px] text-[#777E8B]">{n.time}</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">{n.message}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(n.id);
                      }}
                      aria-label="O'chirish"
                      className="p-1 text-[#777E8B] hover:text-[#E45D65]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-xs text-center text-[#777E8B] py-4">
                    Bildirishnomalar yo'q
                  </p>
                )}
              </div>

              {/* Notification Settings toggles */}
              <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] space-y-2">
                <span className="text-[11px] font-bold text-[#17191F] block">
                  Bildirishnoma sozlamalari
                </span>
                {(
                  [
                    { key: 'partnerActivity', label: "Hamroh faolligi va so'rovlar" },
                    { key: 'dailyReminder', label: 'Kunlik vazifa eslatmalari' },
                    { key: 'teamUpdates', label: 'Jamoa xabarlari' },
                    { key: 'chatMessages', label: 'Chat xabarlari' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between text-xs text-[#17191F] cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(notificationSettings[item.key])}
                      onChange={(e) =>
                        updateNotificationSettings({ [item.key]: e.target.checked })
                      }
                      className="accent-[#4778F5]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 9. EDIT PROFILE MODAL */}
          {activeModal === 'edit-profile' && (
            <div className="py-3 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-xs font-bold text-[#777E8B] block mb-1">
                    Ism familiya
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#777E8B] block mb-1">
                    Yosh
                  </label>
                  <input
                    type="number"
                    value={editAge}
                    onChange={(e) => setEditAge(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#777E8B] block mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full gm-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#777E8B] block mb-1">
                    Hudud
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#777E8B] block mb-1">
                    Kunlik vaqt
                  </label>
                  <input
                    type="text"
                    value={editAvailability}
                    onChange={(e) => setEditAvailability(e.target.value)}
                    className="w-full gm-input"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#777E8B] block mb-1">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  rows={3}
                  className="w-full rounded-2xl border border-[#E9EBF0] p-3 text-xs text-[#17191F] resize-none"
                />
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
                className="w-full h-12 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                O'zgarishlarni saqlash
              </button>
            </div>
          )}

          {/* 9B. SUPPORT & HELP CENTER MODAL */}
          {activeModal === 'support' && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-[#EAF0FF] text-xs text-[#315ED1] space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <HelpCircle size={15} />
                  <span>Grow Mate Qo'llab-quvvatlash Markazi</span>
                </p>
                <p className="text-[11px]">
                  Savol, taklif yoki texnik muammo bo'lsa yozib qoldiring.
                </p>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="font-bold text-[#17191F]">Ko'p beriladigan savollar (FAQ):</p>
                <div className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0]">
                  <p className="font-bold text-[#17191F]">1. AI Match qanday ishlaydi?</p>
                  <p className="text-[11px] text-[#777E8B]">
                    Sizning qiziqishlaringiz, yoshingiz, hududingiz va bo'sh vaqtingiz asosida eng mos hamrohni topadi.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0]">
                  <p className="font-bold text-[#17191F]">2. Streak qanday saqlanadi?</p>
                  <p className="text-[11px] text-[#777E8B]">
                    Har kuni kamida 1 ta vazifa yoki maqsad sessiyasini bajarganingizda streak oshadi.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#17191F] mb-1">
                  Murojaat yoki fikr-mulohaza yuborish
                </label>
                <textarea
                  value={supportMsg}
                  onChange={(e) => setSupportMsg(e.target.value)}
                  rows={3}
                  placeholder="Xabaringizni yozing..."
                  className="w-full rounded-2xl border border-[#E9EBF0] p-3 text-xs text-[#17191F] resize-none"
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
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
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
                  <h4 className="text-base font-extrabold text-[var(--gm-text)]">Grow Mate v2.0</h4>
                  <p className="text-xs font-medium text-[var(--gm-text-secondary)]">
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
                    title: t('Streak va Analitika', 'Стрики и Аналитика', 'Streaks & Analytics'),
                    desc: t('Har kungi intizomingizni real vaqtda kuzatib boring.', 'Отслеживайте вашу ежедневную дисциплину в реальном времени.', 'Track your daily consistency in real time.'),
                  },
                ].map((item) => (
                  <div key={item.title} className="p-3 rounded-2xl gm-bento-card space-y-0.5">
                    <p className="text-xs font-extrabold text-[var(--gm-text)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--gm-text-secondary)]">{item.desc}</p>
                  </div>
                ))}
              </div>

              <p className="text-center text-[11px] text-[var(--gm-text-muted)]">
                © 2026 Grow Mate • Tashkent, Uzbekistan
              </p>
            </div>
          )}

          {/* 10. SETTINGS MODAL (Language, Offline & Quick Links — No Dark/Light Mode) */}
          {activeModal === 'settings' && (
            <div className="py-3.5 space-y-4">
              {/* 3-Language Switcher (O'zbek | Русский | English) */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#17191F] block">
                  {t('Ilova tili', 'Язык приложения', 'App Language')}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'uz', label: "🇺🇿 O'zbek" },
                      { id: 'ru', label: '🇷🇺 Русский' },
                      { id: 'en', label: '🇬🇧 English' },
                    ] as const
                  ).map((langItem) => (
                    <button
                      key={langItem.id}
                      type="button"
                      onClick={() => setLanguage(langItem.id)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                        language === langItem.id
                          ? 'bg-[#111315] border-[#111315] text-white'
                          : 'bg-[#F7F8FA] border-[#E9EBF0] text-[#777E8B]'
                      }`}
                    >
                      {langItem.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Offline Mode Toggle */}
              <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <WifiOff size={16} className="text-[#EBAA45]" />
                  <p className="text-xs font-bold text-[#17191F]">
                    {t('Oflayn rejim', 'Офлайн-режим', 'Offline mode')}
                  </p>
                </div>
                <button
                  onClick={() => setIsOffline(!isOffline)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isOffline
                      ? 'bg-[#EBAA45] text-white'
                      : 'bg-white border border-[#E9EBF0] text-[#777E8B]'
                  }`}
                >
                  {isOffline ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Blocked Users Management */}
              {blockedUserIds.length > 0 && (
                <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] space-y-1.5">
                  <span className="text-xs font-bold text-[#17191F] block">
                    {t('Bloklanganlar', 'Заблокированные', 'Blocked')} ({blockedUserIds.length})
                  </span>
                  {blockedUserIds.map((bid) => {
                    const bp = people.find((p) => p.id === bid);
                    return (
                      <div key={bid} className="flex items-center justify-between text-xs">
                        <span>{bp?.name || bid}</span>
                        <button
                          onClick={() => unblockUser(bid)}
                          className="text-[#4778F5] font-bold"
                        >
                          {t('Ochish', 'Разблокировать', 'Unblock')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Screen Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    closeModal();
                    setCurrentScreen('calendar');
                  }}
                  className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-[#17191F] text-[11px] font-bold"
                >
                  📅 {t('Kalendar', 'Календарь', 'Calendar')}
                </button>
                <button
                  onClick={() => {
                    closeModal();
                    setCurrentScreen('projects');
                  }}
                  className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-[#17191F] text-[11px] font-bold"
                >
                  📁 {t('Loyihalar', 'Проекты', 'Projects')}
                </button>
                <button
                  onClick={() => {
                    closeModal();
                    setCurrentScreen('achievements');
                  }}
                  className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E9EBF0] text-[#17191F] text-[11px] font-bold"
                >
                  🏆 {t('Yutuqlar', 'Награды', 'Badges')}
                </button>
              </div>

              {/* Delete Account Only (No Logout in Settings) */}
              <button
                onClick={deleteAccount}
                className="w-full p-3 rounded-2xl bg-[#E45D65]/10 text-[#E45D65] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>{t("Hisobni o'chirish", 'Удалить аккаунт', 'Delete Account')}</span>
              </button>
            </div>
          )}

          {/* 11. PRO / GO PREMIUM MODAL (Uzbekistan Pricing + Click/Payme/Uzum/Visa + XP Unlock) */}
          {activeModal === 'pro' && (
            <div className="py-4 space-y-4">
              <div className="text-center space-y-1.5">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-900 flex items-center justify-center mx-auto shadow-[0_12px_28px_-4px_rgba(245,158,11,0.55)] ring-4 ring-white">
                  <span className="text-2xl">👑</span>
                </div>
                <h3 className="text-base font-extrabold text-[#111315]">
                  {t('Grow Mate PRO Imkoniyatlari', 'Преимущества Grow Mate PRO', 'Grow Mate PRO Benefits')}
                </h3>
                <p className="text-xs font-medium text-slate-600 max-w-[260px] mx-auto leading-relaxed">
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
                    className="p-2.5 rounded-2xl bg-[#F4FCFA] border border-slate-200/80 flex items-center gap-2.5 text-xs font-bold text-slate-800"
                  >
                    <Check size={15} className="text-[#0EA598] stroke-[2.8] shrink-0" />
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
                      ? 'bg-[#111315] text-white border-[#111315] shadow-md'
                      : 'bg-white border-slate-200 text-slate-900'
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
                      ? 'bg-[#111315] text-white border-[#111315] shadow-md'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#10B981] text-white text-[9px] font-extrabold">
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
                <p className="text-[11px] font-bold text-[#777E8B]">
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
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : 'bg-[#F7F8FA] text-[#17191F] border-[#E9EBF0]'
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
                  className="w-full h-12 gm-btn-primary text-xs font-bold"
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
                  className="w-full h-10 rounded-full bg-amber-400/15 hover:bg-amber-400/25 text-amber-900 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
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
              <div className="p-4 rounded-2xl bg-[#111315] text-white flex items-center justify-between">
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

              <p className="text-xs text-[#777E8B]">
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
                      className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-white border border-[#E9EBF0] flex items-center justify-center text-lg shrink-0 shadow-2xs">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#17191F] truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#777E8B] leading-snug mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => buyXpShopItem(item.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${
                          canAfford
                            ? 'bg-[#111315] text-white shadow-xs active:scale-95'
                            : 'bg-white border border-[#E9EBF0] text-[#777E8B]'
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
              <div className="w-16 h-16 rounded-2xl bg-[#EAF0FF] text-[#4778F5] flex items-center justify-center mx-auto">
                <Trophy size={30} />
              </div>
              <h3 className="text-base font-bold text-[#17191F]">{modalPayload.title}</h3>
              <p className="text-xs text-[#777E8B]">{modalPayload.description}</p>
              <button
                onClick={() => {
                  claimBadgeReward(modalPayload.id);
                  closeModal();
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-xs font-bold"
              >
                {modalPayload.isClaimed
                  ? 'Mukofot olingan ✓ (Yopish)'
                  : modalPayload.isUnlocked
                  ? `Mukofotni olish (+${modalPayload.xpReward} XP)`
                  : 'Yopish (Qulflangan)'}
              </button>
            </div>
          )}

          {/* 14. DAILY CHECK-IN PROOF MODAL */}
          {activeModal === 'checkin-proof' && (
            <div className="py-3.5 space-y-3.5">
              <p className="text-xs text-[#777E8B]">
                {t(
                  "Bugungi bajargan ishingiz bo'yicha qisqa hisobot (Check-in Proof) qoldiring — streak oshadi va hamrohingizga yuboriladi:",
                  'Оставьте короткий отчет за сегодня — ваш стрик вырастет, а партнер получит уведомление:',
                  'Share a quick daily check-in proof to boost your streak and notify your accountability partner:'
                )}
              </p>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-[#777E8B]">
                  {t('Isbot turi', 'Тип подтверждения', 'Proof Type')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    '📸 Screenshot / Rasm',
                    '📝 Konspekt / Yozuv',
                    '⏱️ Fokus sessiya',
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setProofTag(tag)}
                      className={`p-2 rounded-xl text-[11px] font-bold border text-center transition-all ${
                        proofTag === tag
                          ? 'bg-[#111315] text-white border-[#111315]'
                          : 'bg-[#F7F8FA] text-[#17191F] border-[#E9EBF0]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#777E8B] mb-1">
                  {t('Bugungi natija tavsifi', 'Описание результата', 'What did you accomplish today?')}
                </label>
                <textarea
                  rows={3}
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  placeholder={t(
                    'Masalan: Bugun 40 ta yangi so‘z yodladim va 45 daqiqa mashq qildim!',
                    'Например: Выучил 40 слов и занимался 45 минут!',
                    'e.g. Learned 40 new words and practiced for 45 minutes!'
                  )}
                  className="w-full rounded-2xl border border-[#E9EBF0] p-3 text-xs text-[#17191F] resize-none"
                />
                <div className="flex items-center justify-between pt-1.5 px-1 text-[11px] font-semibold">
                  <span
                    className={
                      proofNote.trim().length >= 12 ? 'text-[#10B981]' : 'text-[#777E8B]'
                    }
                  >
                    {proofNote.trim().length >= 12
                      ? t('✓ Yuborishga tayyor', '✓ Готово к отправке', '✓ Ready to share')
                      : t(
                          `Mazmunli hisobot uchun kamida 12 ta belgi yozing`,
                          'Минимум 12 символов для отчета',
                          'Write at least 12 characters for a clear check-in'
                        )}
                  </span>
                  <span
                    className={
                      proofNote.trim().length >= 12 ? 'text-[#10B981]' : 'text-[#777E8B]'
                    }
                  >
                    {proofNote.trim().length}/12
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={proofNote.trim().length < 12}
                onClick={() => {
                  submitCheckInProof(proofNote, proofTag);
                  setProofNote('');
                }}
                className="w-full h-12 rounded-2xl gm-btn-primary disabled:opacity-45 text-xs font-bold transition-opacity"
              >
                {t(
                  '🔥 Check-in tasdiqlash va hamrohga yuborish (+50 XP)',
                  '🔥 Подтвердить Check-in (+50 XP)',
                  '🔥 Submit Check-in Proof (+50 XP)'
                )}
              </button>
            </div>
          )}

          {/* 15. LIVE FIREBASE LEADERBOARD MODAL */}
          {activeModal === 'leaderboard' && (
            <div className="py-3.5 space-y-3">
              <div className="p-3 rounded-2xl bg-[#F7F8FA] border border-[#E9EBF0] flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#17191F]">
                    {t('Grow Mate Onlayn Reyting', 'Онлайн-рейтинг Grow Mate', 'Grow Mate Live Leaderboard')}
                  </p>
                  <p className="text-[11px] text-[#777E8B]">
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
                        : 'bg-[#F7F8FA] border-[#E9EBF0]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-extrabold text-xs text-[#17191F]">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                      </span>
                      <img
                        src={lu.avatar}
                        alt={lu.name}
                        className="w-9 h-9 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#17191F] truncate">{lu.name}</p>
                        <p className="text-[10px] text-[#777E8B] truncate">
                          📍 {lu.location} • 🔥 {lu.streak}d streak
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E9EBF0] text-[11px] font-extrabold text-[#111315] shrink-0">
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
