import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import { SITE_URL } from '../services/inviteCode';
import { STORAGE_KEY, forgetAccount, loadAccount, loadPhone, moveOldData, saveAccount } from '../services/accountStorage';
import { AccountData } from '../services/accountMerge';
import { useAccountSync } from './useAccountSync';
import { inviteOwner, listenForInviteLinks, pendingInvite } from '../services/invite';
import { disablePush, enablePush, notifyGroup, notifyPartner, setReminderPrefs } from '../services/push';
import {
  ScreenType,
  WallpaperType,
  UserProfile,
  MatchPreferences,
  NotificationSettings,
  SharingPermissions,
  SubscriptionState,
  Task,
  Project,
  Goal,
  CalendarEvent,
  CommunityGroup,
  Friend,
  AchievementBadge,
  DailyAnalytics,
  NotificationItem,
  ChatMessage,
  Person,
  GoalPost,
  GoalJoinRequest,
  GoalPostMember,
  GoalFormat,
  Team,
  ThreadMessage,
  ChatListItem,
  AIGeneratedPlan,
  AIPlanRoutineItem,
  ThemePreference,
  CheckIn,
  CheckInItem,
  ProofType,
  Mood,
  GrowthProfile,
  Challenge,
} from '../types';
import {
  initialUser,
  initialMatchPreferences,
  initialNotificationSettings,
  reminderTimeOf,
  initialSharingPermissions,
  initialSubscription,
  initialTasks,
  initialProjects,
  initialGoals,
  initialCalendarEvents,
  initialCommunities,
  initialFriends,
  initialBadges,
  initialWeeklyAnalytics,
  initialChatMessages,
  initialNotifications,
  initialPeople,
  initialGoalPosts,
  initialTeams,
  initialThreadMessages,
  defaultAIPlan,
} from '../services/initialData';
import {
  signInWithRealGoogle,
  startTelegramAuth,
  openTelegramDeepLink,
  checkTelegramAuthStatus,
  verifyTelegramOtp,
  realFirebaseSignOut,
  subscribeToAuthChanges,
  getAuthHeaders,
  deleteAccountOnServer,
  syncUserProfileToFirestore,
  fetchFirestoreCommunityUsers,
  syncGoalPostToFirestore,
  deleteGoalPostFromFirestore,
  fetchFirestoreGoalPosts,
  syncTeamToFirestore,
  deleteTeamFromFirestore,
  fetchFirestoreTeams,
  syncThreadMessagesToFirestore,
  fetchFirestoreThreads,
  savedSessionUid,
} from '../services/firebase';
import {
  getDirectThreadId,
  getGoalGroupThreadId,
  getConnectionRequestId,
  subscribeToGoalPosts,
  upsertGoalPostLive,
  saveGoalPost,
  removeGoalPostLive,
  subscribeToTeams,
  upsertTeamLive,
  subscribeToUsers,
  subscribeToUserProfiles,
  fetchUserProfile,
  subscribeToRoomMetas,
  subscribeToPartnerGroups,
  createPartnerGroupLive,
  leavePartnerGroupLive,
  newPartnerGroupId,
  LiveFirestoreUser,
  PartnerGroup,
  RoomMeta,
  upsertUserProfileLive,
  subscribeToConnectionRequests,
  submitReportLive,
  upsertConnectionRequestLive,
  subscribeToChatRoom,
  sendChatMessageLive,
  deleteChatMessageLive,
  subscribeToCheckIns,
  saveCheckInLive,
  verifyCheckInLive,
  updateGrowthProfileLive,
  uploadProofFile,
  subscribeToChallenges,
} from '../services/firestoreSync';
import {
  addDays,
  computeTrust,
  isRequestExpired,
  matchScore,
  onTimeDates,
  PROOF_POINTS,
  streak,
  toDateKey,
  TrustSummary,
} from '../services/growth';
import { track, trackRetention, AnalyticsEvent } from '../services/analytics';

interface AppContextType {
  currentScreen: ScreenType;
  setCurrentScreen: (screen: ScreenType) => void;
  previousScreen: ScreenType;
  navigateBack: () => void;

  // Auth & Firebase User Document (`users/{uid}`)
  isAuthenticated: boolean;
  loginWithGoogle: () => Promise<void>;
  startTelegramLogin: () => Promise<{
    sessionId: string;
    botUsername: string;
    deepLink: string;
    tgAppLink: string;
  }>;
  pollTelegramLogin: (
    sessionId: string
  ) => Promise<{ status: string; telegramName?: string; completed?: boolean }>;
  confirmTelegramOtp: (sessionId: string, code: string) => Promise<void>;
  logout: () => void;
  /** Deletes the account on the server; rejects (after a toast) if that failed. */
  deleteAccount: () => Promise<void>;

  user: UserProfile;
  updateUser: (updates: Partial<UserProfile>) => void;

  // Social Matching, Partners, Goal Posts & Teams
  people: Person[];
  /** Connected partners (at most MAX_PARTNERS). */
  partners: Person[];
  activePartner: Person;
  setActivePartnerId: (id: string) => void;
  connectionStates: Record<string, 'none' | 'pending' | 'connected'>;
  /** `known` is for someone who is not in `people` yet (an invite link). */
  sendConnectionRequest: (personId: string, known?: Person) => void;
  /** Opens the invitation behind a code, now or after sign-in and the goal quiz. */
  openInvite: (code: string) => void;
  acceptConnectionRequest: (personId: string) => void;
  rejectConnectionRequest: (personId: string) => void;
  cancelConnectionRequest: (personId: string) => void;
  endPartnership: (personId: string) => void;
  refreshRecommendations: () => void;
  schedulePartnerCheckIn: (time: string, note: string) => void;
  incomingRequests: string[];
  blockedUserIds: string[];
  blockUser: (personId: string) => void;
  unblockUser: (personId: string) => void;
  reportUser: (
    personId: string,
    reason?: string,
    target?: { type: 'user' | 'goal_post' | 'message'; id: string }
  ) => void;

  matchPreferences: MatchPreferences;
  updateMatchPreferences: (updates: Partial<MatchPreferences>) => void;

  sharingPermissions: SharingPermissions;
  updateSharingPermissions: (updates: Partial<SharingPermissions>) => void;

  goalPosts: GoalPost[];
  editingGoalPost: GoalPost | null;
  setEditingGoalPost: (post: GoalPost | null) => void;
  /** Both resolve to false when the server did not take the post; the form then stays open.
   *  Pass the same `id` when trying again, so a slow first try cannot make a second post. */
  addGoalPost: (post: Omit<GoalPost, 'id' | 'authorId' | 'createdAt' | 'memberIds'>, id?: string) => Promise<boolean>;
  updateGoalPost: (id: string, updates: Partial<GoalPost>) => Promise<boolean>;
  deleteGoalPost: (id: string) => void;
  toggleJoinGoalPost: (postId: string) => void;
  requestJoinGoalPost: (postId: string) => void;
  cancelGoalJoinRequest: (postId: string) => void;
  acceptGoalJoinRequest: (postId: string, requesterId: string) => void;
  rejectGoalJoinRequest: (postId: string, requesterId: string) => void;
  leaveGoalPost: (postId: string) => void;
  openGoalGroupChat: (postId: string) => void;
  toggleLikeGoalPost: (postId: string) => void;
  addGoalPostComment: (postId: string, text: string, parentId?: string) => void;
  shareGoalPost: (postId: string) => void;
  savedPostIds: string[];
  toggleSaveGoalPost: (postId: string) => void;

  teams: Team[];
  joinedTeamIds: string[];
  toggleJoinTeam: (teamId: string) => void;
  createTeam: (data: {
    name: string;
    goal: string;
    categoryId: string;
    format: 'online' | 'offline' | 'hybrid';
    location: string;
    capacity: number;
  }) => void;
  updateTeam: (teamId: string, updates: Partial<Team>) => void;
  deleteTeam: (teamId: string) => void;
  inviteTeamMember: (teamId: string, personId: string) => void;
  acceptTeamInvitation: (teamId: string) => void;
  rejectTeamInvitation: (teamId: string) => void;
  removeTeamMember: (teamId: string, memberId: string) => void;
  changeTeamMemberRole: (teamId: string, memberId: string, role: 'owner' | 'admin' | 'member') => void;
  addTeamTask: (teamId: string, title: string, assignedToId: string) => void;
  toggleTeamTask: (teamId: string, taskId: string) => void;
  completeTeamChallengeStep: (teamId: string) => void;
  selectedTeamId: string;
  setSelectedTeamId: (id: string) => void;

  threadMessages: Record<string, ThreadMessage[]>;
  activeThreadId: string;
  setActiveThreadId: (id: string) => void;
  sendThreadMessage: (
    threadId: string,
    text: string,
    attachmentName?: string,
    extra?: Pick<ThreadMessage, 'kind' | 'checkInDate'>
  ) => void;
  deleteThreadMessage: (threadId: string, messageId: string) => void;
  markThreadRead: (threadId: string) => void;
  mutedThreadIds: string[];
  toggleMuteThread: (threadId: string) => void;
  chatList: ChatListItem[];
  unreadChatCount: number;
  markRoomRead: (roomId: string) => void;
  partnerGroups: PartnerGroup[];
  /** Makes a group of the user and 2+ partners and opens it; resolves to its room id. */
  createPartnerGroup: (name: string, memberIds: string[]) => Promise<string>;
  leavePartnerGroup: (roomId: string) => Promise<void>;

  interests: string[];
  toggleInterest: (interestId: string) => void;

  today: string;
  myCheckIns: CheckIn[];
  partnerCheckIns: CheckIn[];
  partnerCheckInsOf: (uid: string) => CheckIn[];
  partnerTrustOf: (uid: string) => TrustSummary | null;
  sharedStreakWith: (uid: string) => number;
  todayCheckIn: CheckIn | undefined;
  checkedInToday: boolean;
  isPartnerConnected: boolean;
  trust: TrustSummary;
  partnerTrust: TrustSummary | null;
  personalStreak: number;
  sharedStreak: number;
  submitCheckIn: (input: {
    items: CheckInItem[];
    plannedCount: number;
    proofType: ProofType;
    proofFile?: Blob;
    proofExt?: string;
    mood: Mood;
  }) => Promise<void>;
  /** Confirms a partner's check-in; `ownerUid` defaults to the active partner. */
  verifyPartnerCheckIn: (date: string, ownerUid?: string) => Promise<void>;
  saveGrowthProfile: (growth: GrowthProfile, goalTitle: string, location?: string) => void;
  challenges: Challenge[];

  activeAIPlan: AIGeneratedPlan;
  setActiveAIPlan: React.Dispatch<React.SetStateAction<AIGeneratedPlan>>;
  updateAIPlanSchedule: (slot: 'Morning' | 'Evening' | 'Flexible') => void;
  toggleAIPlanPause: () => void;
  updateAIRoutineItem: (routineId: string, updates: Partial<AIPlanRoutineItem>) => void;
  deleteAIRoutineItem: (routineId: string) => void;
  toggleAIRoutineComplete: (routineId: string) => void;
  saveAIPlanToGoals: (plan: AIGeneratedPlan) => void;
  confirmAIPlanToTasks: (plan: AIGeneratedPlan) => void;
  addTasksForToday: (items: { title: string; minutes: number }[]) => void;

  isOffline: boolean;
  isCloudConnected: boolean;
  setIsOffline: (val: boolean) => void;

  needsGoalSetup: boolean;
  accountLoading: boolean;
  completeGoalSetup: (data: {
    categories: string[];
    goalTitle: string;
    durationDays: number;
    dailyMinutes: string;
    timeWindowLabel: string;
    format: GoalFormat;
    region: string;
    publishToFeed: boolean;
    fullName?: string;
    bio?: string;
    avatar?: string;
  }) => void;
  skipGoalSetup: () => void;

  tasks: Task[];
  toggleTask: (id: string) => void;
  startTask: (id: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  moveTaskToToday: (id: string) => void;

  projects: Project[];
  addProject: (project: { title: string; description: string; icon: string; color: string; isShared?: boolean }) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  goals: Goal[];
  addGoal: (goal: { title: string; icon: string; totalSessions: number; category: string; period: 'daily' | 'weekly' | 'monthly'; isShared?: boolean }) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  togglePauseGoal: (id: string) => void;
  updateGoalProgress: (id: string, delta: number) => void;
  addGoalMilestone: (goalId: string, title: string) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  deleteGoalMilestone: (goalId: string, milestoneId: string) => void;

  calendarEvents: CalendarEvent[];
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  deleteCalendarEvent: (id: string) => void;
  toggleCalendarEvent: (id: string) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;

  communities: CommunityGroup[];
  toggleJoinCommunity: (id: string) => void;
  addCommunity: (community: { name: string; description: string; icon: string }) => void;
  friends: Friend[];

  badges: AchievementBadge[];
  selectedBadge: AchievementBadge | null;
  setSelectedBadge: (badge: AchievementBadge | null) => void;
  claimBadgeReward: (badgeId: string) => void;

  weeklyAnalytics: DailyAnalytics[];

  chatMessages: ChatMessage[];
  clearChat: () => void;

  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  openNotification: (item: NotificationItem) => void;
  notificationSettings: NotificationSettings;
  updateNotificationSettings: (updates: Partial<NotificationSettings>) => void;

  subscription: SubscriptionState;
  selectSubscriptionPlan: (planId: 'free' | 'monthly' | 'annual') => void;
  cancelSubscription: () => void;

  activeModal: string | null;
  modalPayload: any;
  openModal: (modalName: string, payload?: any) => void;
  closeModal: () => void;

  todayProgress: {
    completed: number;
    total: number;
    percentage: number;
  };

  triggerConfetti: () => void;
  toastMessage: string | null;
  showToast: (msg: string, undoAction?: () => void) => void;
  canUndo: boolean;
  triggerUndo: () => void;

  // 3-Language Switcher (UZ | RU | EN)
  language: 'uz' | 'ru' | 'en';
  setLanguage: (lang: 'uz' | 'ru' | 'en') => void;
  t: (uz: string, ru: string, en: string) => string;

  // Saved Custom Categories, Subcategories & Locations
  customCategories: string[];
  addCustomCategory: (cat: string) => void;
  customSubcategories: string[];
  addCustomSubcategory: (sub: string) => void;
  customLocations: string[];
  addCustomLocation: (loc: string) => void;

  // Retention: Streak Freeze, Check-in Proof, Focus Session & Live Leaderboard
  streakFreezes: number;
  activateStreakFreeze: () => void;
  aiBonusCredits: number;
  buyXpShopItem: (
    itemId: 'streak_freeze' | 'post_boost' | 'ai_credits' | 'profile_title' | 'pro_3days'
  ) => void;
  completeFocusSession: (taskId: string, minutes: number, proofNote?: string) => void;
  leaderboardUsers: Array<{
    id: string;
    name: string;
    avatar: string;
    location: string;
    xp: number;
    streak: number;
    level: number;
  }>;

  wallpaper: WallpaperType;
  setWallpaper: (wp: WallpaperType) => void;
  themeMode: 'light' | 'dark';
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  toggleThemeMode: () => void;
  isDynamicIslandExpanded: boolean;
  setIsDynamicIslandExpanded: (val: boolean) => void;
  toggleDynamicIsland: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

/** How many partners someone may have at once. */
export const MAX_PARTNERS = 3;
const EMPTY_CHECKINS: CheckIn[] = [];
const AVATAR_PALETTE = ['#F59E0B', '#EC4899', '#3B82F6', '#10B981', '#8B5CF6', '#111315'];

function personFromLiveUser(u: LiveFirestoreUser, idx: number): Person {
  return {
    id: u.id,
    name: u.name,
    age: u.age,
    location: u.location,
    language: u.language,
    availability: u.availability,
    commitmentLevel: u.commitmentLevel,
    bio: u.bio,
    goals: u.goals,
    streak: u.streak,
    avatar: u.avatar,
    avatarColor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
    verified: u.verified,
    growth: u.growth,
    trust: u.trust,
    online: u.online,
  };
}

/** Said by the new screen after the account changes, because the old one is gone by then. */
let toastAfterSwitch = '';

/** What of the profile is the person's own data; the rest comes from sign-in or is computed. */
function profileSection(user: UserProfile): Partial<UserProfile> {
  const { id, uid, avatar, email, phoneNumber, createdAt, authProvider, verified, streak, ...own } = user;
  return own;
}

/** Each account has its own state: signing in as someone else starts the app's state over. */
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState(() => {
    moveOldData();
    return { uid: savedSessionUid(), turn: 0 };
  });
  return (
    <AccountProvider
      key={`${account.uid}#${account.turn}`}
      accountUid={account.uid}
      switchAccount={(uid) => setAccount((prev) => ({ uid, turn: prev.turn + 1 }))}
    >
      {children}
    </AccountProvider>
  );
};

const AccountProvider: React.FC<{ accountUid: string; switchAccount: (uid: string) => void; children: ReactNode }> = ({
  accountUid,
  switchAccount,
  children,
}) => {
  const loadJson = <T,>(key: string, fallback: T): T => loadAccount(accountUid, key, fallback);
  // Start from the session saved on the phone, so a signed-in user never sees the sign-in
  // page flash while auth is restored (subscribeToAuthChanges confirms it right after).
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(accountUid));
  const [currentScreen, setCurrentScreenState] = useState<ScreenType>(() => (accountUid ? 'home' : 'onboarding'));
  const [previousScreen, setPreviousScreen] = useState<ScreenType>('home');

