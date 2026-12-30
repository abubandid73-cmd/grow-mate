import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import { SITE_URL } from '../services/inviteCode';
import { STORAGE_KEY, forgetAccount, loadAccount, loadPhone, moveOldData, saveAccount } from '../services/accountStorage';
import { AccountData } from '../services/accountMerge';
import { useAccountSync } from './useAccountSync';
import type { CelebrationEvent } from '../components/common/Celebration';
import { ReferralStatus, isHigher, loadReferralStatus, rememberReferral, sendReferral, tierFrom } from '../services/referral';
import { inviteOwner, listenForInviteLinks, pendingInvite } from '../services/invite';
import { disablePush, enablePush, notifyGroup, notifyPartner, setReminderPrefs } from '../services/push';
import {
  ScreenType,
  UserProfile,
  MatchPreferences,
  NotificationSettings,
  SharingPermissions,
  SubscriptionState,
  Tier,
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
  Team,
  ThreadMessage,
  ChatListItem,
  AIGeneratedPlan,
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
  signInWithGoogle,
  startTelegramAuth,
  openTelegramDeepLink,
  checkTelegramAuthStatus,
  verifyTelegramOtp,
  signOut,
  subscribeToAuthChanges,
  deleteAccountOnServer,
  syncUserProfileToFirestore,
  deleteGoalPostFromFirestore,
  deleteTeamFromFirestore,
  syncThreadMessagesToFirestore,
  savedSessionUid,
} from '../services/auth';
import {
  getDirectThreadId,
  getGoalGroupThreadId,
  getConnectionRequestId,
  subscribeToGoalPosts,
  upsertGoalPostLive,
  saveGoalPost,
  removeGoalPostLive,
  subscribeToTeams,
  saveTeam,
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
  subscribeToCheckIns,
  saveCheckInLive,
  verifyCheckInLive,
  clearCheckInVerification,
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
  trustGain,
  streak,
  toDateKey,
  TrustSummary,
} from '../services/growth';
import { track, trackAppOpen, AnalyticsEvent, enableAnalytics, flushAnalytics } from '../services/analytics';

interface AppContextType {
  currentScreen: ScreenType;
  setCurrentScreen: (screen: ScreenType) => void;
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
  connectionStates: Record<string, 'none' | 'pending' | 'connected'>;
  /** `known` is for someone who is not in `people` yet (an invite link). */
  sendConnectionRequest: (personId: string, known?: Person) => void;
  /** Opens the invitation behind a code, now or after sign-in and the goal quiz. */
  openInvite: (code: string) => void;
  acceptConnectionRequest: (personId: string) => void;
  cancelConnectionRequest: (personId: string) => void;
  endPartnership: (personId: string) => void;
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

  goalPosts: GoalPost[];
  editingGoalPost: GoalPost | null;
  setEditingGoalPost: (post: GoalPost | null) => void;
  /** Both resolve to false when the server did not take the post; the form then stays open.
   *  Pass the same `id` when trying again, so a slow first try cannot make a second post. */
  addGoalPost: (post: Omit<GoalPost, 'id' | 'authorId' | 'createdAt' | 'memberIds'>, id?: string) => Promise<boolean>;
  updateGoalPost: (id: string, updates: Partial<GoalPost>) => Promise<boolean>;
  deleteGoalPost: (id: string) => void;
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
  toggleJoinTeam: (teamId: string) => Promise<void>;
  /** False: the server does not have it. The same `id` can then be sent again. */
  createTeam: (data: {
    name: string;
    goal: string;
    categoryId: string;
    format: 'online' | 'offline' | 'hybrid';
    location: string;
    capacity: number;
  }, id?: string) => Promise<boolean>;
  updateTeam: (teamId: string, updates: Partial<Team>) => Promise<boolean>;
  deleteTeam: (teamId: string) => void;
  inviteTeamMember: (teamId: string, personId: string) => Promise<void>;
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
  chatList: ChatListItem[];
  unreadChatCount: number;
  markRoomRead: (roomId: string) => void;
  partnerGroups: PartnerGroup[];
  /** Makes a group of the user and 2+ partners and opens it; resolves to its room id. */
  createPartnerGroup: (name: string, memberIds: string[]) => Promise<string>;
  leavePartnerGroup: (roomId: string) => Promise<void>;

