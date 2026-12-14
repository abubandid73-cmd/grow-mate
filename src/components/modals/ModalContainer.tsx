import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  MapPin,
  Clock,
  Users,
  Bookmark,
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
  Info,
  Monitor,
  Sun,
  Moon,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InviteFriendSheet, InviteSheet } from './InviteSheets';
import { TasksSheet } from './TasksSheet';
import { ProSheet } from './ProSheet';
import { TierAvatar, TierLabel } from '../common/TierBadge';
import { tierFrom } from '../../services/referral';
import { AboutSheet, SupportSheet } from './HelpSheets';
import { REMINDER_TIMES, goalCategories, reminderTimeOf } from '../../services/initialData';
import { getAnalyticsLog } from '../../services/analytics';
import { apiPageUrl, openExternalPage } from '../../services/firebase';
import { timeAgo } from '../../services/format';
import { time24 } from '../../services/tasks';
import { WallpaperType, TaskPriority } from '../../types';
import { REGION_NAMES, canonicalRegion, regionLabel } from '../../services/regions';

export const ModalContainer: React.FC = () => {
  const {
    activeModal,
    closeModal,
    modalPayload,
    openModal,
    addTask,
    today,
    startTask,
    updateTask,
    deleteTask,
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
    notifications,
    markAllNotificationsRead,
    deleteNotification,
    openNotification,
    notificationSettings,
    updateNotificationSettings,
    cancelSubscription,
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
    customLocations,
    addCustomLocation,
  } = useApp();

  // Task quick-add / edit states
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDuration, setTaskDuration] = useState('30 min');
  const [customTaskDuration, setCustomTaskDuration] = useState('');
  const [taskTime, setTaskTime] = useState('');
  const [taskDate, setTaskDate] = useState(today);
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskShared, setTaskShared] = useState(true);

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
  const [editLocation, setEditLocation] = useState('');
  const [customEditLocation, setCustomEditLocation] = useState('');
  const [editBio, setEditBio] = useState(user.bio);
  const [editAge, setEditAge] = useState(String(user.age || 18));
  const [editAvailability, setEditAvailability] = useState(user.availability || '60 daqiqa / kun');

  // Comment state for goal-post-detail
  const [commentText, setCommentText] = useState('');

  // Match preferences form state
  const [prefMinAge, setPrefMinAge] = useState(matchPreferences.minAge);
  const [prefMaxAge, setPrefMaxAge] = useState(matchPreferences.maxAge);

  // Change password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [showPwdForm, setShowPwdForm] = useState(false);

  // Account deletion is two-step: first tap asks, second tap deletes.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    if (activeModal !== 'settings') setConfirmDelete(false);
  }, [activeModal]);

  // A new task starts empty and for today, whatever was edited before.
  useEffect(() => {
    if (activeModal !== 'quick-add') return;
    setTaskTitle('');
    setTaskDuration('30 min');
    setCustomTaskDuration('');
    setTaskTime('');
    setTaskDate(today);
    setTaskPriority('medium');
    setTaskShared(true);
    // Only on opening: midnight must not clear a half-written task.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModal]);

  // Sync modal payload into local form state when modal opens
  useEffect(() => {
    if (activeModal === 'edit-profile') {
      setEditName(user.name);
      setEditUsername(user.username);
      const mine = canonicalRegion(user.location);
      const known = !mine || REGION_NAMES.includes(mine);
      setEditLocation(known ? mine || 'Toshkent' : 'other');
      setCustomEditLocation(known ? '' : mine);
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
      setTaskTime(time24(modalPayload.time));
      setTaskDate(modalPayload.date || today);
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
      if (REGION_NAMES.includes(canonicalRegion(modalPayload.location))) {
        setTeamLocation(canonicalRegion(modalPayload.location));
        setCustomTeamLocation('');
      } else if (modalPayload.location) {
        setTeamLocation('other');
        setCustomTeamLocation(modalPayload.location);
      } else {
        setTeamLocation('Toshkent');
      }
      setTeamCapacity(modalPayload.capacity || 8);
    } else if (activeModal === 'match-preferences') {
      setPrefMinAge(matchPreferences.minAge);
      setPrefMaxAge(matchPreferences.maxAge);
    }
  }, [activeModal, modalPayload, user, matchPreferences]);

  if (!activeModal) return null;

  const analyticsEvents = getAnalyticsLog().slice(-6).reverse();

  // Live lookup for goal post / goal / project so updates reflect immediately inside open modal
  const liveGoalPost =
    (activeModal === 'goal-post-detail' || activeModal === 'goal-post-actions') && modalPayload
      ? goalPosts.find((p) => p.id === modalPayload.id) || modalPayload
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
              {activeModal === 'match-preferences' && t('Sherik tanlash mezonlari', 'Критерии подбора', 'Match Preferences')}
              {activeModal === 'create-team' && t('Yangi klub yaratish', 'Создать новый клуб', 'Create New Club')}
              {activeModal === 'edit-team' && t('Klubni tahrirlash', 'Редактировать клуб', 'Edit Club')}
              {activeModal === 'invite-member' && t("Jamoaga a'zo taklif qilish", 'Пригласить в клуб', 'Invite Member')}
              {activeModal === 'report-block' && t('Xavfsizlik va Shikoyat', 'Безопасность и жалоба', 'Report & Block')}
              {activeModal === 'quick-add' && t('Yangi vazifa', 'Новая задача', 'New task')}
              {activeModal === 'task-detail' && t('Vazifani tahrirlash', 'Редактировать задачу', 'Edit Task')}
              {activeModal === 'all-tasks' && t('Vazifalar', 'Задачи', 'Tasks')}
              {activeModal === 'notifications' && t('Bildirishnomalar', 'Уведомления', 'Notifications')}
              {activeModal === 'edit-profile' && t('Profilni tahrirlash', 'Редактировать профиль', 'Edit Profile')}
              {activeModal === 'support' && t('Yordam markazi', 'Центр поддержки', 'Help & support')}
              {activeModal === 'pro' && t('PRO va ULTRA', 'PRO и ULTRA', 'PRO and ULTRA')}
              {activeModal === 'about' && t('Ilova haqida', 'О приложении', 'About Grow Mate')}
              {activeModal === 'settings' && t('Sozlamalar va Tizim', 'Настройки и система', 'Settings & System')}
            </h2>

            <button
              onClick={closeModal}
              aria-label={t('Yopish', 'Закрыть', 'Close')}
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
                    aria-label={t('Ulashish', 'Поделиться', 'Share')}
                    className="w-11 h-11 flex items-center justify-center rounded-full border bg-surface-2 border-line text-muted hover:text-ink"
                  >
                    <Share2 size={18} />
                  </button>

                  <button
                    onClick={() => toggleSaveGoalPost(liveGoalPost.id)}
                    aria-label={t('Saqlash', 'Сохранить', 'Save')}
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
                <span>📄 {t("E'lon tafsilotlari va izohlar", 'Подробности и комментарии', 'Post details and comments')}</span>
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
                    ? t('🔖 Saqlanganlardan olib tashlash', '🔖 Убрать из сохранённых', '🔖 Remove from saved')
                    : t("🔖 Saqlanganlarga qo'shish", '🔖 Сохранить', '🔖 Save')}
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
                <span>🔗 {t('Havolani ulashish', 'Поделиться ссылкой', 'Share link')}</span>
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
                    <span>✏️ {t("E'lonni tahrirlash", 'Редактировать объявление', 'Edit post')}</span>
                    <Edit3 size={15} />
                  </button>
                  <button
                    onClick={() => deleteGoalPost(liveGoalPost.id)}
                    className="w-full p-3 rounded-2xl bg-coral-soft text-coral text-[15px] font-bold flex items-center justify-between"
                  >
                    <span>🗑️ {t("E'lonni o'chirish", 'Удалить объявление', 'Delete post')}</span>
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
                  <span>⚠️ {t('Shikoyat yuborish', 'Пожаловаться', 'Report post')}</span>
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
                {tierFrom(modalPayload) !== 'free' ? (
                  <TierAvatar tier={tierFrom(modalPayload)} name={modalPayload.name || '?'} seed={modalPayload.id} size={64} />
                ) : (
                  <div className="w-16 h-16 shrink-0 rounded-full bg-surface-2 overflow-hidden flex items-center justify-center text-[24px] font-extrabold text-ink">
                    {modalPayload.avatar && !String(modalPayload.avatar).includes('unsplash') ? (
                      <img src={modalPayload.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (modalPayload.name || '?').charAt(0).toUpperCase()
                    )}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <TierLabel tier={tierFrom(modalPayload)} className="block leading-none mb-1" />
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

          {/* 4. MATCHING PREFERENCES MODAL (Editable Form) */}
          {activeModal === 'match-preferences' && (
            <div className="py-3.5 space-y-3">
              <p className="text-[15px] text-muted">
                {t("Mezonlarni o'zgartiring va tavsiyalarni yangilang:", 'Измените критерии, чтобы обновить рекомендации:', 'Change what you are looking for to refresh the suggestions:')}
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    {t('Minimal yosh', 'Минимальный возраст', 'Minimum age')}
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
                    {t('Maksimal yosh', 'Максимальный возраст', 'Maximum age')}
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

              <button
                onClick={() => {
                  const [from, to] = [prefMinAge, prefMaxAge].sort((x, y) => x - y);
                  updateMatchPreferences({ minAge: from, maxAge: to, ageFilterOn: true });
                  closeModal();
                }}
                className="w-full h-11 rounded-2xl gm-btn-primary text-[15px] font-bold"
              >
                {t('Mezonlarni saqlash', 'Сохранить критерии', 'Save preferences')}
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
                  {REGION_NAMES.map((r) => (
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
                    type="time"
                    value={taskTime}
                    onChange={(e) => setTaskTime(e.target.value)}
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
                        time: taskTime || undefined,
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
                        time: taskTime || undefined,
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
          {activeModal === 'all-tasks' && <TasksSheet />}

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
                <label className="gm-label" htmlFor="ep-username">{t('Foydalanuvchi nomi', 'Имя пользователя', 'Username')}</label>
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
                  <select
                    id="ep-location"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full gm-input"
                  >
                    {REGION_NAMES.map((r) => (
                      <option key={r} value={r}>
                        {regionLabel(r, language)}
                      </option>
                    ))}
                    <option value="other">{t('Boshqa hudud…', 'Другой регион…', 'Other location…')}</option>
                  </select>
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

              {editLocation === 'other' && (
                <input
                  id="ep-location-other"
                  type="text"
                  value={customEditLocation}
                  onChange={(e) => setCustomEditLocation(e.target.value)}
                  placeholder={t('Hudud nomini yozing', 'Введите регион', 'Type your region')}
                  className="w-full gm-input"
                />
              )}

              <div>
                <label className="gm-label" htmlFor="ep-bio">{t('O‘zim haqimda', 'О себе', 'Bio')}</label>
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
                    location: (editLocation === 'other' ? canonicalRegion(customEditLocation) : editLocation) || user.location,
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

          {activeModal === 'support' && <SupportSheet />}
          {activeModal === 'about' && <AboutSheet />}
          {activeModal === 'pro' && <ProSheet />}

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
                <button type="button" onClick={() => openModal('support')} className="gm-row">
                  <span className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <HelpCircle size={19} />
                  </span>
                  <span className="flex-1 min-w-0 text-left">{t('Yordam markazi', 'Центр поддержки', 'Help & support')}</span>
                  <ChevronRight size={18} className="text-muted" />
                </button>
                <button type="button" onClick={() => openModal('about')} className="gm-row">
                  <span className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Info size={19} />
                  </span>
                  <span className="flex-1 min-w-0 text-left">{t('Ilova haqida', 'О приложении', 'About the app')}</span>
                  <ChevronRight size={18} className="text-muted" />
                </button>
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

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