  useEffect(() => {
    trackRetention();
  }, []);

  const setCurrentScreen = (screen: ScreenType) => {
    setPreviousScreen(currentScreen);
    setCurrentScreenState(screen);
    if (typeof window !== 'undefined' && screen !== 'home' && screen !== 'onboarding') {
      try {
        window.history.pushState({ gmScreen: screen }, '');
      } catch {
        // ignore history error
      }
    }
    if (screen === 'discover') {
      track(AnalyticsEvent.FirstMatchViewed);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    setCurrentScreenState(previousScreen !== currentScreen ? previousScreen : 'home');
    setPreviousScreen('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Legacy local email/password accounts were stored in plain text; wipe them from this device.
  useEffect(() => {
    try {
      localStorage.removeItem(`${STORAGE_KEY}_accounts`);
    } catch {}
  }, []);
  const [pendingPhoneVerifications, setPendingPhoneVerifications] = useState<
    Record<string, { phoneNumber: string; createdAt: number }>
  >({});

  const [user, setUser] = useState<UserProfile>(() =>
    loadJson('user', accountUid ? { ...initialUser, id: accountUid } : initialUser)
  );
  const [rawPeople, setRawPeople] = useState<Person[]>(() => loadJson('people', initialPeople));
  const [activePartnerId, setActivePartnerId] = useState<string>(() =>
    loadJson('activePartnerId', '')
  );
  const [connectionStates, setConnectionStates] = useState<
    Record<string, 'none' | 'pending' | 'connected'>
  >(() => loadJson('connectionStates', {}));
  const [incomingRequests, setIncomingRequests] = useState<string[]>(() =>
    loadJson('incomingRequests', [])
  );
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>(() =>
    loadJson('blockedUserIds', [])
  );

  const [matchPreferences, setMatchPreferences] = useState<MatchPreferences>(() =>
    loadJson('matchPreferences', initialMatchPreferences)
  );
  const [sharingPermissions, setSharingPermissions] = useState<SharingPermissions>(() =>
    loadJson('sharingPermissions', initialSharingPermissions)
  );
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() =>
    loadJson('notificationSettings', initialNotificationSettings)
  );
  const [subscription, setSubscription] = useState<SubscriptionState>(() =>
    loadJson('subscription', initialSubscription)
  );

  const [goalPosts, setGoalPosts] = useState<GoalPost[]>(() =>
    loadJson('goalPosts', initialGoalPosts)
  );
  const [editingGoalPost, setEditingGoalPost] = useState<GoalPost | null>(null);
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() =>
    loadJson('savedPosts', [])
  );

  const [teams, setTeams] = useState<Team[]>(() => loadJson('teams', initialTeams));
  const [joinedTeamIds, setJoinedTeamIds] = useState<string[]>(() =>
    loadJson('joinedTeams', [])
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');

  const [threadMessages, setThreadMessages] = useState<Record<string, ThreadMessage[]>>(() =>
    loadJson('threads', initialThreadMessages)
  );
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [mutedThreadIds, setMutedThreadIds] = useState<string[]>(() =>
    loadJson('mutedThreads', [])
  );

  const [interests, setInterests] = useState<string[]>(() =>
    loadJson('interests', [])
  );

  const [activeAIPlan, setActiveAIPlan] = useState<AIGeneratedPlan>(() =>
    loadJson('activeAIPlan', defaultAIPlan)
  );
  const [isOffline, setIsOffline] = useState<boolean>(false);

  const [tasks, setTasks] = useState<Task[]>(() => loadJson('tasks', initialTasks));
  const [projects, setProjects] = useState<Project[]>(() => loadJson('projects', initialProjects));
  const [goals, setGoals] = useState<Goal[]>(() => loadJson('goals', initialGoals));
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() =>
    loadJson('events', initialCalendarEvents)
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateKey(new Date()));
  const [communities, setCommunities] = useState<CommunityGroup[]>(() =>
    loadJson('communities', initialCommunities)
  );
  const [friends] = useState<Friend[]>(initialFriends);
  const [badges, setBadges] = useState<AchievementBadge[]>(() =>
    loadJson('badges', initialBadges)
  );
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);
  const [weeklyAnalytics, setWeeklyAnalytics] = useState<DailyAnalytics[]>(() =>
    loadJson('weeklyAnalytics', initialWeeklyAnalytics)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadJson('chat', initialChatMessages)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadJson('notifications', initialNotifications)
  );

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalPayload, setModalPayload] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const undoCallbackRef = useRef<(() => void) | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [language, setLanguageState] = useState<'uz' | 'ru' | 'en'>(() =>
    loadPhone('language', 'uz')
  );
  const setLanguage = (lang: 'uz' | 'ru' | 'en') => {
    setLanguageState(lang);
    localStorage.setItem(`${STORAGE_KEY}_language`, JSON.stringify(lang));
  };
  const t = (uz: string, ru: string, en: string): string => {
    if (language === 'ru') return ru;
    if (language === 'en') return en;
    return uz;
  };

  const [customCategories, setCustomCategories] = useState<string[]>(() =>
    loadJson('customCategories', [])
  );
  const [customSubcategories, setCustomSubcategories] = useState<string[]>(() =>
    loadJson('customSubcategories', [])
  );
  const [customLocations, setCustomLocations] = useState<string[]>(() =>
    loadJson('customLocations', [])
  );
  const [streakFreezes, setStreakFreezes] = useState<number>(() =>
    loadJson('streakFreezes', 1)
  );
  const [aiBonusCredits, setAiBonusCredits] = useState<number>(() =>
    loadJson('aiBonusCredits', 0)
  );
  const [remoteUsers, setRemoteUsers] = useState<any[]>([]);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  // Same as the auth callback below decides, so a user who has not done the goal quiz yet
  // does not see Home for a moment first.
  const [needsGoalSetup, setNeedsGoalSetup] = useState<boolean>(() => {
    const uid = accountUid;
    if (!uid) return false;
    try {
      return localStorage.getItem(`${STORAGE_KEY}_growth_setup_${uid}`) !== 'done';
    } catch {
      return false;
    }
  });

  const addCustomCategory = (cat: string) => {
    const clean = cat.trim();
    if (!clean) return;
    setCustomCategories((prev) => {
      if (prev.includes(clean)) return prev;
      const next = [...prev, clean];
      return next;
    });
  };

  const addCustomSubcategory = (sub: string) => {
    const clean = sub.trim();
    if (!clean) return;
    setCustomSubcategories((prev) => {
      if (prev.includes(clean)) return prev;
      const next = [...prev, clean];
      return next;
    });
  };

  const addCustomLocation = (loc: string) => {
    const clean = loc.trim();
    if (!clean) return;
    setCustomLocations((prev) => {
      if (prev.includes(clean)) return prev;
      const next = [...prev, clean];
      return next;
    });
  };

  const [wallpaper, setWallpaper] = useState<WallpaperType>(() =>
    loadPhone('wallpaper', 'ios18')
  );
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() =>
    loadPhone('themePreference', 'system')
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const themeMode: 'light' | 'dark' =
    themePreference === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themePreference;
  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', themeMode === 'dark');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', themeMode === 'dark' ? '#08090a' : '#f3f5f4');
  }, [themeMode]);
  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
    try {
      localStorage.setItem(`${STORAGE_KEY}_themePreference`, JSON.stringify(pref));
    } catch {
      // ignore storage errors
    }
  };
  const toggleThemeMode = () => setThemePreference(themeMode === 'dark' ? 'light' : 'dark');
  const [isDynamicIslandExpanded, setIsDynamicIslandExpanded] = useState<boolean>(false);

  const people = useMemo(() => {
    if (user.growth) {
      const me = { growth: user.growth, location: user.location };
      return rawPeople
        .map((person) => ({ ...person, matchScore: matchScore(me, person) }))
        .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }
    return rawPeople.map((person) => {
      const sharedInterests = (person.interests || []).filter((i) => interests.includes(i));
      const interestScore = Math.min(
        100,
        78 + sharedInterests.length * 6 + (person.location === user.location ? 4 : 0)
      );
      const ageDiff = Math.abs((person.age || 20) - (user.age || 20));
      const ageScore = Math.max(75, 100 - ageDiff * 4);
      const scheduleScore =
        person.availability &&
        user.availability &&
        person.availability.slice(0, 5) === user.availability.slice(0, 5)
          ? 97
          : 89;
      const computedScore = Math.min(
        99,
        Math.round(interestScore * 0.45 + ageScore * 0.25 + scheduleScore * 0.3)
      );

      return {
        ...person,
        matchScore: computedScore,
        matchBreakdown: [
          {
            criterion: 'Goals & Interests',
            detail:
              sharedInterests.length > 0
                ? `Umumiy qiziqishlar: ${sharedInterests.join(', ')}`
                : `Yo'nalish: ${(person.goals || []).join(', ')}`,
            score: interestScore,
          },
          {
            criterion: 'Availability & Timezone',
            detail: `${person.availability || 'Har kuni'} • ${person.timezone || 'GMT+5'}`,
            score: scheduleScore,
          },
          {
            criterion: 'Age & Commitment',
            detail: `${person.age} yosh • ${person.commitmentLevel || 'Consistent'}`,
            score: ageScore,
          },
          {
            criterion: 'Location & Language',
            detail: `${person.location} • ${person.language || "O'zbek / English"}`,
            score: 95,
          },
        ],
      };
    });
  }, [rawPeople, interests, user.location, user.age, user.availability, user.growth]);

  // --- THIS ACCOUNT'S DATA ON THE SERVER ---
  // What should come back after a reinstall or on another phone. Notifications, the AI coach chat
  // and the reminder time stay on this phone; posts, chats and partners have their own collections.
  const accountData = useMemo<AccountData>(
    () => ({
      profile: profileSection(user),
      tasks,
      goals,
      projects,
      events: calendarEvents,
      badges,
      aiPlan: activeAIPlan,
      interests,
      matchPreferences,
      sharingPermissions,
      blocked: blockedUserIds,
      savedPosts: savedPostIds,
      mutedThreads: mutedThreadIds,
      customCategories,
      customSubcategories,
      customLocations,
      subscription,
      extras: { streakFreezes, aiBonusCredits },
    }),
    [
      user, tasks, goals, projects, calendarEvents, badges, activeAIPlan, interests, matchPreferences, sharingPermissions,
      blockedUserIds, savedPostIds, mutedThreadIds, customCategories, customSubcategories, customLocations, subscription,
      streakFreezes, aiBonusCredits,
    ]
  );
  const applyAccountData = (d: AccountData) => {
    const put = <T,>(name: string, set: (value: T) => void) => {
      if (d[name] !== undefined) set(d[name] as T);
    };
    put<Partial<UserProfile>>('profile', (p) => setUser((prev) => ({ ...prev, ...p })));
    put('tasks', setTasks);
    put('goals', setGoals);
    put('projects', setProjects);
    put('events', setCalendarEvents);
    put('badges', setBadges);
    put('aiPlan', setActiveAIPlan);
    put('interests', setInterests);
    put('matchPreferences', setMatchPreferences);
    put('sharingPermissions', setSharingPermissions);
    put('blocked', setBlockedUserIds);
    put('savedPosts', setSavedPostIds);
    put('mutedThreads', setMutedThreadIds);
    put('customCategories', setCustomCategories);
    put('customSubcategories', setCustomSubcategories);
    put('customLocations', setCustomLocations);
    put('subscription', setSubscription);
    put<{ streakFreezes: number; aiBonusCredits: number }>('extras', (x) => {
      setStreakFreezes(x.streakFreezes ?? 1);
      setAiBonusCredits(x.aiBonusCredits ?? 0);
    });
  };
  const [savedBase] = useState<AccountData | null>(() => loadJson('syncBase', null));
  const accountSync = useAccountSync({
    uid: accountUid,
    active: isAuthenticated && Boolean(accountUid) && user.uid === accountUid,
    data: accountData,
    savedBase,
    apply: applyAccountData,
  });
  // A phone that has never seen this account must not publish its empty profile over the real one.
  const [knownHere] = useState(() => Boolean(savedBase || user.growth));
  const accountReady = knownHere || accountSync.synced;
  const [waitedEnough, setWaitedEnough] = useState(false);
  useEffect(() => {
    if (!isAuthenticated || accountReady) return;
    const id = window.setTimeout(() => setWaitedEnough(true), 8000);
    return () => window.clearTimeout(id);
  }, [isAuthenticated, accountReady]);
  /** Asking for the goal again would be wrong while the saved one may still arrive. */
  const accountLoading = needsGoalSetup && !accountReady && !waitedEnough;
  const accountClosed = useRef(false);

  // The same on this phone, so the app opens at once and works without internet.
  useEffect(() => {
    if (accountClosed.current) return;
    const stateSnapshot = {
      user,
      people: rawPeople,
      activePartnerId,
      connectionStates,
      incomingRequests,
      blockedUserIds,
      matchPreferences,
      sharingPermissions,
      notificationSettings,
      subscription,
      goalPosts,
      savedPosts: savedPostIds,
      teams,
      joinedTeams: joinedTeamIds,
      threads: threadMessages,
      mutedThreads: mutedThreadIds,
      interests,
      activeAIPlan,
      tasks,
      projects,
      goals,
      events: calendarEvents,
      communities,
      badges,
      weeklyAnalytics,
      chat: chatMessages,
      notifications,
      customCategories,
      customSubcategories,
      customLocations,
      streakFreezes,
      aiBonusCredits,
    };
    Object.entries(stateSnapshot).forEach(([k, v]) => saveAccount(accountUid, k, v));
    // Last: if the app is closed halfway, an older base only means merging once more.
    if (accountSync.version > 0) saveAccount(accountUid, 'syncBase', accountSync.base.current);
  }, [
    accountData,
    accountSync.version,
    rawPeople,
    activePartnerId,
    connectionStates,
    incomingRequests,
    notificationSettings,
    goalPosts,
    teams,
    joinedTeamIds,
    threadMessages,
    communities,
    weeklyAnalytics,
    chatMessages,
    notifications,
    isOffline,
  ]);
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_wallpaper`, JSON.stringify(wallpaper));
    } catch {}
  }, [wallpaper]);

  const toggleDynamicIsland = () => {
    setIsDynamicIslandExpanded((prev) => !prev);
  };

  const showToast = (msg: string, undoAction?: () => void) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    } catch {
      // ignore haptic unsupported
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    if (undoAction) {
      undoCallbackRef.current = undoAction;
      setCanUndo(true);
    } else {
      undoCallbackRef.current = null;
      setCanUndo(false);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
      setCanUndo(false);
      undoCallbackRef.current = null;
    }, undoAction ? 5500 : 3200);
  };

  const triggerUndo = () => {
    if (undoCallbackRef.current) {
      const fn = undoCallbackRef.current;
      undoCallbackRef.current = null;
      setCanUndo(false);
      fn();
      showToast(t('Amal bekor qilindi ↩️', 'Действие отменено ↩️', 'Action undone ↩️'));
    }
  };

  const currentScreenRef = useRef<ScreenType>(currentScreen);
  const activeModalRef = useRef<string | null>(activeModal);

  useEffect(() => {
    currentScreenRef.current = currentScreen;
  }, [currentScreen]);

  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  // Intercept Android WebView / Browser hardware Back button (`popstate`)
  // so pressing Back from Analytics (or any non-home screen / open modal) returns to Home instead of exiting the app
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.history.replaceState({ gmBase: 'home' }, '');
    } catch {
      // ignore
    }

    const handlePopState = () => {
      if (activeModalRef.current !== null) {
        setActiveModal(null);
        setModalPayload(null);
        if (
          currentScreenRef.current !== 'home' &&
          currentScreenRef.current !== 'onboarding'
        ) {
          try {
            window.history.pushState({ gmScreen: currentScreenRef.current }, '');
          } catch {
            // ignore
          }
        }
        return;
      }

      if (
        currentScreenRef.current !== 'home' &&
        currentScreenRef.current !== 'onboarding'
      ) {
        setPreviousScreen('home');
        setCurrentScreenState('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openModal = (modalName: string, payload: any = null) => {
    setActiveModal(modalName);
    setModalPayload(payload);
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState({ gmModal: modalName }, '');
      } catch {
        // ignore
      }
    }
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalPayload(null);
  };

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 75,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#4778F5', '#28A879', '#5C8EFF', '#EBAA45'],
      });
    } catch {
      // safe fallback
    }
  };

  // Read inside long-lived subscriptions, so keep the latest settings in a ref.
  const notificationSettingsRef = useRef(notificationSettings);
  notificationSettingsRef.current = notificationSettings;

  /** Whether the user's notification settings allow this kind of notification. */
  const notificationsAllowed = (type: NotificationItem['type']): boolean => {
    const settings = notificationSettingsRef.current;
    if (type === 'match') return settings.partnerActivity !== false;
    if (type === 'community') return settings.teamUpdates !== false;
    return settings.dailyReminder !== false;
  };

  const pushNotification = (
    title: string,
    message: string,
    type: NotificationItem['type'],
    targetScreen: ScreenType = 'home'
  ) => {
    if (!notificationsAllowed(type)) return;
    const newItem: NotificationItem = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      message,
      time: 'Hozir',
      createdAt: new Date().toISOString(),
      read: false,
      type,
      targetScreen,
    };
    setNotifications((prev) => [newItem, ...prev]);
  };

  // --- REAL FIREBASE AUTH & FIRESTORE USER PROVISIONING (`users/{uid}`) ---
  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((fbUser) => {
      if (!fbUser) {
        setIsAuthenticated(false);
        setCurrentScreenState('onboarding');
        return;
      }
      if (fbUser.uid !== accountUid) {
        accountClosed.current = true;
        toastAfterSwitch = t(
          `Xush kelibsiz, ${fbUser.name}! 🚀`,
          `Добро пожаловать, ${fbUser.name}! 🚀`,
          `Welcome to Grow Mate, ${fbUser.name}! 🚀`
        );
        switchAccount(fbUser.uid);
        return;
      }

      const handle = `@${(fbUser.name || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')}`;

      setUser((prev) => ({
        ...prev,
        id: fbUser.uid,
        uid: fbUser.uid,
        // After the first sign-in the name is what the person set in their profile.
        name: prev.uid === fbUser.uid ? prev.name : fbUser.name,
        username: prev.uid === fbUser.uid ? prev.username : handle,
        email: fbUser.email || '',
        phoneNumber: fbUser.phoneNumber || undefined,
        avatar:
          fbUser.photoUrl ||
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
        createdAt: fbUser.createdAt,
        authProvider: fbUser.authProvider,
        verified: true,
      }));
      setIsAuthenticated(true);
      try {
        const done = localStorage.getItem(`${STORAGE_KEY}_growth_setup_${fbUser.uid}`);
        setNeedsGoalSetup(done !== 'done');
      } catch {
        setNeedsGoalSetup(false);
      }
      setCurrentScreenState((curr) => (curr === 'onboarding' ? 'home' : curr));
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!toastAfterSwitch) return;
    showToast(toastAfterSwitch);
    toastAfterSwitch = '';
  }, []);

  const completeRealAuth = (fbUser: {
    uid: string;
    name: string;
    authProvider: string;
  }) => {
    track(AnalyticsEvent.SignUpCompleted, {
      provider: fbUser.authProvider,
      uid: fbUser.uid,
    });
    try {
      const done = localStorage.getItem(`${STORAGE_KEY}_growth_setup_${fbUser.uid}`);
      setNeedsGoalSetup(done !== 'done');
    } catch {
      setNeedsGoalSetup(true);
    }
    triggerConfetti();
    showToast(
      t(
        `Xush kelibsiz, ${fbUser.name}! 🚀`,
        `Добро пожаловать, ${fbUser.name}! 🚀`,
        `Welcome to Grow Mate, ${fbUser.name}! 🚀`
      )
    );
    setCurrentScreen('home');
    closeModal();
  };

  const loginWithGoogle = async () => {
    const fbUser = await signInWithRealGoogle();
    completeRealAuth(fbUser);
  };

  const startTelegramLogin = async () => {
    const res = await startTelegramAuth();
    await openTelegramDeepLink(res.deepLink, res.tgAppLink);
    return res;
  };

  const pollTelegramLogin = async (
    sessionId: string
  ): Promise<{ status: string; telegramName?: string; completed?: boolean }> => {
    const res = await checkTelegramAuthStatus(sessionId);
    if (res.status === 'approved' && res.sessionUser) {
      completeRealAuth(res.sessionUser);
      return { status: 'approved', telegramName: res.telegramName, completed: true };
    }
    return { status: res.status, telegramName: res.telegramName, completed: false };
  };

  const confirmTelegramOtp = async (sessionId: string, code: string) => {
    const fbUser = await verifyTelegramOtp(sessionId, code);
    completeRealAuth(fbUser);
  };

  const markGoalSetupDone = (uid: string) => {
    setNeedsGoalSetup(false);
    try {
      localStorage.setItem(`${STORAGE_KEY}_growth_setup_${uid}`, 'done');
    } catch {}
  };

  // The goal came back from the server: nothing to ask.
  useEffect(() => {
    if (isAuthenticated && accountReady && needsGoalSetup && user.growth) markGoalSetupDone(accountUid);
  }, [isAuthenticated, accountReady, needsGoalSetup, user.growth]);

  const skipGoalSetup = () => {
    const uid = user.uid || user.id;
    markGoalSetupDone(uid);
    setCurrentScreen('home');
  };

  const completeGoalSetup = (data: {
    categories: string[];
    goalTitle: string;
    durationDays: number;
    dailyMinutes: string;
    timeWindowLabel: string;
    format: GoalFormat;
    region: string;
    publishToFeed: boolean;
    fullName?: string;
    bio?: string;
    avatar?: string;
  }) => {
    const uid = user.uid || user.id;
    const focusSummary = data.goalTitle || data.categories.join(', ');

    setInterests(data.categories);
    setUser((prev) => ({
      ...prev,
      name: data.fullName?.trim() ? data.fullName.trim() : prev.name,
      avatar: data.avatar?.trim() ? data.avatar.trim() : prev.avatar,
      location: data.region || prev.location,
      availability: `${data.dailyMinutes} • ${data.timeWindowLabel}`,
      bio: data.bio?.trim()
        ? data.bio.trim()
        : data.goalTitle
        ? `Maqsadim: ${data.goalTitle} (${data.durationDays} kun)`
        : prev.bio,
    }));

    setMatchPreferences((prev) => ({
      ...prev,
      goalsFocus: focusSummary,
      availability: `${data.dailyMinutes} • ${data.timeWindowLabel}`,
    }));

    if (data.goalTitle) {
      const newGoal: Goal = {
        id: `g-onboard-${Date.now()}`,
        title: data.goalTitle,
        icon: '🎯',
        completedSessions: 0,
        totalSessions: data.durationDays,
        progress: 0,
        category: data.categories[0] || 'growth',
        period: 'weekly',
        isShared: data.publishToFeed,
        milestones: [
          {
            id: `ms-onboard-1-${Date.now()}`,
            title: `${data.dailyMinutes} kunlik mashg‘ulotni boshlash`,
            completed: false,
          },
          {
            id: `ms-onboard-2-${Date.now()}`,
            title: 'Birinchi haftalik check-in hisoboti',
            completed: false,
          },
        ],
      };
      setGoals((prev) => [newGoal, ...prev]);

      if (data.publishToFeed) {
        addGoalPost({
          title: data.goalTitle,
          categoryId: data.categories[0] || 'growth',
          location: data.region || 'Toshkent',
          format: data.format,
          gender: 'any',
          durationDays: data.durationDays,
          peopleNeeded: 3,
          description: `${data.dailyMinutes} • ${data.timeWindowLabel}`,
        });
      }
    }

    markGoalSetupDone(uid);
    triggerConfetti();
    showToast(
      t(
        'Maqsadlaringiz saqlandi! Endi sizga mos sheriklar topiladi 🎯',
        'Цели сохранены! Теперь подберем подходящих партнеров 🎯',
        'Goals saved! Ready to grow together 🎯'
      )
    );
    if (!data.publishToFeed || !data.goalTitle) {
      setCurrentScreen('home');
    }
  };

  const logout = () => {
    // While still signed in (rules need the auth): save what is not saved yet, but do not wait long,
    // and drop this phone's push token.
    Promise.race([accountSync.flush(), new Promise<void>((done) => window.setTimeout(done, 2500))])
      .then(disablePush)
      .catch(() => {})
      .finally(() => realFirebaseSignOut().catch(() => {}));
    setIsAuthenticated(false);
    setNeedsGoalSetup(false);
    closeModal();
    setCurrentScreen('onboarding');
    showToast(t('Hisobdan chiqdingiz', 'Вы вышли из аккаунта', 'You are signed out'));
  };

  const deleteAccount = async () => {
    // Nothing may be written again once the server has deleted the account.
    accountSync.pause(true);
    accountClosed.current = true;
    try {
      await disablePush().catch(() => {});
      await deleteAccountOnServer();
    } catch (err) {
      accountSync.pause(false);
      accountClosed.current = false;
      showToast((err as Error)?.message || t("Hisobni o'chirib bo'lmadi.", 'Не удалось удалить аккаунт.', 'Could not delete the account.'));
      throw err;
    }
    // Nothing of this account may stay on the phone either.
    try {
      forgetAccount(accountUid);
    } catch {}
    toastAfterSwitch = t("Hisobingiz o'chirildi.", 'Аккаунт удалён.', 'Your account was deleted.');
    switchAccount('');
  };

  // --- PARTNERS & MATCHING ---
  // Up to MAX_PARTNERS partners at once, each with their own chat, check-ins and streak.
  // `activePartner` is the one the home screen and analytics show; a remembered id that is
  // no longer connected loses to any connected partner.
  const isConnectedPerson = (p: Person) => connectionStates[p.id] === 'connected' && !blockedUserIds.includes(p.id);
  const partners = useMemo(() => people.filter(isConnectedPerson), [people, connectionStates, blockedUserIds]);
  const outgoingPendingCount = Object.entries(connectionStates).filter(
    ([id, s]) => s === 'pending' && !incomingRequests.includes(id)
  ).length;
  const activePartner =
    partners.find((p) => p.id === activePartnerId) ||
    partners[0] ||
    people.find((p) => p.id === activePartnerId && !blockedUserIds.includes(p.id)) ||
    people[0];

  // --- CHECK-INS, TRUST & SHARED STREAK ---
  const [today, setToday] = useState<string>(() => toDateKey(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setToday(toDateKey(new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const myUidForGrowth = user.uid || user.id;
  const isPartnerConnected = partners.length > 0;
  const partnerUid = isPartnerConnected ? activePartner.id : '';
  const partnerIdsKey = partners.map((p) => p.id).sort().join(',');

  const [myCheckIns, setMyCheckIns] = useState<CheckIn[]>([]);
  const [partnerCheckInsByUid, setPartnerCheckInsByUid] = useState<Record<string, CheckIn[]>>({});
  const partnerCheckIns = (partnerUid && partnerCheckInsByUid[partnerUid]) || EMPTY_CHECKINS;
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const checkInWindowStart = addDays(today, -400);

  // Before enablePush, so the first save of the phone already has the reminder choice.
  const reminderOn = notificationSettings.dailyReminder !== false;
  const reminderTime = reminderTimeOf(notificationSettings);
  useEffect(() => {
    setReminderPrefs({ on: reminderOn, time: reminderTime, lang: language });
  }, [reminderOn, reminderTime, language]);

  // Push notifications: ask permission and register this phone once signed in.
  useEffect(() => {
    if (!isAuthenticated || !myUidForGrowth) return;
    enablePush(myUidForGrowth, (screen, thread) => {
      // A message or check-in push opens that person's (or group's) chat, not just the chat tab.
      if (screen === 'chat') setActiveThreadId(thread || '');
      setCurrentScreen(screen);
    }).catch((err) =>
      console.warn('[push] enable failed', err)
    );
  }, [isAuthenticated, myUidForGrowth]);

  useEffect(() => {
    if (!isAuthenticated || isOffline || !myUidForGrowth) return;
    return subscribeToCheckIns(myUidForGrowth, checkInWindowStart, setMyCheckIns);
  }, [isAuthenticated, isOffline, myUidForGrowth, checkInWindowStart]);

  useEffect(() => {
    const ids = partnerIdsKey ? partnerIdsKey.split(',') : [];
    setPartnerCheckInsByUid((prev) => Object.fromEntries(ids.filter((id) => prev[id]).map((id) => [id, prev[id]])));
    if (!isAuthenticated || isOffline || !ids.length) return;
    const unsubs = ids.map((id) =>
      subscribeToCheckIns(id, checkInWindowStart, (list) =>
        setPartnerCheckInsByUid((prev) => ({ ...prev, [id]: list }))
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [isAuthenticated, isOffline, partnerIdsKey, checkInWindowStart]);

  useEffect(() => {
    if (!isAuthenticated || isOffline) return;
    return subscribeToChallenges(setChallenges);
  }, [isAuthenticated, isOffline]);

  const defaultGrowth: GrowthProfile = {
    area: 'ielts',
    timeSlot: 'morning',
    pace: 'medium',
    plannedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    weeklyTargetMinutes: 420,
    trustSince: today,
  };
  const trust = useMemo(
    () => computeTrust(myCheckIns, user.growth || defaultGrowth, today),
    [myCheckIns, user.growth, today]
  );
  const myDates = useMemo(() => onTimeDates(myCheckIns), [myCheckIns]);
  const personalStreak = streak(today, myDates);

  const partnerCheckInsOf = (uid: string): CheckIn[] => partnerCheckInsByUid[uid] || EMPTY_CHECKINS;
  const partnerTrustOf = (uid: string): TrustSummary | null => {
    const p = partners.find((x) => x.id === uid);
    return p?.growth ? computeTrust(partnerCheckInsOf(uid), p.growth, today) : null;
  };
  const sharedStreakWith = (uid: string): number =>
    partners.some((p) => p.id === uid) ? streak(today, myDates, onTimeDates(partnerCheckInsOf(uid))) : personalStreak;

  const partnerTrust = useMemo(
    () => (partnerUid ? partnerTrustOf(partnerUid) : null),
    [partnerUid, partnerCheckIns, activePartner?.growth, today]
  );
  const sharedStreak = useMemo(
    () => (partnerUid ? sharedStreakWith(partnerUid) : personalStreak),
    [partnerUid, partnerCheckIns, myDates, today, personalStreak]
  );
  const todayCheckIn = myCheckIns.find((c) => c.date === today);
  const checkedInToday = Boolean(todayCheckIn);

  // Keep the public profile in step with what check-ins actually prove.
  useEffect(() => {
    if (user.streak !== personalStreak) {
      setUser((prev) => ({ ...prev, streak: personalStreak }));
    }
  }, [personalStreak]);

  useEffect(() => {
    if (!isAuthenticated || isOffline || !myUidForGrowth || !user.growth || !accountReady) return;
    updateGrowthProfileLive(myUidForGrowth, user.growth, trust.score).catch(() => {});
  }, [isAuthenticated, isOffline, myUidForGrowth, user.growth, trust.score, accountReady]);

  const saveGrowthProfile = (growth: GrowthProfile, goalTitle: string, location?: string) => {
    setUser((prev) => ({ ...prev, growth, location: location || prev.location }));
    if (goalTitle) {
      setGoals((prev) => [
        {
          id: `g-${Date.now()}`,
          title: goalTitle,
          icon: '🎯',
          completedSessions: 0,
          totalSessions: 7,
          progress: 0,
          category: growth.area,
          period: 'weekly',
        },
        ...prev.filter((g) => g.category !== growth.area),
      ]);
    }
    markGoalSetupDone(myUidForGrowth);
  };

  const submitCheckIn: AppContextType['submitCheckIn'] = async (input) => {
    if (!myUidForGrowth) return;
    let proofUrl = todayCheckIn?.proofUrl;
    if (input.proofFile && input.proofType !== 'none') {
      proofUrl = await uploadProofFile(myUidForGrowth, today, input.proofFile, input.proofExt || 'bin');
    }
    const isFirstToday = !todayCheckIn;
    await saveCheckInLive(
      {
        uid: myUidForGrowth,
        date: today,
        items: input.items,
        plannedCount: input.plannedCount,
        proofType: input.proofType,
        proofUrl,
        mood: input.mood,
      },
      isFirstToday
    );

    const points = PROOF_POINTS[input.proofType];
    setUser((u) => applyXpDelta(u, points));
    // Every partner gets the check-in in their own chat.
    const summary = input.items.map((it) => it.title).join(', ');
    for (const p of partners) {
      notifyPartner('checkin', p.id, { date: today });
      sendThreadMessage(p.id, `Check-in: ${summary}`, undefined, {
        kind: 'checkin',
        checkInDate: today,
      });
    }
    triggerConfetti();
    showToast(t(`Check-in yuborildi! +${points} ball`, `Check-in отправлен! +${points}`, `Check-in sent! +${points} points`));
  };

  const verifyPartnerCheckIn = async (date: string, ownerUid: string = partnerUid) => {
    if (!ownerUid || !myUidForGrowth || !partners.some((p) => p.id === ownerUid)) return;
    await verifyCheckInLive(ownerUid, date, myUidForGrowth);
    showToast(t('Isbot tasdiqlandi', 'Подтверждено', 'Proof verified'));
  };

  // --- INVITE LINKS ---
  const [inviteCode, setInviteCode] = useState<string>(() => pendingInvite.get());
  const openInvite = (code: string) => {
    pendingInvite.set(code);
    setInviteCode(code);
  };
  useEffect(() => listenForInviteLinks(openInvite), []);
  useEffect(() => {
    if (!inviteCode || !isAuthenticated || needsGoalSetup || isOffline) return;
    let stale = false;
    (async () => {
      const ownerUid = await inviteOwner(inviteCode);
      const owner = ownerUid ? await fetchUserProfile(ownerUid) : null;
      if (stale) return;
      pendingInvite.clear();
      setInviteCode('');
      if (!owner || blockedUserIds.includes(owner.id)) {
        showToast(t('Bu taklif topilmadi', 'Приглашение не найдено', 'This invite was not found'));
      } else if (owner.id === (user.uid || user.id)) {
        showToast(t('Bu sizning havolangiz. Uni do‘stingizga yuboring', 'Это ваша ссылка. Отправьте её другу', 'This is your own link. Send it to a friend'));
      } else {
        openModal('invite', personFromLiveUser(owner, 0));
      }
    })().catch(() => {
      if (stale) return;
      // Kept on the phone: tried again the next time the app starts.
      setInviteCode('');
      showToast(t('Taklif ochilmadi. Internetni tekshiring', 'Не удалось открыть приглашение. Проверьте интернет', 'Could not open the invite. Check your connection'));
    });
    return () => {
      stale = true;
    };
  }, [inviteCode, isAuthenticated, needsGoalSetup, isOffline, user.uid, user.id]);

  const partnerLimitToast = () =>
    showToast(
      t(
        `Bir vaqtda ${MAX_PARTNERS} tagacha sherik bo'lishi mumkin`,
        `Можно иметь до ${MAX_PARTNERS} партнёров одновременно`,
        `You can have up to ${MAX_PARTNERS} partners at a time`
      )
    );

  const sendConnectionRequest = (personId: string, known?: Person) => {
    if (connectionStates[personId] === 'pending' || connectionStates[personId] === 'connected') {
      showToast(t("So'rov allaqachon yuborilgan", 'Запрос уже отправлен', 'Request already sent'));
      return;
    }
    if (partners.length + outgoingPendingCount >= MAX_PARTNERS) {
      partnerLimitToast();
      return;
    }
    const person = people.find((p) => p.id === personId) || known;
    const myUid = user.uid || user.id;
    setConnectionStates((prev) => ({ ...prev, [personId]: 'pending' }));
    if (myUid && personId) {
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: myUid,
        fromName: user.name || 'Grow Mate Member',
        toUid: personId,
        toName: person?.name || 'Member',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
        .then(() => notifyPartner('request', personId))
        .catch(() => {});
    }
    track(AnalyticsEvent.ConnectionRequestSent, { personId });
    pushNotification(
      t('📤 So‘rov yuborildi', '📤 Запрос отправлен', '📤 Request sent'),
      t(
        `${person?.name || 'Sherigingiz'}ga sheriklik so'rovi yubordingiz. Javobini shu yerda ko'rasiz.`,
        `Вы отправили запрос ${person?.name || 'партнёру'}. Ответ появится здесь.`,
        `You sent a partner request to ${person?.name || 'a partner'}. Their answer will show up here.`
      ),
      'match',
      'matches'
    );
    showToast(t(`So'rov yuborildi: ${person?.name || 'Sherigingiz'} 🤝`, `Запрос отправлен: ${person?.name || 'партнёр'} 🤝`, `Request sent: ${person?.name || 'your partner'} 🤝`));
  };

  const acceptConnectionRequest = (personId: string) => {
    if (partners.length >= MAX_PARTNERS) {
      partnerLimitToast();
      return;
    }
    const person = people.find((p) => p.id === personId);
    const myUid = user.uid || user.id;
    setConnectionStates((prev) => ({ ...prev, [personId]: 'connected' }));
    setIncomingRequests((prev) => prev.filter((id) => id !== personId));
    setActivePartnerId(personId);
    if (myUid && personId) {
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: personId,
        fromName: person?.name || 'Member',
        toUid: myUid,
        toName: user.name || 'Grow Mate Member',
        status: 'accepted',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
        .then(() => notifyPartner('accepted', personId))
        .catch(() => {});
    }
    track(AnalyticsEvent.FirstPartnerConnected, { personId });
    triggerConfetti();
    showToast(t(`${person?.name || 'Sherigingiz'} bilan sheriklik boshlandi! 🎉`, `Вы теперь партнёры: ${person?.name || 'новый партнёр'}! 🎉`, `You and ${person?.name || 'your partner'} are partners now! 🎉`));
  };

  const rejectConnectionRequest = (personId: string) => {
    const person = people.find((p) => p.id === personId);
    const myUid = user.uid || user.id;
    setIncomingRequests((prev) => prev.filter((id) => id !== personId));
    setConnectionStates((prev) => ({ ...prev, [personId]: 'none' }));
    if (myUid && personId) {
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: personId,
        fromName: person?.name || 'Member',
        toUid: myUid,
        toName: user.name || 'Grow Mate Member',
        status: 'rejected',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    showToast(t(`${person?.name || 'Foydalanuvchi'} so'rovi rad etildi.`, `Запрос отклонён: ${person?.name || 'пользователь'}.`, `Request from ${person?.name || 'this user'} declined.`));
  };

  const cancelConnectionRequest = (personId: string) => {
    const person = people.find((p) => p.id === personId);
    const myUid = user.uid || user.id;
    setConnectionStates((prev) => ({ ...prev, [personId]: 'none' }));
    if (myUid && personId) {
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: myUid,
        fromName: user.name || 'Grow Mate Member',
        toUid: personId,
        toName: person?.name || 'Member',
        status: 'cancelled',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    showToast(t(`${person?.name || 'Sherigingiz'}ga yuborilgan so'rov bekor qilindi.`, `Запрос отменён: ${person?.name || 'партнёр'}.`, `Request to ${person?.name || 'your partner'} cancelled.`));
  };

  const endPartnership = (personId: string) => {
    const myUid = user.uid || user.id;
    const person = people.find((p) => p.id === personId);
    if (myUid && personId) {
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: myUid,
        fromName: user.name || 'Grow Mate Member',
        toUid: personId,
        toName: person?.name || 'Member',
        status: 'ended',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    setConnectionStates((prev) => {
      const next = { ...prev, [personId]: 'none' as const };
      const anotherConnected = people.find(
        (p) => p.id !== personId && next[p.id] === 'connected' && !blockedUserIds.includes(p.id)
      );
      if (anotherConnected) {
        setActivePartnerId(anotherConnected.id);
      }
      return next;
    });
    showToast(t('Sheriklik yakunlandi. Yangi sherik tanlashingiz mumkin.', 'Партнёрство завершено. Можно выбрать нового партнёра.', 'Partnership ended. You can pick a new partner.'));
  };

  // --- REAL-TIME CLOUD FIRESTORE LISTENERS (Live Goals, Real Users, Requests, Teams & Chat) ---
  const syncFromFirestore = async () => {
    const [cloudPosts, cloudTeams, cloudThreads, cloudUsers] = await Promise.all([
      fetchFirestoreGoalPosts(),
      fetchFirestoreTeams(),
      fetchFirestoreThreads(),
      fetchFirestoreCommunityUsers(),
    ]);

    if (cloudPosts.length > 0) {
      setGoalPosts((prev) => {
        const byId = new Map(prev.map((p) => [p.id, p]));
        for (const gp of cloudPosts) {
          if (gp?.id) byId.set(gp.id, gp);
        }
        return Array.from(byId.values());
      });
    }

    if (cloudTeams.length > 0) {
      setTeams((prev) => {
        const byId = new Map(prev.map((tm) => [tm.id, tm]));
        for (const tm of cloudTeams) {
          if (tm?.id) byId.set(tm.id, tm);
        }
        return Array.from(byId.values());
      });
    }

    if (Object.keys(cloudThreads).length > 0) {
      setThreadMessages((prev) => ({
        ...prev,
        ...cloudThreads,
      }));
    }

    if (cloudUsers.length > 0) {
      setRemoteUsers(cloudUsers);
    }
  };

  const seenGoalJoinRequestsRef = useRef<Set<string>>(new Set());
  const initialPostsLoadedRef = useRef<boolean>(false);

  // Partner suggestions: people with the same goal area (a page of 100), so a match is found
  // however many users there are in total.
  const myGoalArea = user.growth?.area || '';
  useEffect(() => {
    if (!isAuthenticated || isOffline) return;
    const myUid = user.uid || user.id;
    return subscribeToUsers((liveUsers) => {
      setIsCloudConnected(true);
      setRemoteUsers(liveUsers);
      const peers: Person[] = liveUsers.filter((u) => u.id && u.id !== myUid).map(personFromLiveUser);
      // This is only a page of users: keep partners and requests that are not on it
      // (their profiles are loaded on their own, see relationIdsKey below).
      setRawPeople((prev) => {
        const onPage = new Set(peers.map((p) => p.id));
        const keep = prev.filter((p) => relationIdsRef.current.has(p.id) && !onPage.has(p.id));
        return [...peers, ...keep];
      });
    }, undefined, myGoalArea);
  }, [isAuthenticated, isOffline, user.uid, user.id, myGoalArea]);

  // Partners and people with an open request are loaded by id, so they never drop out of
  // `people` just because the suggestions page above does not include them.
  const relationIds = Object.entries(connectionStates)
    .filter(([id, state]) => state !== 'none' && id && id !== (user.uid || user.id))
    .map(([id]) => id)
    .sort();
  const relationIdsKey = relationIds.join(',');
  const relationIdsRef = useRef<Set<string>>(new Set());
  relationIdsRef.current = new Set(relationIds);
  useEffect(() => {
    if (!isAuthenticated || isOffline || !relationIdsKey) return;
    return subscribeToUserProfiles(relationIdsKey.split(','), (users) => {
      setRawPeople((prev) => {
        const byId = new Map(prev.map((p) => [p.id, p]));
        users.forEach((u, idx) => {
          const old = byId.get(u.id);
          byId.set(u.id, { ...personFromLiveUser(u, idx), avatarColor: old?.avatarColor || AVATAR_PALETTE[idx % AVATAR_PALETTE.length] });
        });
        return [...byId.values()];
      });
    });
  }, [isAuthenticated, isOffline, relationIdsKey]);

  // Live onSnapshot subscriptions for Goal Posts, Teams, Real Users, and Partner Requests
  useEffect(() => {
    if (!isAuthenticated || isOffline) return;
    const myUid = user.uid || user.id;

    const unsubPosts = subscribeToGoalPosts(
      (livePosts) => {
        setIsCloudConnected(true);
        setGoalPosts(livePosts);

        // Notify the goal author in real time when a new join request arrives
        for (const post of livePosts) {
          const isAuthor = Boolean(
            post.authorId && (post.authorId === user.id || (user.uid && post.authorId === user.uid))
          );
          if (!isAuthor) continue;
          for (const req of post.pendingRequests || []) {
            const key = `${post.id}:${req.userId}`;
            if (initialPostsLoadedRef.current && !seenGoalJoinRequestsRef.current.has(key)) {
              pushNotification(
                t('🙋 Yangi qo‘shilish so‘rovi!', '🙋 Новая заявка на вступление!', '🙋 New join request!'),
                t(
                  `${req.userName} «${post.title}» maqsadingizga qo‘shilmoqchi.`,
                  `${req.userName} хочет присоединиться к вашей цели «${post.title}».`,
                  `${req.userName} wants to join your goal «${post.title}».`
                ),
                'match',
                'discover'
              );
              showToast(
                t(
                  `🙋 ${req.userName} «${post.title}» maqsadingizga so'rov yubordi!`,
                  `🙋 ${req.userName} хочет присоединиться к «${post.title}»!`,
                  `🙋 ${req.userName} requested to join «${post.title}»!`
                )
              );
            }
            seenGoalJoinRequestsRef.current.add(key);
          }
        }
        initialPostsLoadedRef.current = true;
      },
      () => {
        setIsCloudConnected(false);
      }
    );

    const unsubTeams = subscribeToTeams((liveTeams) => {
      setIsCloudConnected(true);
      setTeams(liveTeams);
    });

    // Request events already turned into notifications, kept per account so a restart
    // does not repeat them. On the very first load only incoming requests are announced.
    const seenKey = `${STORAGE_KEY}_seenRequestEvents_${myUid}`;
    let seenEvents: Set<string> | null = null;
    try {
      const raw = localStorage.getItem(seenKey);
      if (raw) seenEvents = new Set(JSON.parse(raw));
    } catch {}
    let isFirstLoad = seenEvents === null;
    const seen = seenEvents || new Set<string>();

    const announceRequestEvents = (reqs: { id: string; fromUid: string; fromName: string; toUid: string; toName: string; status: string; updatedAt: string }[]) => {
      let changed = isFirstLoad;
      for (const r of reqs) {
        const key = `${r.id}:${r.status}:${r.updatedAt}`;
        if (seen.has(key)) continue;
        seen.add(key);
        changed = true;
        const incoming = r.toUid === myUid;
        const fromName = r.fromName || 'Grow Mate';
        const toName = r.toName || 'Grow Mate';
        if (r.status === 'pending' && incoming) {
          pushNotification(
            t('📩 Yangi sheriklik so‘rovi', '📩 Новый запрос', '📩 New partner request'),
            t(
              `${fromName} sizga sheriklik so'rovi yubordi.`,
              `${fromName} отправил(а) вам запрос на партнёрство.`,
              `${fromName} sent you a partner request.`
            ),
            'match',
            'matches'
          );
          if (notificationsAllowed('match')) {
            showToast(t(`📩 ${fromName} sizga so'rov yubordi`, `📩 Запрос от ${fromName}`, `📩 Request from ${fromName}`));
          }
          continue;
        }
        if (isFirstLoad) continue;
        if (r.status === 'accepted' && !incoming) {
          pushNotification(
            t('🤝 So‘rov qabul qilindi', '🤝 Запрос принят', '🤝 Request accepted'),
            t(
              `${toName} so'rovingizni qabul qildi. Endi siz sheriklarsiz!`,
              `${toName} принял(а) ваш запрос. Теперь вы партнёры!`,
              `${toName} accepted your request. You're partners now!`
            ),
            'match',
            'chat'
          );
          if (notificationsAllowed('match')) {
            showToast(t(`🤝 ${toName} so'rovingizni qabul qildi`, `🤝 ${toName} принял(а) запрос`, `🤝 ${toName} accepted`));
          }
        } else if (r.status === 'rejected' && !incoming) {
          pushNotification(
            t('So‘rov rad etildi', 'Запрос отклонён', 'Request declined'),
            t(
              `${toName} so'rovingizni rad etdi. Boshqa sherik topishingiz mumkin.`,
              `${toName} отклонил(а) запрос. Можно найти другого партнёра.`,
              `${toName} declined your request. You can find another partner.`
            ),
            'match',
            'matches'
          );
        } else if (r.status === 'ended' && r.fromUid !== myUid) {
          pushNotification(
            t('Sheriklik tugatildi', 'Партнёрство завершено', 'Partnership ended'),
            t(
              `${fromName} siz bilan sheriklikni tugatdi.`,
              `${fromName} завершил(а) партнёрство.`,
              `${fromName} ended the partnership.`
            ),
            'match',
            'matches'
          );
        }
      }
      isFirstLoad = false;
      if (changed) {
        try {
          localStorage.setItem(seenKey, JSON.stringify([...seen].slice(-500)));
        } catch {}
      }
    };

    const unsubRequests = myUid
      ? subscribeToConnectionRequests(myUid, (reqs) => {
          setIsCloudConnected(true);
          announceRequestEvents(reqs);
          const nextStates: Record<string, 'none' | 'pending' | 'connected'> = {};
          const nextIncoming: string[] = [];
          for (const r of reqs) {
            const otherId = r.fromUid === myUid ? r.toUid : r.fromUid;
            if (!otherId) continue;
            if (r.status === 'accepted') {
              nextStates[otherId] = 'connected';
            } else if (r.status === 'pending' && r.fromUid === myUid && isRequestExpired(r.createdAt, Date.now())) {
              // Unanswered for 24h: free the slot so the next suggested match can be requested.
              nextStates[otherId] = 'none';
              upsertConnectionRequestLive({ ...r, status: 'cancelled' }).catch(() => {});
            } else if (r.status === 'pending') {
              nextStates[otherId] = 'pending';
              if (r.toUid === myUid) {
                nextIncoming.push(r.fromUid);
              }
            } else {
              nextStates[otherId] = 'none';
            }
          }
          setConnectionStates((prev) => ({ ...prev, ...nextStates }));
          setIncomingRequests(nextIncoming);
        })
      : () => {};

    return () => {
      unsubPosts();
      unsubTeams();
      unsubRequests();
    };
  }, [isAuthenticated, isOffline, user.uid, user.id]);

  // Live messages for every partner's 1:1 chat (so each one is current, not just the first
  // partner's) and for whatever chat is open.
  const liveThreadKey = [...new Set([...(partnerIdsKey ? partnerIdsKey.split(',') : []), activeThreadId].filter(Boolean))]
    .sort()
    .join(',');
  useEffect(() => {
    if (!isAuthenticated || isOffline || !liveThreadKey) return;
    const myUid = user.uid || user.id;
    const unsubs = liveThreadKey.split(',').map((targetId) => {
      const canonicalRoomId = getDirectThreadId(myUid, targetId);
      return subscribeToChatRoom(canonicalRoomId, (liveMsgs) => {
        setIsCloudConnected(true);
        setThreadMessages((prev) => ({
          ...prev,
          [targetId]: liveMsgs,
          [canonicalRoomId]: liveMsgs,
        }));
      });
    });
    return () => unsubs.forEach((u) => u());
  }, [isAuthenticated, isOffline, user.uid, user.id, liveThreadKey]);

  // Group chats made from partners.
  const [partnerGroups, setPartnerGroups] = useState<PartnerGroup[]>([]);
  useEffect(() => {
    const myUid = user.uid || user.id;
    if (!isAuthenticated || isOffline || !myUid) {
      setPartnerGroups([]);
      return;
    }
    return subscribeToPartnerGroups(myUid, setPartnerGroups);
  }, [isAuthenticated, isOffline, user.uid, user.id]);

  // When each chat was last opened on this phone, for the unread marks in the chat list.
  const lastReadKey = `${STORAGE_KEY}_lastRead_${user.uid || user.id}`;
  const [lastReadAt, setLastReadAt] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      setLastReadAt(JSON.parse(localStorage.getItem(lastReadKey) || '{}'));
    } catch {
      setLastReadAt({});
    }
  }, [lastReadKey]);
  const markRoomRead = (roomId: string) => {
    if (!roomId) return;
    setLastReadAt((prev) => {
      const next = { ...prev, [roomId]: new Date().toISOString() };
      try {
        localStorage.setItem(lastReadKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!isAuthenticated || !accountReady || (!user.uid && !user.id)) return;
    upsertUserProfileLive(user).catch(() => {
      syncUserProfileToFirestore(user);
    });
  }, [isAuthenticated, accountReady, user.streak, user.xp, user.level, user.name, user.location, user.bio, user.isPro]);

  const leaderboardUsers = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        avatar: string;
        location: string;
        xp: number;
        streak: number;
        level: number;
      }
    >();
    for (const ru of remoteUsers) {
      if (ru?.id) {
        map.set(ru.id, {
          id: ru.id,
          name: ru.name || 'Member',
          avatar:
            ru.avatar ||
            'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
          location: ru.location || 'Toshkent',
          xp: Number(ru.xp || 0),
          streak: Number(ru.streak || 0),
          level: Number(ru.level || 1),
        });
      }
    }
    const selfId = user.uid || user.id || 'self';
    map.set(selfId, {
      id: selfId,
      name: `${user.name || 'You'} (${t('Siz', 'Вы', 'You')})`,
      avatar:
        user.avatar ||
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
      location: user.location || 'Toshkent',
      xp: user.xp,
      streak: user.streak,
      level: user.level,
    });
    return Array.from(map.values()).sort((a, b) => b.xp - a.xp || b.streak - a.streak);
  }, [remoteUsers, user, language]);

  const refreshRecommendations = () => {
    syncFromFirestore();
    setRawPeople((prev) => [...prev].sort(() => Math.random() - 0.5));
    showToast(
      t(
        'Firebase onlayn sheriklar bazasi yangilandi ✨',
        'Онлайн-база партнеров обновлена ✨',
        'Live Firebase partner pool refreshed ✨'
      )
    );
  };

  const schedulePartnerCheckIn = (time: string, note: string) => {
    const title = `${activePartner.name.split(' ')[0]} bilan Check-in: ${note || 'Kunlik sarhisob'}`;
    addCalendarEvent({
      title,
      date: selectedDate,
      time: time || '08:00 PM',
      duration: '20 min',
      category: 'Partner Check-in',
      completed: false,
    });
    sendThreadMessage(
      activePartner.id,
      `📅 Sherik check-in belgilandi: Soat ${time || '20:00'} — "${note || 'Kunlik sarhisob'}"`
    );
    showToast(t(`Check-in belgilandi (${time || '20:00'}) ✅`, `Check-in назначен (${time || '20:00'}) ✅`, `Check-in scheduled (${time || '20:00'}) ✅`));
  };

  const blockUser = (personId: string) => {
    const person = people.find((p) => p.id === personId);
    // Blocking also closes things on the server, or the other side would still see us as
    // their partner (with access to our check-ins) or keep a request waiting.
    const myUid = user.uid || user.id;
    const state = connectionStates[personId];
    if (myUid && personId && (state === 'connected' || state === 'pending')) {
      const incoming = incomingRequests.includes(personId);
      const status = state === 'connected' ? 'ended' : incoming ? 'rejected' : 'cancelled';
      const fromIsMe = status !== 'rejected';
      upsertConnectionRequestLive({
        id: getConnectionRequestId(myUid, personId),
        fromUid: fromIsMe ? myUid : personId,
        fromName: fromIsMe ? user.name || 'Grow Mate Member' : person?.name || 'Member',
        toUid: fromIsMe ? personId : myUid,
        toName: fromIsMe ? person?.name || 'Member' : user.name || 'Grow Mate Member',
        status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }
    setBlockedUserIds((prev) => (prev.includes(personId) ? prev : [...prev, personId]));
    setConnectionStates((prev) => ({ ...prev, [personId]: 'none' }));
    setIncomingRequests((prev) => prev.filter((id) => id !== personId));
    showToast(t(`${person?.name || 'Foydalanuvchi'} bloklandi.`, `Заблокировано: ${person?.name || 'пользователь'}.`, `${person?.name || 'User'} blocked.`));
    closeModal();
  };

  const unblockUser = (personId: string) => {
    setBlockedUserIds((prev) => prev.filter((id) => id !== personId));
    showToast(t('Foydalanuvchi blokdan chiqarildi.', 'Пользователь разблокирован.', 'User unblocked.'));
  };

  const reportUser: AppContextType['reportUser'] = (
    personId,
    reason = 'Spam yoki nojo‘ya kontent',
    target = { type: 'user', id: personId }
  ) => {
    const person = people.find((p) => p.id === personId);
    const reporterId = user.uid || user.id;
    closeModal();
    if (!reporterId || !personId) return;
    submitReportLive({ reporterId, targetUid: personId, targetType: target.type, targetId: target.id, reason })
      .then(() => {
        showToast(t(`${person?.name || 'Foydalanuvchi'} bo'yicha shikoyat yuborildi. Ko'rib chiqamiz.`, `Жалоба отправлена: ${person?.name || 'пользователь'}. Мы её рассмотрим.`, `Report about ${person?.name || 'this user'} sent. We will look into it.`));
      })
      .catch(() => {
        showToast(t("Shikoyatni yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.", 'Не удалось отправить жалобу. Проверьте интернет и попробуйте ещё раз.', 'Could not send the report. Check your connection and try again.'));
      });
  };

  const updateMatchPreferences = (updates: Partial<MatchPreferences>) => {
    setMatchPreferences((prev) => ({ ...prev, ...updates }));
    showToast(t('Sherik tanlash mezonlari saqlandi!', 'Критерии подбора сохранены!', 'Match preferences saved!'));
  };

  const updateSharingPermissions = (updates: Partial<SharingPermissions>) => {
    setSharingPermissions((prev) => ({ ...prev, ...updates }));
    showToast(t('Sherik bilan ulashish ruxsatlari yangilandi!', 'Настройки доступа для партнёра обновлены!', 'Sharing settings updated!'));
  };

  // --- GOAL POSTS & COMMUNITY ---
  const myUid = user.uid || user.id;
  const matchesCurrentUser = (id?: string) =>
    Boolean(id && (id === user.id || (user.uid && id === user.uid)));
  const isUserPostAuthor = (post: GoalPost) => matchesCurrentUser(post.authorId);
  const isUserPostMember = (post: GoalPost) =>
    isUserPostAuthor(post) || (post.memberIds || []).some((id) => matchesCurrentUser(id));
  const hasUserPendingGoalRequest = (post: GoalPost) =>
    (post.pendingRequests || []).some((r) => matchesCurrentUser(r.userId));

  const addGoalPost = async (
    postData: Omit<GoalPost, 'id' | 'authorId' | 'createdAt' | 'memberIds'>,
    newPostId = `gp-${Date.now()}`
  ): Promise<boolean> => {
    const nowIso = new Date().toISOString();
    const roomId = getGoalGroupThreadId(newPostId);
    const ownerMember: GoalPostMember = {
      id: myUid,
      name: user.name || 'Member',
      avatar: user.avatar,
      role: 'owner',
      joinedAt: nowIso,
    };
    const newPost: GoalPost = {
      ...postData,
      id: newPostId,
      authorId: myUid,
      authorName: user.name || 'Member',
      authorAge: user.age || 20,
      authorAvatar: user.avatar,
      authorTitle: user.customTitle,
      authorIsPro: user.isPro,
      boosted: user.isPro,
      memberIds: [myUid],
      pendingRequests: [],
      members: [ownerMember],
      groupThreadId: roomId,
      likedByIds: [myUid],
      comments: [],
      createdAt: nowIso,
    };
    if (!(await saveGoalPost(newPost))) return false;
    // The live feed may have brought it already.
    setGoalPosts((prev) => (prev.some((p) => p.id === newPost.id) ? prev : [newPost, ...prev]));

    // Seed an initial Telegram-style group chat system message
    const sysMsg: ThreadMessage = {
      id: `sys-open-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `🎯 «${newPost.title}» guruh chati ochildi!`,
      isSystem: true,
      createdAt: nowIso,
      read: true,
    };
    setThreadMessages((prev) => ({
      ...prev,
      [roomId]: [sysMsg],
    }));
    sendChatMessageLive(roomId, sysMsg).catch(() => {});

    // Also add to personal/shared goals tracker
    const newGoal: Goal = {
      id: `g-${Date.now()}`,
      title: postData.title,
      icon: '🎯',
      completedSessions: 0,
      totalSessions: postData.durationDays,
      progress: 0,
      category: postData.categoryId,
      period: 'weekly',
      isShared: true,
      milestones: [
        { id: `ms-${Date.now()}-1`, title: 'Sherik va jamoa yig‘ish', completed: true },
        { id: `ms-${Date.now()}-2`, title: 'Birinchi 7 kunlik sprint', completed: false },
      ],
    };
    setGoals((prev) => [newGoal, ...prev]);
    track(AnalyticsEvent.FirstGoalCreated, { title: newPost.title });
    track(AnalyticsEvent.FirstSharedGoalCreated, { title: newPost.title });
    triggerConfetti();
    showToast(
      t(
        "Maqsadingiz e'lon qilindi! Ro'yxatga qo'shildi 🚀",
        'Цель опубликована и добавлена в список! 🚀',
        'Goal published to the Matching feed! 🚀'
      )
    );
    setCurrentScreen('discover');
    return true;
  };

  const updateGoalPost = async (id: string, updates: Partial<GoalPost>): Promise<boolean> => {
    const current = goalPosts.find((gp) => gp.id === id);
    if (!current || !(await saveGoalPost({ ...current, ...updates }))) return false;
    setGoalPosts((prev) => prev.map((gp) => (gp.id === id ? { ...gp, ...updates } : gp)));
    setEditingGoalPost(null);
    showToast(
      t("Maqsad e'loni yangilandi! ✅", 'Объявление обновлено! ✅', 'Goal post updated! ✅')
    );
    setCurrentScreen('discover');
    return true;
  };

  const deleteGoalPost = (id: string) => {
    const deletedPost = goalPosts.find((gp) => gp.id === id);
    setGoalPosts((prev) => prev.filter((gp) => gp.id !== id));
    setSavedPostIds((prev) => prev.filter((pid) => pid !== id));
    removeGoalPostLive(id).catch(() => deleteGoalPostFromFirestore(id));
    showToast(
      t("Maqsad e'loni o'chirildi", 'Объявление удалено', 'Goal post deleted'),
      deletedPost
        ? () => {
            setGoalPosts((prev) => [deletedPost, ...prev]);
            upsertGoalPostLive(deletedPost).catch(() => syncGoalPostToFirestore(deletedPost));
          }
        : undefined
    );
    closeModal();
  };

  const cancelGoalJoinRequest = (postId: string) => {
    setGoalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const updated: GoalPost = {
          ...post,
          pendingRequests: (post.pendingRequests || []).filter((r) => !matchesCurrentUser(r.userId)),
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );
    showToast(
      t("Qo'shilish so'rovi bekor qilindi", 'Запрос на вступление отменен', 'Join request cancelled')
    );
  };

  const openGoalGroupChat = (postId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post || !isUserPostMember(post)) {
      showToast(
        t(
          "Guruh chatiga kirish uchun avval muallif so'rovingizni tasdiqlashi kerak 🔒",
          'Доступ к чату откроется после одобрения автора 🔒',
          'Group chat unlocks once the author approves your request 🔒'
        )
      );
      return;
    }
    const roomId = getGoalGroupThreadId(postId);
    setActiveThreadId(roomId);
    closeModal();
    setCurrentScreen('chat');
  };

  const requestJoinGoalPost = (postId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post) return;
    if (isUserPostMember(post)) {
      openGoalGroupChat(postId);
      return;
    }
    if (hasUserPendingGoalRequest(post)) {
      showToast(t("So'rov allaqachon yuborilgan ⏳", 'Запрос уже отправлен ⏳', 'Request already pending ⏳'));
      return;
    }
    if ((post.memberIds?.length || 1) >= post.peopleNeeded) {
      showToast(t("Bu e'londa joylar to'lgan", 'Места уже заполнены', 'This goal group is full'));
      return;
    }
    const newReq: GoalJoinRequest = {
      userId: myUid,
      userName: user.name || 'Member',
      userAvatar: user.avatar,
      userAge: user.age || 20,
      userLocation: user.location || 'Toshkent',
      createdAt: new Date().toISOString(),
    };
    setGoalPosts((prev) =>
      prev.map((gp) => {
        if (gp.id !== postId) return gp;
        const updated: GoalPost = {
          ...gp,
          pendingRequests: [...(gp.pendingRequests || []).filter((r) => !matchesCurrentUser(r.userId)), newReq],
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );
    track(AnalyticsEvent.ConnectionRequestSent, { postId });
    showToast(
      t(
        'So‘rov yuborildi',
        'Запрос отправлен',
        'Request sent'
      ),
      () => cancelGoalJoinRequest(postId)
    );
  };

  const acceptGoalJoinRequest = (postId: string, requesterId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post || !isUserPostAuthor(post)) return;
    const req = (post.pendingRequests || []).find((r) => r.userId === requesterId);
    if ((post.memberIds?.length || 1) >= post.peopleNeeded) {
      showToast(t("Guruhda joylar to'lgan", 'Места в группе заполнены', 'Group capacity is reached'));
      return;
    }
    const nowIso = new Date().toISOString();
    const roomId = getGoalGroupThreadId(postId);
    const nextMemberIds = Array.from(new Set([...(post.memberIds || [post.authorId]), post.authorId, requesterId]));
    const existingMembers: GoalPostMember[] = post.members ? [...post.members] : [];
    if (!existingMembers.some((m) => m.id === post.authorId)) {
      existingMembers.unshift({
        id: post.authorId,
        name: post.authorName || user.name || 'Owner',
        avatar: post.authorAvatar || user.avatar,
        role: 'owner',
        joinedAt: post.createdAt || nowIso,
      });
    }
    if (!existingMembers.some((m) => m.id === requesterId)) {
      existingMembers.push({
        id: requesterId,
        name: req?.userName || 'Member',
        avatar: req?.userAvatar,
        role: 'member',
        joinedAt: nowIso,
      });
    }

    setGoalPosts((prev) =>
      prev.map((gp) => {
        if (gp.id !== postId) return gp;
        const updated: GoalPost = {
          ...gp,
          memberIds: nextMemberIds,
          pendingRequests: (gp.pendingRequests || []).filter((r) => r.userId !== requesterId),
          members: existingMembers,
          groupThreadId: roomId,
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );

    const sysMsg: ThreadMessage = {
      id: `sys-join-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `🎉 ${req?.userName || "Yangi a'zo"} guruhga qo'shildi!`,
      isSystem: true,
      createdAt: nowIso,
      read: true,
    };
    setThreadMessages((prev) => {
      const next = [...(prev[roomId] || []), sysMsg];
      return { ...prev, [roomId]: next };
    });
    sendChatMessageLive(roomId, sysMsg).catch(() => {});

    triggerConfetti();
    showToast(
      t(
        `${req?.userName || "A'zo"} qabul qilindi va guruh chatiga qo'shildi! 💬`,
        `${req?.userName || 'Участник'} принят в групповой чат! 💬`,
        `${req?.userName || 'Member'} accepted into the group chat! 💬`
      )
    );
  };

  const rejectGoalJoinRequest = (postId: string, requesterId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post || !isUserPostAuthor(post)) return;
    setGoalPosts((prev) =>
      prev.map((gp) => {
        if (gp.id !== postId) return gp;
        const updated: GoalPost = {
          ...gp,
          pendingRequests: (gp.pendingRequests || []).filter((r) => r.userId !== requesterId),
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );
    showToast(t("So'rov rad etildi", 'Запрос отклонен', 'Request declined'));
  };

  const leaveGoalPost = (postId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post || isUserPostAuthor(post)) return;
    const nowIso = new Date().toISOString();
    const roomId = getGoalGroupThreadId(postId);

    setGoalPosts((prev) =>
      prev.map((gp) => {
        if (gp.id !== postId) return gp;
        const updated: GoalPost = {
          ...gp,
          memberIds: (gp.memberIds || []).filter((id) => !matchesCurrentUser(id)),
          members: (gp.members || []).filter((m) => !matchesCurrentUser(m.id)),
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );

    const sysMsg: ThreadMessage = {
      id: `sys-leave-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `👋 ${user.name || "A'zo"} guruhdan chiqdi`,
      isSystem: true,
      createdAt: nowIso,
      read: true,
    };
    setThreadMessages((prev) => ({
      ...prev,
      [roomId]: [...(prev[roomId] || []), sysMsg],
    }));
    sendChatMessageLive(roomId, sysMsg).catch(() => {});

    if (activeThreadId === roomId) {
      setActiveThreadId('');
    }
    showToast(t(`«${post.title}» guruhidan chiqdingiz.`, `Вы вышли из группы «${post.title}».`, `You left the group «${post.title}».`));
  };

  const toggleJoinGoalPost = (postId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post) return;
    if (isUserPostAuthor(post)) {
      openGoalGroupChat(postId);
    } else if (isUserPostMember(post)) {
      leaveGoalPost(postId);
    } else if (hasUserPendingGoalRequest(post)) {
      cancelGoalJoinRequest(postId);
    } else {
      requestJoinGoalPost(postId);
    }
  };

  const toggleLikeGoalPost = (postId: string) => {
    setGoalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const liked = post.likedByIds || [];
        const hasLiked = liked.includes(user.id);
        const updated = {
          ...post,
          likedByIds: hasLiked ? liked.filter((id) => id !== user.id) : [...liked, user.id],
        };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );
  };

  const addGoalPostComment = (postId: string, text: string, parentId?: string) => {
    if (!text.trim()) return;
    const newComment = {
      id: `cm-${Date.now()}`,
      authorId: user.id,
      authorName: user.name,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      parentId,
    };
    setGoalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const updated = { ...post, comments: [...(post.comments || []), newComment] };
        upsertGoalPostLive(updated).catch(() => syncGoalPostToFirestore(updated));
        return updated;
      })
    );
    showToast(t('Izoh yuborildi', 'Комментарий отправлен', 'Comment sent'));
  };

  const shareGoalPost = (postId: string) => {
    const post = goalPosts.find((p) => p.id === postId);
    if (!post) return;
    // Inside the app window.location is https://localhost, which opens nowhere else.
    const shareUrl = SITE_URL;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${post.title} — ${shareUrl}`).catch(() => {});
    }
    showToast(t('Havola nusxalandi', 'Ссылка скопирована', 'Link copied'));
  };

  const toggleSaveGoalPost = (postId: string) => {
    setSavedPostIds((prev) => {
      const exists = prev.includes(postId);
      showToast(
        exists
          ? t('Saqlanganlardan olib tashlandi', 'Удалено из сохранённых', 'Removed from saved')
          : t("Saqlanganlarga qo'shildi 🔖", 'Добавлено в сохранённые 🔖', 'Saved 🔖')
      );
      return exists ? prev.filter((id) => id !== postId) : [postId, ...prev];
    });
  };

  // --- TEAMS & GROUPS ---
  const toggleJoinTeam = (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    const isJoined = joinedTeamIds.includes(teamId);

    setJoinedTeamIds((prev) =>
      isJoined ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );

    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const members = isJoined
          ? t.memberIds.filter((id) => id !== user.id)
          : t.memberIds.includes(user.id)
          ? t.memberIds
          : [...t.memberIds, user.id];
        const updatedTeam = {
          ...t,
          memberIds: members,
          invitedUserIds: (t.invitedUserIds || []).filter((id) => id !== user.id),
        };
        upsertTeamLive(updatedTeam).catch(() => syncTeamToFirestore(updatedTeam));
        return updatedTeam;
      })
    );

    if (!isJoined) {
      track(AnalyticsEvent.FirstTeamJoined, { teamId });
      triggerConfetti();
      showToast(t(`${team?.name || 'Jamoa'}ga muvaffaqiyatli qo'shildingiz! 🎉`, `Вы вступили в «${team?.name || 'клуб'}»! 🎉`, `You joined ${team?.name || 'the club'}! 🎉`));
    } else {
      showToast(t(`${team?.name || 'Jamoa'}dan chiqdingiz`, `Вы вышли из «${team?.name || 'клуб'}»`, `You left ${team?.name || 'the club'}`));
    }
  };

  const createTeam = ({
    name,
    goal,
    categoryId,
    format,
    location,
    capacity,
  }: {
    name: string;
    goal: string;
    categoryId: string;
    format: 'online' | 'offline' | 'hybrid';
    location: string;
    capacity: number;
  }) => {
    const newTeam: Team = {
      id: `team-${Date.now()}`,
      name,
      emoji: '🚀',
      categoryId,
      goal,
      description: goal,
      memberIds: [user.id],
      ownerId: user.id,
      memberRoles: { [user.id]: 'owner' },
      invitedUserIds: [],
      teamTasks: [
        {
          id: `tt-${Date.now()}`,
          title: 'Jamoa maqsadi va kunlik vaqtni tasdiqlash',
          assignedToId: user.id,
          completed: false,
        },
      ],
      capacity,
      format,
      location,
      matchScore: 98,
      reasons: ['sameGoal', 'nearby'],
      teamStreak: 1,
      weeklyProgress: 100,
      challengeTitle: 'Birinchi haftalik sprint (1/7)',
      nextSession: { dayOffset: 0, time: '20:00' },
    };
    setTeams((prev) => [newTeam, ...prev]);
    syncTeamToFirestore(newTeam);
    setJoinedTeamIds((prev) => [newTeam.id, ...prev]);
    setSelectedTeamId(newTeam.id);
    setThreadMessages((prev) => ({
      ...prev,
      [newTeam.id]: [
        {
          id: `tm-${Date.now()}`,
          authorId: user.id,
          text: `🎉 "${name}" jamoasiga xush kelibsiz! Maqsadimiz: ${goal}`,
          createdAt: new Date().toISOString(),
          read: true,
        },
      ],
    }));
    track(AnalyticsEvent.FirstTeamJoined, { teamId: newTeam.id });
    triggerConfetti();
    showToast(t(`"${name}" jamoasi yaratildi!`, `Клуб «${name}» создан!`, `Club "${name}" created!`));
    closeModal();
  };

  const updateTeam = (teamId: string, updates: Partial<Team>) => {
    setTeams((prev) =>
      prev.map((tm) => {
        if (tm.id !== teamId) return tm;
        const updated = { ...tm, ...updates };
        syncTeamToFirestore(updated);
        return updated;
      })
    );
    showToast(t('Jamoa ma’lumotlari yangilandi!', 'Данные клуба обновлены!', 'Club details updated!'));
    closeModal();
  };

  const deleteTeam = (teamId: string) => {
    const team = teams.find((tm) => tm.id === teamId);
    if (team?.ownerId && team.ownerId !== user.id) {
      showToast(t('Faqat jamoa asoschisi jamoani o‘chira oladi', 'Удалить клуб может только его основатель', 'Only the founder can delete the club'));
      return;
    }
    const remaining = teams.filter((tm) => tm.id !== teamId);
    setTeams(remaining);
    setJoinedTeamIds((prev) => prev.filter((id) => id !== teamId));
    deleteTeamFromFirestore(teamId);
    if (selectedTeamId === teamId && remaining[0]) {
      setSelectedTeamId(remaining[0].id);
    }
    showToast(
      t("Jamoa o'chirildi", 'Клуб удален', 'Club deleted'),
      team
        ? () => {
            setTeams((prev) => [team, ...prev]);
            setJoinedTeamIds((prev) => [team.id, ...prev]);
            syncTeamToFirestore(team);
          }
        : undefined
    );
    closeModal();
  };

  const inviteTeamMember = (teamId: string, personId: string) => {
    const person = people.find((p) => p.id === personId);
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        if (t.memberIds.includes(personId)) return t;
        return {
          ...t,
          memberIds: [...t.memberIds, personId],
          memberRoles: { ...(t.memberRoles || {}), [personId]: 'member' },
        };
      })
    );
    showToast(t(`${person?.name || 'Sherigingiz'} jamoaga qo'shildi! 🤝`, `Новый участник клуба: ${person?.name || 'ваш партнёр'}! 🤝`, `${person?.name || 'Your partner'} joined the club! 🤝`));
  };

  const acceptTeamInvitation = (teamId: string) => {
    toggleJoinTeam(teamId);
  };

  const rejectTeamInvitation = (teamId: string) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, invitedUserIds: (t.invitedUserIds || []).filter((id) => id !== user.id) }
          : t
      )
    );
    showToast(t('Jamoa taklifi rad etildi', 'Приглашение в клуб отклонено', 'Club invitation declined'));
  };

  const removeTeamMember = (teamId: string, memberId: string) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, memberIds: t.memberIds.filter((id) => id !== memberId) }
          : t
      )
    );
    showToast(t("A'zo jamoadan chiqarildi", 'Участник исключён из клуба', 'Member removed from the club'));
  };

  const changeTeamMemberRole = (
    teamId: string,
    memberId: string,
    role: 'owner' | 'admin' | 'member'
  ) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, memberRoles: { ...(t.memberRoles || {}), [memberId]: role } }
          : t
      )
    );
    const label = {
      owner: t('asoschi', 'основатель', 'founder'),
      admin: t('admin', 'админ', 'admin'),
      member: t("a'zo", 'участник', 'member'),
    }[role];
    showToast(t(`A'zoning yangi roli: ${label}`, `Новая роль участника: ${label}`, `New member role: ${label}`));
  };

  const addTeamTask = (teamId: string, title: string, assignedToId: string) => {
    if (!title.trim()) return;
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? {
              ...t,
              teamTasks: [
                ...(t.teamTasks || []),
                {
                  id: `tt-${Date.now()}`,
                  title: title.trim(),
                  assignedToId,
                  completed: false,
                },
              ],
            }
          : t
      )
    );
    showToast(t("Jamoa vazifasi qo'shildi! ✅", 'Задача клуба добавлена! ✅', 'Club task added! ✅'));
  };

  const toggleTeamTask = (teamId: string, taskId: string) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const updatedTasks = (t.teamTasks || []).map((task) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        );
        const completedCount = updatedTasks.filter((tk) => tk.completed).length;
        const progress =
          updatedTasks.length > 0
            ? Math.round((completedCount / updatedTasks.length) * 100)
            : t.weeklyProgress || 85;
        return {
          ...t,
          teamTasks: updatedTasks,
          weeklyProgress: progress,
        };
      })
    );
  };

  const completeTeamChallengeStep = (teamId: string) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? {
              ...t,
              teamStreak: t.teamStreak + 1,
              weeklyProgress: Math.min(100, (t.weeklyProgress || 80) + 5),
            }
          : t
      )
    );
    setUser((u) => ({ ...u, xp: u.xp + 40 }));
    triggerConfetti();
    showToast(t('Jamoa Challenge kunlik qadami bajarildi! +40 XP 🏆', 'Дневной шаг челленджа клуба выполнен! +40 XP 🏆', 'Club challenge step done for today! +40 XP 🏆'));
  };

  // --- CHAT & MESSAGING (Real-Time Cloud Firestore Canonical DM Rooms) ---
  const sendThreadMessage = (
    threadId: string,
    text: string,
    attachmentName?: string,
    extra?: Pick<ThreadMessage, 'kind' | 'checkInDate'>
  ) => {
    if (!text.trim() && !attachmentName) return;
    const myUid = user.uid || user.id;
    const canonicalRoomId = getDirectThreadId(myUid, threadId);
    const msg: ThreadMessage = {
      id: `tm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: myUid,
      authorName: user.name || 'Member',
      authorAvatar: user.avatar,
      text: text.trim() || `📎 Attachment: ${attachmentName}`,
      attachmentName,
      createdAt: new Date().toISOString(),
      read: true,
      ...extra,
    };
    const nextThread = [...(threadMessages[threadId] || []), msg];
    setThreadMessages((prev) => {
      const thread = [...(prev[threadId] || []), msg];
      return {
        ...prev,
        [threadId]: thread,
        [canonicalRoomId]: thread,
      };
    });
    // Check-in messages are already announced by the check-in push.
    const dmPartner =
      canonicalRoomId.startsWith('dm__') && extra?.kind !== 'checkin'
        ? canonicalRoomId.slice(4).split('__').find((id) => id !== myUid) || ''
        : '';
    sendChatMessageLive(canonicalRoomId, msg)
      .then(() => {
        if (dmPartner) notifyPartner('message', dmPartner, { messageId: msg.id });
        else if (canonicalRoomId.startsWith('grp__')) notifyGroup(canonicalRoomId, msg.id);
      })
      .catch(() => {
        syncThreadMessagesToFirestore(canonicalRoomId, nextThread);
      });
  };

  // --- CHAT LIST (Telegram-style inbox) ---
  // Rooms whose last message the list needs: partners' 1:1 chats, goal groups and teams the
  // user is in. Partner groups bring their own (see subscribeToPartnerGroups).
  const chatMyUid = user.uid || user.id;
  const memberGoalPosts = goalPosts.filter((post) => isUserPostMember(post));
  const memberTeams = teams.filter((tm) => joinedTeamIds.includes(tm.id));
  const metaRoomIdsKey = [
    ...partners.map((p) => getDirectThreadId(chatMyUid, p.id)),
    ...memberGoalPosts.map((post) => getGoalGroupThreadId(post.id)),
    ...memberTeams.map((tm) => tm.id),
  ]
    .filter((id) => id && id !== 'general')
    .sort()
    .join(',');
  const [roomMetas, setRoomMetas] = useState<Record<string, RoomMeta>>({});
  useEffect(() => {
    if (!isAuthenticated || isOffline || !metaRoomIdsKey) {
      setRoomMetas({});
      return;
    }
    return subscribeToRoomMetas(metaRoomIdsKey.split(','), setRoomMetas);
  }, [isAuthenticated, isOffline, metaRoomIdsKey]);

  const isUnread = (roomId: string, meta?: Pick<RoomMeta, 'lastAuthorId' | 'updatedAt'>) =>
    Boolean(
      meta?.updatedAt &&
        meta.lastAuthorId &&
        meta.lastAuthorId !== chatMyUid &&
        meta.lastAuthorId !== 'system' &&
        meta.updatedAt > (lastReadAt[roomId] || '')
    );

  const chatList: ChatListItem[] = useMemo(() => {
    const items: ChatListItem[] = [];
    const fromThread = (threadId: string, roomId: string) => {
      const meta = roomMetas[roomId];
      const local = threadMessages[threadId] || threadMessages[roomId] || [];
      const last = local[local.length - 1];
      // Use whichever is newer: the room document or messages already on the phone.
      if (last && (!meta?.updatedAt || last.createdAt > meta.updatedAt)) {
        return { lastMessage: last.text, lastAuthorId: last.authorId, updatedAt: last.createdAt };
      }
      return { lastMessage: meta?.lastMessage || '', lastAuthorId: meta?.lastAuthorId || '', updatedAt: meta?.updatedAt || '' };
    };
    for (const p of partners) {
      const roomId = getDirectThreadId(chatMyUid, p.id);
      const last = fromThread(p.id, roomId);
      items.push({ threadId: p.id, roomId, kind: 'dm', title: p.name, person: p, ...last, unread: isUnread(roomId, last) });
    }
    for (const g of partnerGroups) {
      const last = fromThread(g.roomId, g.roomId);
      items.push({
        threadId: g.roomId,
        roomId: g.roomId,
        kind: 'group',
        title: g.name,
        memberCount: g.memberIds.length,
        ...last,
        unread: isUnread(g.roomId, last),
      });
    }
    for (const post of memberGoalPosts) {
      const roomId = getGoalGroupThreadId(post.id);
      const last = fromThread(roomId, roomId);
      items.push({
        threadId: roomId,
        roomId,
        kind: 'goal',
        title: post.title,
        memberCount: (post.memberIds || []).length + 1,
        ...last,
        unread: isUnread(roomId, last),
      });
    }
    for (const tm of memberTeams) {
      const last = fromThread(tm.id, tm.id);
      items.push({ threadId: tm.id, roomId: tm.id, kind: 'team', title: tm.name, ...last, unread: isUnread(tm.id, last) });
    }
    // Newest conversation first; chats with no messages keep their order at the end.
    return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [partners, partnerGroups, memberGoalPosts, memberTeams, roomMetas, threadMessages, lastReadAt, chatMyUid]);
  const unreadChatCount = chatList.filter((c) => c.unread).length;

  const createPartnerGroup = async (name: string, memberIds: string[]): Promise<string> => {
    const members = memberIds.filter((id) => partners.some((p) => p.id === id));
    const cleanName = name.trim().slice(0, 60);
    if (!chatMyUid || !cleanName || members.length < 2) {
      throw new Error(t('Kamida 2 ta sherikni tanlang', 'Выберите хотя бы 2 партнёров', 'Pick at least 2 partners'));
    }
    const id = newPartnerGroupId();
    const memberNames: Record<string, string> = { [chatMyUid]: user.name || 'Member' };
    members.forEach((m) => {
      memberNames[m] = partners.find((p) => p.id === m)?.name || 'Member';
    });
    await createPartnerGroupLive({ id, name: cleanName, ownerId: chatMyUid, memberIds: [chatMyUid, ...members], memberNames });
    setActiveThreadId(id);
    return id;
  };

  const leavePartnerGroup = async (roomId: string) => {
    if (!roomId.startsWith('grp__') || !chatMyUid) return;
    const group = partnerGroups.find((g) => g.roomId === roomId);
    const sysMsg: ThreadMessage = {
      id: `sys-${Date.now()}`,
      authorId: 'system',
      isSystem: true,
      systemBy: chatMyUid,
      text: t(`${user.name || 'A’zo'} guruhdan chiqdi`, `${user.name || 'Участник'} покинул(а) группу`, `${user.name || 'A member'} left the group`),
      createdAt: new Date().toISOString(),
      read: true,
    };
    await sendChatMessageLive(roomId, sysMsg).catch(() => {});
    await leavePartnerGroupLive(roomId, chatMyUid);
    setActiveThreadId('');
    showToast(t(`«${group?.name || 'Guruh'}»dan chiqdingiz`, `Вы вышли из «${group?.name || 'группы'}»`, `You left «${group?.name || 'the group'}»`));
  };

  const deleteThreadMessage = (threadId: string, messageId: string) => {
    const myUid = user.uid || user.id;
    const canonicalRoomId = getDirectThreadId(myUid, threadId);
    deleteChatMessageLive(canonicalRoomId, messageId).catch(() => {});
    setThreadMessages((prev) => ({
      ...prev,
      [threadId]: (prev[threadId] || []).filter((m) => m.id !== messageId),
      [canonicalRoomId]: (prev[canonicalRoomId] || []).filter((m) => m.id !== messageId),
    }));
    showToast(t("Xabar o'chirildi", 'Сообщение удалено', 'Message deleted'));
  };

  const markThreadRead = (threadId: string) => {
    setThreadMessages((prev) => ({
      ...prev,
      [threadId]: (prev[threadId] || []).map((m) => ({ ...m, read: true })),
    }));
  };

  const toggleMuteThread = (threadId: string) => {
    setMutedThreadIds((prev) => {
      const muted = prev.includes(threadId);
      showToast(
        muted
          ? t('Suhbat ovozi yoqildi 🔔', 'Звук чата включён 🔔', 'Chat unmuted 🔔')
          : t('Suhbat ovozi o‘chirildi 🔕', 'Звук чата выключен 🔕', 'Chat muted 🔕')
      );
      return muted ? prev.filter((id) => id !== threadId) : [...prev, threadId];
    });
  };

  const toggleInterest = (interestId: string) => {
    setInterests((prev) =>
      prev.includes(interestId) ? prev.filter((i) => i !== interestId) : [...prev, interestId]
    );
  };

  // --- AI GOAL PLANNER ---
  const updateAIPlanSchedule = (slot: 'Morning' | 'Evening' | 'Flexible') => {
    const slotTimes =
      slot === 'Evening'
        ? ['07:00 PM', '08:00 PM', '09:00 PM']
        : slot === 'Flexible'
        ? ['10:00 AM', '03:00 PM', '08:30 PM']
        : ['08:30 AM', '10:30 AM', '08:00 PM'];

    setActiveAIPlan((prev) => ({
      ...prev,
      scheduleSlot: slot,
      routines: prev.routines.map((r, i) => ({
        ...r,
        time: slotTimes[i % slotTimes.length],
      })),
    }));
    const label =
      slot === 'Morning'
        ? t('ertalab', 'утро', 'morning')
        : slot === 'Evening'
        ? t('kechqurun', 'вечер', 'evening')
        : t('moslashuvchan', 'гибко', 'flexible');
    showToast(t(`AI Reja vaqti: ${label} ⏰`, `Время ИИ-плана: ${label} ⏰`, `AI plan time: ${label} ⏰`));
  };

  const toggleAIPlanPause = () => {
    setActiveAIPlan((prev) => {
      const nextPaused = !prev.paused;
      showToast(
        nextPaused
          ? t("AI Reja vaqtincha to'xtatildi ⏸", 'ИИ-план на паузе ⏸', 'AI plan paused ⏸')
          : t('AI Reja faollashtirildi ▶️', 'ИИ-план снова активен ▶️', 'AI plan resumed ▶️')
      );
      return { ...prev, paused: nextPaused };
    });
  };

  const updateAIRoutineItem = (routineId: string, updates: Partial<AIPlanRoutineItem>) => {
    setActiveAIPlan((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === routineId ? { ...r, ...updates } : r)),
    }));
    showToast(t('AI Reja qadami yangilandi', 'Шаг ИИ-плана обновлён', 'AI plan step updated'));
  };

  const deleteAIRoutineItem = (routineId: string) => {
    const deletedRoutine = activeAIPlan.routines.find((r) => r.id === routineId);
    setActiveAIPlan((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== routineId),
    }));
    showToast(
      t("AI qadam o'chirildi", 'Шаг ИИ-плана удален', 'AI milestone deleted'),
      deletedRoutine
        ? () => {
            setActiveAIPlan((prev) => ({
              ...prev,
              routines: [...prev.routines, deletedRoutine],
            }));
          }
        : undefined
    );
  };

  const toggleAIRoutineComplete = (routineId: string) => {
    const targetRoutine = activeAIPlan.routines.find((r) => r.id === routineId);
    const nextCompletedState = targetRoutine ? !targetRoutine.completed : true;
    const routineCategory: AIPlanRoutineItem['category'] =
      targetRoutine?.category || 'study';

    setActiveAIPlan((prev) => ({
      ...prev,
      routines: prev.routines.map((r) =>
        r.id === routineId ? { ...r, completed: nextCompletedState } : r
      ),
    }));

    // Synchronize XP & Goal Progress (Single Source of Truth)
    const xpDelta = nextCompletedState ? 25 : -25;
    setUser((u) => {
      const nextXp = Math.max(0, u.xp + xpDelta);
      const nextLevel = nextXp >= u.nextLevelXp ? u.level + 1 : u.level;
      return { ...u, xp: nextXp, level: nextLevel };
    });

    const targetGoalId =
      routineCategory === 'fitness'
        ? 'g-2'
        : routineCategory === 'growth'
        ? 'g-3'
        : 'g-1';
    const sessionDelta = nextCompletedState ? 1 : -1;
    setGoals((prevGoals) =>
      prevGoals.map((g) => {
        if (g.id !== targetGoalId) return g;
        const nextSessions = Math.max(
          0,
          Math.min(g.totalSessions, g.completedSessions + sessionDelta)
        );
        const nextProgress = Math.round((nextSessions / Math.max(1, g.totalSessions)) * 100);
        return {
          ...g,
          completedSessions: nextSessions,
          progress: nextProgress,
        };
      })
    );

    if (nextCompletedState) {
      showToast(t('Bosqich bajarildi! +25 XP', 'Этап выполнен! +25 XP', 'Milestone completed! +25 XP'));
    } else {
      showToast(t('Bosqich qayta ochildi', 'Этап снова открыт', 'Milestone reopened'));
    }
  };

  const saveAIPlanToGoals = (plan: AIGeneratedPlan) => {
    const newGoal: Goal = {
      id: `g-ai-${Date.now()}`,
      title: plan.goalTitle,
      icon: '✨',
      completedSessions: plan.routines.filter((r) => r.completed).length,
      totalSessions: plan.durationWeeks * 7,
      progress: Math.round(
        (plan.routines.filter((r) => r.completed).length / Math.max(1, plan.routines.length)) * 100
      ),
      category: "Ta'lim",
      period: 'weekly',
      isShared: true,
      milestones: plan.routines.map((r) => ({
        id: `ms-${r.id}`,
        title: `${r.title} (${r.duration})`,
        completed: Boolean(r.completed),
      })),
    };
    setGoals((prev) => [newGoal, ...prev]);
    track(AnalyticsEvent.FirstAiPlanGenerated, { goalTitle: plan.goalTitle });
    triggerConfetti();
    showToast(t("AI Reja Maqsadlar ro'yxatiga saqlandi! 🎯", 'ИИ-план сохранён в список целей! 🎯', 'AI plan saved to your goals! 🎯'));
  };

  const addTasksForToday = (items: { title: string; minutes: number }[]) => {
    const existing = new Set(tasks.filter((tk) => tk.date === today).map((tk) => tk.title));
    const fresh = items.filter((it) => !existing.has(it.title));
    if (fresh.length === 0) {
      showToast(t('Bu vazifalar bugun allaqachon bor', 'Эти задачи уже есть', 'Already on today’s list'));
      return;
    }
    const stamp = Date.now();
    setTasks((prev) => [
      ...fresh.map((it, i) => ({
        id: `task-${stamp}-${i}`,
        title: it.title,
        duration: `${it.minutes} min`,
        completed: false,
        priority: 'medium' as const,
        date: today,
        category: 'study' as const,
      })),
      ...prev,
    ]);
    showToast(t(`${fresh.length} ta vazifa qo'shildi`, `Добавлено задач: ${fresh.length}`, `${fresh.length} tasks added`));
  };

  const confirmAIPlanToTasks = (plan: AIGeneratedPlan) => {
    const newTasks: Task[] = plan.routines.map((r, index) => ({
      id: `ai-task-${Date.now()}-${index}`,
      title: r.title,
      duration: r.duration,
      time: r.time,
      priority: 'high',
      completed: Boolean(r.completed),
      date: today,
      category: r.category,
      isSharedWithPartner: true,
    }));
    setTasks((prev) => [...newTasks, ...prev]);
    track(AnalyticsEvent.FirstAiPlanGenerated, { goalTitle: plan.goalTitle });
    triggerConfetti();
    showToast(t("AI reja bugungi vazifalarga qo'shildi! ✅", 'ИИ-план добавлен в задачи на сегодня! ✅', 'AI plan added to today’s tasks! ✅'));
    setCurrentScreen('home');
  };

  // --- TODAY'S PROGRESS ---
  const todayTasks = tasks.filter((t) => t.date === today);
  const completedToday = todayTasks.filter((t) => t.completed).length;
  const totalToday = todayTasks.length || 1;
  const todayPercentage = Math.round((completedToday / totalToday) * 100);

  const todayProgress = {
    completed: completedToday,
    total: todayTasks.length,
    percentage: todayPercentage,
  };

  const updateUser = (updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));
    showToast(t('Profil yangilandi!', 'Профиль обновлён!', 'Profile updated!'));
  };

  // --- DAILY TASKS (Single Source of Truth: Synchronizes Tasks, Goals, XP & Analytics) ---
  const applyXpDelta = (u: UserProfile, delta: number): UserProfile => {
    const nextXp = Math.max(0, (u.xp || 0) + delta);
    const nextLevel = Math.floor(nextXp / 100) + 1;
    const nextLevelXp = nextLevel * 100;
    return { ...u, xp: nextXp, level: nextLevel, nextLevelXp };
  };

  const toggleTask = (id: string) => {
    const targetTask = tasks.find((tk) => tk.id === id);
    if (!targetTask) return;

    const xpReward = user.isPro ? 50 : 25;
    const nextState = !targetTask.completed;
    const xpDelta = nextState ? xpReward : -xpReward;
    const sessionDelta = nextState ? 1 : -1;
    const targetGoalId =
      targetTask.category === 'fitness'
        ? 'g-2'
        : targetTask.category === 'growth'
        ? 'g-3'
        : 'g-1';

    setTasks((prev) =>
      prev.map((tk) => (tk.id === id ? { ...tk, completed: nextState } : tk))
    );

    setUser((u) => applyXpDelta(u, xpDelta));

    setGoals((prevGoals) => {
      if (prevGoals.length === 0) return prevGoals;
      const targetIdx = prevGoals.findIndex((g) => g.id === targetGoalId);
      const idxToUpdate = targetIdx !== -1 ? targetIdx : 0;
      return prevGoals.map((g, i) => {
        if (i !== idxToUpdate) return g;
        const nextSessions = Math.max(
          0,
          Math.min(g.totalSessions, g.completedSessions + sessionDelta)
        );
        const nextProgress = Math.round(
          (nextSessions / Math.max(1, g.totalSessions)) * 100
        );
        return {
          ...g,
          completedSessions: nextSessions,
          progress: nextProgress,
        };
      });
    });

    setWeeklyAnalytics((wa) =>
      wa.map((dayItem, idx) =>
        idx === wa.length - 1
          ? {
              ...dayItem,
              tasksCompleted: Math.max(0, dayItem.tasksCompleted + sessionDelta),
              focusHours: Number(
                Math.max(0, dayItem.focusHours + sessionDelta * 0.5).toFixed(1)
              ),
              score: Math.min(100, Math.max(0, dayItem.score + sessionDelta * 3)),
            }
          : dayItem
      )
    );

    if (nextState) {
      track(AnalyticsEvent.FirstTaskCompleted, { taskId: id });
      triggerConfetti();
      showToast(
        t(
          `Vazifa bajarildi! +${xpReward} XP${user.isPro ? ' (2x PRO Bonus)' : ''}`,
          `Задача выполнена! +${xpReward} XP${user.isPro ? ' (2x PRO Бонус)' : ''}`,
          `Task completed! +${xpReward} XP${user.isPro ? ' (2x PRO Bonus)' : ''}`
        ),
        () => toggleTask(id)
      );
    } else {
      showToast(
        t('Vazifa qayta ochildi', 'Задача возвращена', 'Task marked as pending'),
        () => toggleTask(id)
      );
    }
  };

  const startTask = (id: string) => {
    const target = tasks.find((tk) => tk.id === id);
    setTasks((prev) =>
      prev.map((tk) => (tk.id === id ? { ...tk, started: true } : tk))
    );
    if (target) {
      openModal('focus-timer', target);
    } else {
      showToast(t('Fokus taymer boshlandi ⏱', 'Фокус-таймер запущен ⏱', 'Focus timer started ⏱'));
    }
  };

  const buyXpShopItem = (
    itemId: 'streak_freeze' | 'post_boost' | 'ai_credits' | 'profile_title' | 'pro_3days'
  ) => {
    const prices: Record<typeof itemId, number> = {
      streak_freeze: 100,
      ai_credits: 150,
      post_boost: 250,
      profile_title: 400,
      pro_3days: 1200,
    };
    const cost = prices[itemId];

    if (user.xp < cost) {
      showToast(
        t(
          `⚡ XP yetarli emas! Sizda ${user.xp} XP bor, bu uchun ${cost} XP kerak (vazifalar bajaring).`,
          `⚡ Недостаточно XP! У вас ${user.xp} XP, нужно ${cost} XP.`,
          `⚡ Not enough XP! You have ${user.xp} XP, need ${cost} XP.`
        )
      );
      return;
    }

    setUser((u) => ({ ...u, xp: Math.max(0, u.xp - cost) }));

    if (itemId === 'streak_freeze') {
      setStreakFreezes((prev) => {
        const next = prev + 1;
        return next;
      });
      triggerConfetti();
      showToast(
        t(
          '❄️ +1 Streak Freeze sotib olindi! Streak himoyalangan.',
          '❄️ +1 Заморозка стрика куплена!',
          '❄️ +1 Streak Freeze purchased!'
        )
      );
    } else if (itemId === 'post_boost') {
      if (goalPosts.length === 0) {
        showToast(
          t(
            '🚀 Boost saqlandi! Endi yangi maqsad e’lon qilsangiz, u avtomatik ⚡ TOPda chiqadi.',
            '🚀 Буст активирован для вашей следующей цели!',
            '🚀 Boost activated! Create a goal post to pin it to TOP.'
          )
        );
      } else {
        setGoalPosts((prev) =>
          prev.map((gp, idx) => {
            if (gp.authorId === user.id || idx === 0) {
              const boostedPost = { ...gp, boosted: true };
              syncGoalPostToFirestore(boostedPost);
              return boostedPost;
            }
            return gp;
          })
        );
        triggerConfetti();
        showToast(
          t(
            "🚀 Maqsad e'loningiz ⚡ TOP 1-o'ringa chiqarildi!",
            '🚀 Ваша цель поднята в ⚡ ТОП списка!',
            '🚀 Your goal post is now pinned to ⚡ TOP!'
          )
        );
      }
    } else if (itemId === 'ai_credits') {
      setAiBonusCredits((prev) => {
        const next = prev + 3;
        return next;
      });
      triggerConfetti();
      showToast(
        t(
          '🤖 +3 ta Qo‘shimcha AI Reja limiti ochildi!',
          '🤖 Открыто +3 дополнительных ИИ-плана!',
          '🤖 +3 Bonus AI Growth Plans unlocked!'
        )
      );
    } else if (itemId === 'profile_title') {
      const titles = ['🔥 Intizomli', '🎯 Top Achiever', '⚡ Legend'];
      const currentIdx = titles.indexOf(user.customTitle || '');
      const nextTitle = titles[(currentIdx + 1) % titles.length];
      setUser((u) => ({ ...u, customTitle: nextTitle }));
      setGoalPosts((prev) =>
        prev.map((gp) =>
          gp.authorId === user.id ? { ...gp, authorTitle: nextTitle } : gp
        )
      );
      triggerConfetti();
      showToast(
        t(
          `🎖️ "${nextTitle}" maxsus profil unvoni faollashtirildi!`,
          `🎖️ Особый титул профиля «${nextTitle}» активирован!`,
          `🎖️ "${nextTitle}" profile title unlocked & equipped!`
        )
      );
    } else if (itemId === 'pro_3days') {
      setUser((u) => ({
        ...u,
        isPro: true,
        customTitle: u.customTitle || '👑 PRO Member',
      }));
      setStreakFreezes((prev) => prev + 2);
      triggerConfetti();
      showToast(
        t(
          '👑 Tabriklaymiz! 3 kunlik Grow Mate PRO obunasi XP evaziga faollashtirildi!',
          '👑 Поздравляем! 3 дня Grow Mate PRO активированы за XP!',
          '👑 3-Day Grow Mate PRO Membership unlocked with XP!'
        )
      );
    }
  };

  const completeFocusSession = (taskId: string, minutes: number, proofNote?: string) => {
    const targetTask = tasks.find((tk) => tk.id === taskId);
    if (targetTask && !targetTask.completed) {
      toggleTask(taskId);
    }
    const bonusXp = Math.max(15, Math.round(minutes * 1.2));
    setUser((u) => {
      const nextXp = u.xp + bonusXp;
      const nextLevel = nextXp >= u.nextLevelXp ? u.level + 1 : u.level;
      return { ...u, xp: nextXp, level: nextLevel };
    });
    const hoursAdded = Number((minutes / 60).toFixed(1));
    setWeeklyAnalytics((wa) =>
      wa.map((dayItem, idx) =>
        idx === wa.length - 1
          ? {
              ...dayItem,
              focusHours: Number((dayItem.focusHours + Math.max(0.2, hoursAdded)).toFixed(1)),
              tasksCompleted: dayItem.tasksCompleted + 1,
            }
          : dayItem
      )
    );
    if (proofNote?.trim()) {
      const targetThread = activePartner?.id || selectedTeamId || 'general';
      sendThreadMessage(
        targetThread,
        `⏱️ [${minutes} daqiqa Fokus Sessiya yakunlandi] "${targetTask?.title || 'Vazifa'}" — ${proofNote.trim()}`
      );
    }
    triggerConfetti();
    showToast(
      t(
        `⏱️ ${minutes} daqiqalik Fokus sessiya yakunlandi! +${bonusXp} XP`,
        `⏱️ Фокус-сессия (${minutes} мин) завершена! +${bonusXp} XP`,
        `⏱️ ${minutes}m Focus session completed! +${bonusXp} XP`
      )
    );
    closeModal();
  };

  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      priority: 'medium',
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    track(AnalyticsEvent.FirstGoalCreated, { title: taskData.title });
    showToast(t("Yangi vazifa qo'shildi!", 'Новая задача добавлена!', 'New task added!'));
    closeModal();
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((tk) => (tk.id === id ? { ...tk, ...updates } : tk)));
    showToast(t('Vazifa yangilandi', 'Задача обновлена', 'Task updated'));
  };

  const moveTaskToToday = (id: string) => {
    const from = tasks.find((tk) => tk.id === id)?.date;
    if (!from) return;
    const setDate = (date: string) => setTasks((prev) => prev.map((tk) => (tk.id === id ? { ...tk, date } : tk)));
    setDate(today);
    showToast(t("Vazifa bugunga o'tkazildi", 'Задача перенесена на сегодня', 'Moved to today'), () => setDate(from));
  };

  const deleteTask = (id: string) => {
    const deletedTask = tasks.find((tk) => tk.id === id);
    setTasks((prev) => prev.filter((tk) => tk.id !== id));
    showToast(
      t("Vazifa o'chirildi", 'Задача удалена', 'Task deleted'),
      deletedTask
        ? () => {
            setTasks((prev) => [deletedTask, ...prev]);
          }
        : undefined
    );
  };

  // --- PROJECTS ---
  const addProject = ({
    title,
    description,
    icon,
    color,
    isShared = true,
  }: {
    title: string;
    description: string;
    icon: string;
    color: string;
    isShared?: boolean;
  }) => {
    const newProj: Project = {
      id: `p-${Date.now()}`,
      title,
      description,
      icon,
      color,
      completedTasks: 0,
      totalTasks: 5,
      progress: 0,
      isShared,
    };
    setProjects((prev) => [newProj, ...prev]);
    showToast(t('Loyiha yaratildi!', 'Проект создан!', 'Project created!'));
    closeModal();
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    showToast(t('Loyiha yangilandi', 'Проект обновлён', 'Project updated'));
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    showToast(t("Loyiha o'chirildi", 'Проект удалён', 'Project deleted'));
    closeModal();
  };

  // --- GOALS & MILESTONES ---
  const addGoal = ({
    title,
    icon,
    totalSessions,
    category,
    period,
    isShared = false,
  }: {
    title: string;
    icon: string;
    totalSessions: number;
    category: string;
    period: 'daily' | 'weekly' | 'monthly';
    isShared?: boolean;
  }) => {
    const newGoal: Goal = {
      id: `g-${Date.now()}`,
      title,
      icon,
      completedSessions: 0,
      totalSessions: Math.max(1, totalSessions),
      progress: 0,
      category,
      period,
      paused: false,
      isShared,
      milestones: [],
    };
    setGoals((prev) => [newGoal, ...prev]);
    track(AnalyticsEvent.FirstGoalCreated, { title });
    if (isShared) track(AnalyticsEvent.FirstSharedGoalCreated, { title });
    showToast(t("Yangi maqsad qo'shildi! 🎯", 'Новая цель добавлена! 🎯', 'New goal added! 🎯'));
    closeModal();
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
    showToast(t('Maqsad yangilandi', 'Цель обновлена', 'Goal updated'));
  };

  const deleteGoal = (id: string) => {
    const deletedGoal = goals.find((g) => g.id === id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    showToast(
      t("Maqsad o'chirildi", 'Цель удалена', 'Goal deleted'),
      deletedGoal
        ? () => {
            setGoals((prev) => [deletedGoal, ...prev]);
          }
        : undefined
    );
  };

  const togglePauseGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const nextPaused = !g.paused;
        showToast(
          nextPaused
            ? t("Maqsad vaqtincha to'xtatildi ⏸", 'Цель на паузе ⏸', 'Goal paused ⏸')
            : t('Maqsad davom ettirildi ▶️', 'Цель снова активна ▶️', 'Goal resumed ▶️')
        );
        return { ...g, paused: nextPaused };
      })
    );
  };

  const updateGoalProgress = (id: string, delta: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === id) {
          const newSessions = Math.min(Math.max(0, g.completedSessions + delta), g.totalSessions);
          const progress = Math.round((newSessions / g.totalSessions) * 100);
          if (delta > 0 && newSessions > g.completedSessions) {
            setUser((u) => ({ ...u, xp: u.xp + 20 }));
            showToast(t(`"${g.title}" progressi: ${progress}% (+20 XP)`, `Прогресс «${g.title}»: ${progress}% (+20 XP)`, `"${g.title}" progress: ${progress}% (+20 XP)`));
          }
          return { ...g, completedSessions: newSessions, progress };
        }
        return g;
      })
    );
  };

  const addGoalMilestone = (goalId: string, title: string) => {
    if (!title.trim()) return;
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...(g.milestones || []),
                { id: `ms-${Date.now()}`, title: title.trim(), completed: false },
              ],
            }
          : g
      )
    );
    showToast(t("Bosqich qo'shildi", 'Этап добавлен', 'Milestone added'));
  };

  const toggleGoalMilestone = (goalId: string, milestoneId: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = (g.milestones || []).map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const doneCount = milestones.filter((m) => m.completed).length;
        const progress =
          milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : g.progress;
        return { ...g, milestones, progress };
      })
    );
  };

  const deleteGoalMilestone = (goalId: string, milestoneId: string) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? { ...g, milestones: (g.milestones || []).filter((m) => m.id !== milestoneId) }
          : g
      )
    );
  };

  // --- CALENDAR & EVENTS ---
  const addCalendarEvent = (eventData: Omit<CalendarEvent, 'id'>) => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: `ev-${Date.now()}`,
    };
    setCalendarEvents((prev) => [...prev, newEvent]);
    showToast(t('Rejaga tadbir qo‘shildi 📅', 'Событие добавлено в план 📅', 'Event added to your plan 📅'));
    closeModal();
  };

  const deleteCalendarEvent = (id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
    showToast(t("Tadbir o'chirildi", 'Событие удалено', 'Event deleted'));
  };

  const toggleCalendarEvent = (id: string) => {
    setCalendarEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e))
    );
  };

  const toggleJoinCommunity = (id: string) => {
    setCommunities((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextJoined = !c.isJoined;
        showToast(
          nextJoined
            ? t(`${c.name} hamjamiyatiga qo'shildingiz!`, `Вы вступили в «${c.name}»!`, `You joined ${c.name}!`)
            : t(`${c.name}dan chiqdingiz`, `Вы вышли из «${c.name}»`, `You left ${c.name}`)
        );
        return { ...c, isJoined: nextJoined };
      })
    );
  };

  const addCommunity = ({
    name,
    description,
    icon,
  }: {
    name: string;
    description: string;
    icon: string;
  }) => {
    const newComm: CommunityGroup = {
      id: `comm-${Date.now()}`,
      name,
      description,
      icon,
      members: "1 a'zo",
      rawMembers: 1,
      isJoined: true,
      avatars: [user.avatar],
      trending: true,
    };
    setCommunities((prev) => [newComm, ...prev]);
    closeModal();
  };

  // --- ACHIEVEMENTS & BADGES ---
  const claimBadgeReward = (badgeId: string) => {
    const target = badges.find((b) => b.id === badgeId);
    if (!target) return;
    if (!target.isUnlocked) {
      showToast(t('Bu yutuq hali ochilmagan. Vazifalarni bajarishda davom eting!', 'Это достижение ещё не открыто. Продолжайте выполнять задачи!', 'This achievement is still locked. Keep doing your tasks!'));
      return;
    }
    if (target.isClaimed) {
      showToast(t('Bu mukofot allaqachon olingan ✓', 'Эта награда уже получена ✓', 'You already claimed this reward ✓'));
      return;
    }
    setBadges((prev) =>
      prev.map((b) => (b.id === badgeId ? { ...b, isClaimed: true } : b))
    );
    setUser((u) => {
      const nextXp = u.xp + target.xpReward;
      const nextLevel = nextXp >= u.nextLevelXp ? u.level + 1 : u.level;
      return { ...u, xp: nextXp, level: nextLevel };
    });
    triggerConfetti();
    showToast(t(`+${target.xpReward} XP mukofot qabul qilindi! 🏆`, `Награда получена: +${target.xpReward} XP! 🏆`, `Reward claimed: +${target.xpReward} XP! 🏆`));
    closeModal();
  };

  const clearChat = () => {
    setChatMessages(initialChatMessages);
    showToast(t('AI suhbat tarixi tozalandi', 'История чата с ИИ очищена', 'AI chat history cleared'));
  };

  // --- NOTIFICATIONS ---
  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast(t("Barcha bildirishnomalar o'qildi", 'Все уведомления прочитаны', 'All notifications marked as read'));
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    showToast(t("Bildirishnoma o'chirildi", 'Уведомление удалено', 'Notification deleted'));
  };

  const openNotification = (item: NotificationItem) => {
    markNotificationRead(item.id);
    closeModal();
    if (item.targetScreen) {
      setCurrentScreen(item.targetScreen);
    } else if (item.type === 'match') {
      setCurrentScreen('discover');
    } else if (item.type === 'community') {
      setCurrentScreen('teams');
    } else if (item.type === 'streak') {
      setCurrentScreen('profile');
    } else if (item.type === 'tip') {
      setCurrentScreen('ai');
    }
  };

  const updateNotificationSettings = (updates: Partial<NotificationSettings>) => {
    setNotificationSettings((prev) => ({ ...prev, ...updates }));
    showToast(t('Bildirishnoma sozlamalari saqlandi!', 'Настройки уведомлений сохранены!', 'Notification settings saved!'));
  };

  // --- SUBSCRIPTION & PAYMENTS ---
  const selectSubscriptionPlan = (planId: 'free' | 'monthly' | 'annual') => {
    if (planId === 'free') {
      setSubscription((prev) => ({
        ...prev,
        planId: 'free',
        status: 'active',
      }));
      setUser((u) => ({ ...u, isPro: false }));
      showToast(t("Bepul (Free) tarifga o'tildi", 'Вы перешли на бесплатный тариф', 'Switched to the free plan'));
      return;
    }

    // Never simulate a fake card charge when payment credentials aren't configured
    setSubscription((prev) => ({
      ...prev,
      planId,
      status: prev.paymentConfigured ? 'active' : 'requires_payment_config',
    }));
    showToast(
      t("To'lov hali ulanmagan. Tarif tanlovingiz saqlandi.", 'Оплата пока не подключена. Выбор тарифа сохранён.', 'Payments are not available yet. Your plan choice is saved.')
    );
  };

  const cancelSubscription = () => {
    setSubscription((prev) => ({
      ...prev,
      status: 'cancelled',
    }));
    showToast(t('Obuna bekor qilindi. Joriy davr yakunigacha amal qiladi.', 'Подписка отменена. Она действует до конца текущего периода.', 'Subscription cancelled. It stays active until the end of the current period.'));
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        setCurrentScreen,
        previousScreen,
        navigateBack,
        isAuthenticated,
        loginWithGoogle,
        startTelegramLogin,
        pollTelegramLogin,
        confirmTelegramOtp,
        logout,
        deleteAccount,
        user,
        updateUser,
        people,
        partners,
        activePartner,
        setActivePartnerId,
        connectionStates,
        sendConnectionRequest,
        openInvite,
        acceptConnectionRequest,
        rejectConnectionRequest,
        cancelConnectionRequest,
        endPartnership,
        refreshRecommendations,
        schedulePartnerCheckIn,
        incomingRequests,
        blockedUserIds,
        blockUser,
        unblockUser,
        reportUser,
        matchPreferences,
        updateMatchPreferences,
        sharingPermissions,
        updateSharingPermissions,
        goalPosts,
        editingGoalPost,
        setEditingGoalPost,
        addGoalPost,
        updateGoalPost,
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
        teams,
        joinedTeamIds,
        toggleJoinTeam,
        createTeam,
        updateTeam,
        deleteTeam,
        inviteTeamMember,
        acceptTeamInvitation,
        rejectTeamInvitation,
        removeTeamMember,
        changeTeamMemberRole,
        addTeamTask,
        toggleTeamTask,
        completeTeamChallengeStep,
        selectedTeamId,
        setSelectedTeamId,
        threadMessages,
        activeThreadId,
        setActiveThreadId,
        chatList,
        unreadChatCount,
        markRoomRead,
        partnerGroups,
        createPartnerGroup,
        leavePartnerGroup,
        sendThreadMessage,
        deleteThreadMessage,
        markThreadRead,
        mutedThreadIds,
        toggleMuteThread,
        interests,
        toggleInterest,
        today,
        myCheckIns,
        partnerCheckIns,
        partnerCheckInsOf,
        partnerTrustOf,
        sharedStreakWith,
        todayCheckIn,
        checkedInToday,
        isPartnerConnected,
        trust,
        partnerTrust,
        personalStreak,
        sharedStreak,
        submitCheckIn,
        verifyPartnerCheckIn,
        saveGrowthProfile,
        challenges,
        activeAIPlan,
        setActiveAIPlan,
        updateAIPlanSchedule,
        toggleAIPlanPause,
        updateAIRoutineItem,
        deleteAIRoutineItem,
        toggleAIRoutineComplete,
        saveAIPlanToGoals,
        confirmAIPlanToTasks,
        addTasksForToday,
        isOffline,
        setIsOffline,
        isCloudConnected,
        needsGoalSetup,
        accountLoading,
        completeGoalSetup,
        skipGoalSetup,
        tasks,
        toggleTask,
        startTask,
        addTask,
        updateTask,
        deleteTask,
        moveTaskToToday,
        projects,
        addProject,
        updateProject,
        deleteProject,
        goals,
        addGoal,
        updateGoal,
        deleteGoal,
        togglePauseGoal,
        updateGoalProgress,
        addGoalMilestone,
        toggleGoalMilestone,
        deleteGoalMilestone,
        calendarEvents,
        addCalendarEvent,
        deleteCalendarEvent,
        toggleCalendarEvent,
        selectedDate,
        setSelectedDate,
        communities,
        toggleJoinCommunity,
        addCommunity,
        friends,
        badges,
        selectedBadge,
        setSelectedBadge,
        claimBadgeReward,
        weeklyAnalytics,
        chatMessages,
        clearChat,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        openNotification,
        notificationSettings,
        updateNotificationSettings,
        subscription,
        selectSubscriptionPlan,
        cancelSubscription,
        activeModal,
        modalPayload,
        openModal,
        closeModal,
        todayProgress,
        triggerConfetti,
        toastMessage,
        showToast,
        canUndo,
        triggerUndo,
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
        activateStreakFreeze: () => buyXpShopItem('streak_freeze'),
        aiBonusCredits,
        buyXpShopItem,
        completeFocusSession,
        leaderboardUsers,
        wallpaper,
        setWallpaper,
        themeMode,
        themePreference,
        setThemePreference,
        toggleThemeMode,
        isDynamicIslandExpanded,
        setIsDynamicIslandExpanded,
        toggleDynamicIsland,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