  interests: string[];

  today: string;
  myCheckIns: CheckIn[];
  partnerCheckIns: CheckIn[];
  partnerCheckInsOf: (uid: string) => CheckIn[];
  partnerTrustOf: (uid: string) => TrustSummary | null;
  sharedStreakWith: (uid: string) => number;
  todayCheckIn: CheckIn | undefined;
  isPartnerConnected: boolean;
  trust: TrustSummary;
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
  addTasksForToday: (items: { title: string; minutes: number }[]) => void;

  isOffline: boolean;
  setIsOffline: (val: boolean) => void;

  needsGoalSetup: boolean;
  accountLoading: boolean;
  /** Friends invited so far and PRO; null until the server has answered. */
  referral: ReferralStatus | null;
  /** This account's tier: free, PRO or ULTRA. */
  tier: Tier;

  tasks: Task[];
  toggleTask: (id: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  moveTaskToToday: (id: string) => void;

  projects: Project[];

  goals: Goal[];


  communities: CommunityGroup[];
  friends: Friend[];

  badges: AchievementBadge[];

  weeklyAnalytics: DailyAnalytics[];

  chatMessages: ChatMessage[];

  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  openNotification: (item: NotificationItem) => void;
  notificationSettings: NotificationSettings;
  updateNotificationSettings: (updates: Partial<NotificationSettings>) => void;

  subscription: SubscriptionState;

  activeModal: string | null;
  modalPayload: any;
  openModal: (modalName: string, payload?: any) => void;
  closeModal: () => void;


  /** The moment on the screen now (Celebration.tsx); more may wait behind it. */
  celebration: CelebrationEvent | null;
  endCelebration: () => void;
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
  aiBonusCredits: number;

  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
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
    tier: u.tier,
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

  // One app_open a day, also when the app comes back from the background on a new day.
  useEffect(() => {
    trackAppOpen();
    const onVisible = () => {
      if (document.visibilityState === 'visible') trackAppOpen();
      else void flushAnalytics();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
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
  // The club's own list decides: someone a partner added is in it without doing anything on their phone.
  const joinedTeamIds = useMemo(() => teams.filter((tm) => tm.memberIds.includes(user.id)).map((tm) => tm.id), [teams, user.id]);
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
  const [communities] = useState<CommunityGroup[]>(() =>
    loadJson('communities', initialCommunities)
  );
  const [friends] = useState<Friend[]>(initialFriends);
  const [badges, setBadges] = useState<AchievementBadge[]>(() =>
    loadJson('badges', initialBadges)
  );
  const [weeklyAnalytics, setWeeklyAnalytics] = useState<DailyAnalytics[]>(() =>
    loadJson('weeklyAnalytics', initialWeeklyAnalytics)
  );
  const [chatMessages] = useState<ChatMessage[]>(() =>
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
      ?.setAttribute('content', themeMode === 'dark' ? '#12161d' : '#f3f5f4');
  }, [themeMode]);
  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
    try {
      localStorage.setItem(`${STORAGE_KEY}_themePreference`, JSON.stringify(pref));
    } catch {
      // ignore storage errors
    }
  };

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
      showToast(t('Amal bekor qilindi', 'Действие отменено', 'Action undone'));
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

  const [celebrations, setCelebrations] = useState<CelebrationEvent[]>([]);
  const celebrate = (event: CelebrationEvent) => setCelebrations((prev) => [...prev, event]);
  const endCelebration = () => setCelebrations((prev) => prev.slice(1));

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
          `Xush kelibsiz, ${fbUser.name}!`,
          `Добро пожаловать, ${fbUser.name}!`,
          `Welcome to Grow Mate, ${fbUser.name}!`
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
    track(AnalyticsEvent.SignUpCompleted, { provider: fbUser.authProvider });
    try {
      const done = localStorage.getItem(`${STORAGE_KEY}_growth_setup_${fbUser.uid}`);
      setNeedsGoalSetup(done !== 'done');
    } catch {
      setNeedsGoalSetup(true);
    }
    triggerConfetti();
    showToast(
      t(
        `Xush kelibsiz, ${fbUser.name}!`,
        `Добро пожаловать, ${fbUser.name}!`,
        `Welcome to Grow Mate, ${fbUser.name}!`
      )
    );
    setCurrentScreen('home');
    closeModal();
  };

  const loginWithGoogle = async () => {
    const fbUser = await signInWithGoogle();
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
    track(AnalyticsEvent.GoalSetupDone);
    setNeedsGoalSetup(false);
    try {
      localStorage.setItem(`${STORAGE_KEY}_growth_setup_${uid}`, 'done');
    } catch {}
  };

  // The goal came back from the server: nothing to ask.
  useEffect(() => {
    if (isAuthenticated && accountReady && needsGoalSetup && user.growth) markGoalSetupDone(accountUid);
  }, [isAuthenticated, accountReady, needsGoalSetup, user.growth]);

  const logout = () => {
    // While still signed in (rules need the auth): save what is not saved yet, but do not wait long,
    // and drop this phone's push token.
    Promise.race([accountSync.flush(), new Promise<void>((done) => window.setTimeout(done, 2500))])
      .then(disablePush)
      .catch(() => {})
      .finally(() => signOut().catch(() => {}));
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

  const reminderOn = notificationSettings.dailyReminder !== false;
  const reminderTime = reminderTimeOf(notificationSettings);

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
  // Only a check-in just sent here is celebrated: the score also moves while old ones are loading.
  const trustBefore = useRef<number | null>(null);
  useEffect(() => {
    const from = trustBefore.current;
    if (from === null || trust.score <= from) return;
    trustBefore.current = null;
    celebrate({ kind: 'trust', from, to: trust.score });
  }, [trust.score]);
  const myDates = useMemo(() => onTimeDates(myCheckIns), [myCheckIns]);
  const personalStreak = streak(today, myDates);

  const partnerCheckInsOf = (uid: string): CheckIn[] => partnerCheckInsByUid[uid] || EMPTY_CHECKINS;
  const partnerTrustOf = (uid: string): TrustSummary | null => {
    const p = partners.find((x) => x.id === uid);
    return p?.growth ? computeTrust(partnerCheckInsOf(uid), p.growth, today) : null;
  };
  const sharedStreakWith = (uid: string): number =>
    partners.some((p) => p.id === uid) ? streak(today, myDates, onTimeDates(partnerCheckInsOf(uid))) : personalStreak;

  const sharedStreak = useMemo(
    () => (partnerUid ? sharedStreakWith(partnerUid) : personalStreak),
    [partnerUid, partnerCheckIns, myDates, today, personalStreak]
  );
  const todayCheckIn = myCheckIns.find((c) => c.date === today);

  // The evening reminder is an alarm on this phone: set again whenever what it should say changes.
  const partnerDoneToday = partnerUid && partnerCheckIns.some((c) => c.date === today) ? (activePartner.name || '').split(' ')[0] : '';
  useEffect(() => {
    if (!isAuthenticated) return;
    setReminderPrefs({
      on: reminderOn,
      time: reminderTime,
      lang: language,
      checkedInToday: Boolean(todayCheckIn),
      partnerDone: partnerDoneToday,
      onStreak: personalStreak > 0,
    });
  }, [isAuthenticated, reminderOn, reminderTime, language, Boolean(todayCheckIn), partnerDoneToday, personalStreak > 0, today]);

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
          icon: 'target',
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
    trustBefore.current = trust.score;
    window.setTimeout(() => (trustBefore.current = null), 10_000);
    const checkIn = {
      uid: myUidForGrowth,
      date: today,
      items: input.items,
      plannedCount: input.plannedCount,
      proofType: input.proofType,
      proofUrl,
      mood: input.mood,
    };
    // Firestore shows the check-in here at once but confirms it only when the server has it. On a bad
    // connection that can take long, and a closed app would lose it: it waits on the phone until then.
    saveAccount(accountUid, 'checkInOutbox', { checkIn, isFirstToday });
    const saved = saveCheckInLive(checkIn, isFirstToday).then(() => {
      // Only this one: a later check-in may be waiting in its place by now.
      if (JSON.stringify(loadAccount<{ checkIn: unknown } | null>(accountUid, 'checkInOutbox', null)?.checkIn) === JSON.stringify(checkIn)) {
        saveAccount(accountUid, 'checkInOutbox', null);
      }
    });
    if (todayCheckIn?.verifiedBy && (input.proofFile || input.proofType !== todayCheckIn.proofType)) {
      saved.then(() => clearCheckInVerification(myUidForGrowth, today)).catch(() => {});
    }
    // A refusal after the wait below is not shown here: the check-in stays in the outbox and is tried again.
    saved.catch((err) => console.warn('[checkin] not saved yet', err));
    const inTime = await Promise.race([saved.then(() => true), new Promise<false>((ok) => window.setTimeout(() => ok(false), 4000))]);

    const gain = trustGain(input.proofType, Boolean(todayCheckIn && todayCheckIn.proofType !== 'none'), trust.score);
    track(AnalyticsEvent.CheckInDone, { proof: input.proofType, first: isFirstToday });
    // Every partner gets the check-in in their own chat.
    const summary = input.items.map((it) => it.title).join(', ');
    for (const p of partners) {
      notifyPartner('checkin', p.id, { date: today });
      sendThreadMessage(p.id, `Check-in: ${summary}`, undefined, {
        kind: 'checkin',
        checkInDate: today,
      });
    }
    // With proof the trust score has its own moment instead.
    if (trustBefore.current !== null) triggerConfetti();
    showToast(
      !inTime
        ? t(
            'Internet sekin: check-in telefonda turibdi, internet kelishi bilan yuboriladi',
            'Интернет медленный: чек-ин сохранён на телефоне и уйдёт, как только появится связь',
            'Slow connection: the check-in is kept on your phone and goes out as soon as you are online'
          )
        : !isFirstToday
        ? t('Check-in yangilandi', 'Чек-ин обновлён', 'Check-in updated')
        : gain
        ? t(`Check-in yuborildi! Ishonch +${gain}`, `Чек-ин отправлен! Доверие +${gain}`, `Check-in sent! Trust +${gain}`)
        : t('Check-in yuborildi!', 'Чек-ин отправлен!', 'Check-in sent!')
    );
  };

  // A check-in the server never confirmed (the app was closed on a bad connection) is sent again.
  useEffect(() => {
    if (!isAuthenticated || !accountReady || isOffline || !myUidForGrowth) return;
    const waiting = loadAccount<{ checkIn: Parameters<typeof saveCheckInLive>[0]; isFirstToday: boolean } | null>(accountUid, 'checkInOutbox', null);
    if (!waiting || waiting.checkIn.uid !== myUidForGrowth) return;
    // As new if the server has none; if it has, the rules keep its creation time and only the rest is updated.
    saveCheckInLive(waiting.checkIn, true)
      .catch(() => saveCheckInLive(waiting.checkIn, false))
      .then(() => saveAccount(accountUid, 'checkInOutbox', null))
      .catch((err) => console.warn('[checkin] still not sent', err));
  }, [isAuthenticated, accountReady, isOffline, myUidForGrowth]);

  const verifyPartnerCheckIn = async (date: string, ownerUid: string = partnerUid) => {
    if (!ownerUid || !myUidForGrowth || !partners.some((p) => p.id === ownerUid)) return;
    await verifyCheckInLive(ownerUid, date, myUidForGrowth);
    showToast(t('Isbot tasdiqlandi', 'Подтверждено', 'Proof verified'));
  };

  // --- PRO AND ULTRA FOR INVITED FRIENDS ---
  const tier = tierFrom(user);
  const [referral, setReferral] = useState<ReferralStatus | null>(null);
  const refreshReferral = () => {
    loadReferralStatus()
      .then(setReferral)
      .catch(() => {}); // Offline: what was shown before stays.
  };
  // Usage events go to our server while signed in and online (src/services/analytics.ts).
  useEffect(() => {
    enableAnalytics(isAuthenticated && !isOffline, language);
  }, [isAuthenticated, isOffline, language]);

  useEffect(() => {
    if (!isAuthenticated || !accountReady || isOffline) return;
    refreshReferral();
    const onBack = () => {
      if (!document.hidden) refreshReferral();
    };
    document.addEventListener('visibilitychange', onBack);
    return () => document.removeEventListener('visibilitychange', onBack);
  }, [isAuthenticated, accountReady, isOffline]);
  useEffect(() => {
    if (activeModal === 'pro' || activeModal === 'invite-friend') refreshReferral();
  }, [activeModal]);
  // A friend came since the last look. Before the tier below, so "3/3" is seen first, then PRO.
  useEffect(() => {
    if (!referral) return;
    const seen = loadAccount<number | null>(accountUid, 'friendsSeen', null);
    if (seen !== referral.count) saveAccount(accountUid, 'friendsSeen', referral.count);
    // The first look on this phone only remembers the number.
    if (seen === null || referral.count <= seen) return;
    const goal = seen < referral.needed ? 'PRO' : seen < referral.ultraNeeded ? 'ULTRA' : null;
    const needed = goal === 'ULTRA' ? referral.ultraNeeded : referral.needed;
    celebrate({ kind: 'friend', from: seen, to: goal ? Math.min(referral.count, needed) : referral.count, needed, goal });
  }, [referral]);
  useEffect(() => {
    const opened = referral?.tier;
    // Only ever up: what was opened stays open.
    if (!opened || opened === 'free' || !isHigher(opened, tier)) return;
    setUser((prev) => ({ ...prev, isPro: true, tier: opened }));
    celebrate({ kind: 'tier', tier: opened, perDay: referral!.aiPerDay[opened] });
  }, [referral?.tier, tier]);
  // The code this person came with, when the server has not heard of it yet.
  useEffect(() => {
    if (!isAuthenticated || needsGoalSetup || isOffline) return;
    sendReferral(accountUid).catch(() => {});
  }, [isAuthenticated, needsGoalSetup, isOffline]);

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
        rememberReferral(accountUid, inviteCode);
        sendReferral(accountUid).catch(() => {});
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
    track(AnalyticsEvent.ConnectionRequestSent, { source: 'person' });
    pushNotification(
      t('So‘rov yuborildi', 'Запрос отправлен', 'Request sent'),
      t(
        `${person?.name || 'Sherigingiz'}ga sheriklik so'rovi yubordingiz. Javobini shu yerda ko'rasiz.`,
        `Вы отправили запрос ${person?.name || 'партнёру'}. Ответ появится здесь.`,
        `You sent a partner request to ${person?.name || 'a partner'}. Their answer will show up here.`
      ),
      'match',
      'matches'
    );
    showToast(t(`So'rov yuborildi: ${person?.name || 'Sherigingiz'}`, `Запрос отправлен: ${person?.name || 'партнёр'}`, `Request sent: ${person?.name || 'your partner'}`));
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
    track(AnalyticsEvent.PartnerConnected);
    celebrate({ kind: 'partner', id: personId, name: person?.name || t('Sherigingiz', 'Ваш партнёр', 'Your partner') });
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

  const seenGoalJoinRequestsRef = useRef<Set<string>>(new Set());
  const initialPostsLoadedRef = useRef<boolean>(false);

  // Partner suggestions: people with the same goal area (a page of 100), so a match is found
  // however many users there are in total.
  const myGoalArea = user.growth?.area || '';
  useEffect(() => {
    if (!isAuthenticated || isOffline) return;
    const myUid = user.uid || user.id;
    return subscribeToUsers((liveUsers) => {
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
                t('Yangi qo‘shilish so‘rovi!', 'Новая заявка на вступление!', 'New join request!'),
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
                  `${req.userName} «${post.title}» maqsadingizga so'rov yubordi!`,
                  `${req.userName} хочет присоединиться к «${post.title}»!`,
                  `${req.userName} requested to join «${post.title}»!`
                )
              );
            }
            seenGoalJoinRequestsRef.current.add(key);
          }
        }
        initialPostsLoadedRef.current = true;
      },
      () => {
      }
    );

    const unsubTeams = subscribeToTeams((liveTeams) => {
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
            t('Yangi sheriklik so‘rovi', 'Новый запрос', 'New partner request'),
            t(
              `${fromName} sizga sheriklik so'rovi yubordi.`,
              `${fromName} отправил(а) вам запрос на партнёрство.`,
              `${fromName} sent you a partner request.`
            ),
            'match',
            'matches'
          );
          if (notificationsAllowed('match')) {
            showToast(t(`${fromName} sizga so'rov yubordi`, `Запрос от ${fromName}`, `Request from ${fromName}`));
          }
          continue;
        }
        if (isFirstLoad) continue;
        if (r.status === 'accepted' && !incoming) {
          pushNotification(
            t('So‘rov qabul qilindi', 'Запрос принят', 'Request accepted'),
            t(
              `${toName} so'rovingizni qabul qildi. Endi siz sheriklarsiz!`,
              `${toName} принял(а) ваш запрос. Теперь вы партнёры!`,
              `${toName} accepted your request. You're partners now!`
            ),
            'match',
            'chat'
          );
          celebrate({ kind: 'partner', id: r.toUid, name: toName });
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
  }, [isAuthenticated, accountReady, user.streak, user.xp, user.level, user.name, user.location, user.bio, user.isPro, user.tier]);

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
      authorTier: tierFrom(user),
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
      text: `«${newPost.title}» guruh chati ochildi!`,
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
      icon: 'target',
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
    track(AnalyticsEvent.GoalPostCreated);
    triggerConfetti();
    showToast(
      t(
        "Maqsadingiz e'lon qilindi! Ro'yxatga qo'shildi",
        'Цель опубликована и добавлена в список!',
        'Goal published to the Matching feed!'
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
      t("Maqsad e'loni yangilandi!", 'Объявление обновлено!', 'Goal post updated!')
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
            upsertGoalPostLive(deletedPost).catch((err) => console.warn('[goal post] not saved', err));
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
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
          "Guruh chatiga kirish uchun avval muallif so'rovingizni tasdiqlashi kerak",
          'Доступ к чату откроется после одобрения автора',
          'Group chat unlocks once the author approves your request'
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
      showToast(t("So'rov allaqachon yuborilgan", 'Запрос уже отправлен', 'Request already pending'));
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
        return updated;
      })
    );
    track(AnalyticsEvent.ConnectionRequestSent, { source: 'post' });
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
        return updated;
      })
    );

    const sysMsg: ThreadMessage = {
      id: `sys-join-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `${req?.userName || "Yangi a'zo"} guruhga qo'shildi!`,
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
        `${req?.userName || "A'zo"} qabul qilindi va guruh chatiga qo'shildi!`,
        `${req?.userName || 'Участник'} принят в групповой чат!`,
        `${req?.userName || 'Member'} accepted into the group chat!`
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
        return updated;
      })
    );

    const sysMsg: ThreadMessage = {
      id: `sys-leave-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `${user.name || "A'zo"} guruhdan chiqdi`,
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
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
        upsertGoalPostLive(updated).catch((err) => console.warn('[goal post] not saved', err));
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
          : t("Saqlanganlarga qo'shildi", 'Добавлено в сохранённые', 'Saved')
      );
      return exists ? prev.filter((id) => id !== postId) : [postId, ...prev];
    });
  };

  // --- TEAMS & GROUPS ---
  /** Saved on the server or not; a failed change is not shown as done. */
  const teamNotSaved = () =>
    showToast(t('Saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.', 'Не сохранено. Проверьте интернет и попробуйте ещё раз.', 'Not saved. Check your connection and try again.'));
  const putTeam = (team: Team) => setTeams((prev) => (prev.some((x) => x.id === team.id) ? prev.map((x) => (x.id === team.id ? team : x)) : [team, ...prev]));
  const clubIsFull = (team: Team) => {
    if (team.memberIds.length < team.capacity) return false;
    showToast(t('Bu klubda bo‘sh joy qolmagan', 'В этом клубе нет свободных мест', 'This club is full'));
    return true;
  };

  const toggleJoinTeam = async (teamId: string) => {
    const team = teams.find((x) => x.id === teamId);
    if (!team) return;
    const isJoined = team.memberIds.includes(user.id);
    if (!isJoined && clubIsFull(team)) return;
    const updated: Team = {
      ...team,
      memberIds: isJoined ? team.memberIds.filter((id) => id !== user.id) : [...team.memberIds, user.id],
      invitedUserIds: (team.invitedUserIds || []).filter((id) => id !== user.id),
    };
    putTeam(updated);
    if (!(await saveTeam(updated))) {
      putTeam(team);
      teamNotSaved();
      return;
    }
    if (!isJoined) {
      track(AnalyticsEvent.TeamJoined, { kind: 'joined' });
      triggerConfetti();
      showToast(t(`${team.name}ga muvaffaqiyatli qo'shildingiz!`, `Вы вступили в «${team.name}»!`, `You joined ${team.name}!`));
    } else {
      if (activeThreadId === teamId) setActiveThreadId('');
      showToast(t(`${team.name}dan chiqdingiz`, `Вы вышли из «${team.name}»`, `You left ${team.name}`));
    }
  };

  const createTeam: AppContextType['createTeam'] = async (data, id = `team-${Date.now()}`) => {
    const newTeam: Team = {
      ...data,
      id,
      description: data.goal,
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
      matchScore: 98,
      reasons: ['sameGoal', 'nearby'],
      teamStreak: 1,
      weeklyProgress: 100,
      challengeTitle: 'Birinchi haftalik sprint (1/7)',
      nextSession: { dayOffset: 0, time: '20:00' },
    };
    if (!(await saveTeam(newTeam))) return false;
    putTeam(newTeam);
    setSelectedTeamId(id);
    // Saved like any message, so everyone who joins later reads it too.
    const welcome: ThreadMessage = {
      id: `sys-open-${Date.now()}`,
      authorId: 'system',
      systemBy: myUidForGrowth,
      authorName: 'Grow Mate',
      text: `"${data.name}" klubiga xush kelibsiz! Maqsadimiz: ${data.goal}`.slice(0, 300),
      isSystem: true,
      createdAt: new Date().toISOString(),
      read: true,
    };
    setThreadMessages((prev) => ({ ...prev, [id]: [welcome] }));
    sendChatMessageLive(id, welcome).catch(() => {});
    track(AnalyticsEvent.TeamJoined, { kind: 'created' });
    triggerConfetti();
    showToast(t(`"${data.name}" klubi yaratildi!`, `Клуб «${data.name}» создан!`, `Club "${data.name}" created!`));
    closeModal();
    return true;
  };

  const updateTeam = async (teamId: string, updates: Partial<Team>): Promise<boolean> => {
    const team = teams.find((x) => x.id === teamId);
    if (!team) return false;
    const updated: Team = {
      ...team,
      ...updates,
    };
    if (!(await saveTeam(updated))) return false;
    putTeam(updated);
    showToast(t('Klub ma’lumotlari yangilandi!', 'Данные клуба обновлены!', 'Club details updated!'));
    closeModal();
    return true;
  };

  const deleteTeam = (teamId: string) => {
    const team = teams.find((tm) => tm.id === teamId);
    if (team?.ownerId && team.ownerId !== user.id) {
      showToast(t('Faqat klub asoschisi uni o‘chira oladi', 'Удалить клуб может только его основатель', 'Only the founder can delete the club'));
      return;
    }
    const remaining = teams.filter((tm) => tm.id !== teamId);
    setTeams(remaining);
    deleteTeamFromFirestore(teamId);
    if (activeThreadId === teamId) setActiveThreadId('');
    if (selectedTeamId === teamId && remaining[0]) {
      setSelectedTeamId(remaining[0].id);
    }
    showToast(
      t("Klub o'chirildi", 'Клуб удален', 'Club deleted'),
      team
        ? () => {
            putTeam(team);
            saveTeam(team).then((ok) => !ok && teamNotSaved());
          }
        : undefined
    );
    closeModal();
  };

  const inviteTeamMember = async (teamId: string, personId: string) => {
    const team = teams.find((x) => x.id === teamId);
    if (!team || team.memberIds.includes(personId) || clubIsFull(team)) return;
    const person = people.find((p) => p.id === personId);
    const updated: Team = { ...team, memberIds: [...team.memberIds, personId] };
    putTeam(updated);
    if (!(await saveTeam(updated))) {
      putTeam(team);
      teamNotSaved();
      return;
    }
    showToast(t(`${person?.name || 'Sherigingiz'} klubga qo'shildi!`, `Новый участник клуба: ${person?.name || 'ваш партнёр'}!`, `${person?.name || 'Your partner'} joined the club!`));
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
      text: text.trim() || `Attachment: ${attachmentName}`,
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

    const xpReward = 25;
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
      track(AnalyticsEvent.FirstTaskCompleted);
      triggerConfetti();
      showToast(
        t(
          'Vazifa bajarildi!',
          'Задача выполнена!',
          'Task completed!'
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

  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      priority: 'medium',
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    track(AnalyticsEvent.FirstTaskCreated);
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

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        setCurrentScreen,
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
        connectionStates,
        sendConnectionRequest,
        openInvite,
        acceptConnectionRequest,
        cancelConnectionRequest,
        endPartnership,
        incomingRequests,
        blockedUserIds,
        blockUser,
        unblockUser,
        reportUser,
        matchPreferences,
        updateMatchPreferences,
        sharingPermissions,
        goalPosts,
        editingGoalPost,
        setEditingGoalPost,
        addGoalPost,
        updateGoalPost,
        deleteGoalPost,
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
        interests,
        today,
        myCheckIns,
        partnerCheckIns,
        partnerCheckInsOf,
        partnerTrustOf,
        sharedStreakWith,
        todayCheckIn,
        isPartnerConnected,
        trust,
        personalStreak,
        sharedStreak,
        submitCheckIn,
        verifyPartnerCheckIn,
        saveGrowthProfile,
        challenges,
        activeAIPlan,
        setActiveAIPlan,
        addTasksForToday,
        isOffline,
        setIsOffline,
        needsGoalSetup,
        accountLoading,
        referral,
        tier,
        tasks,
        toggleTask,
        addTask,
        updateTask,
        deleteTask,
        moveTaskToToday,
        projects,
        goals,
        communities,
        friends,
        badges,
        weeklyAnalytics,
        chatMessages,
        notifications,
        unreadNotificationCount,
        markAllNotificationsRead,
        deleteNotification,
        openNotification,
        notificationSettings,
        updateNotificationSettings,
        subscription,
        activeModal,
        modalPayload,
        openModal,
        closeModal,
        celebration: celebrations[0] || null,
        endCelebration,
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
        aiBonusCredits,
        themePreference,
        setThemePreference,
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
