import {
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
  GoalCategory,
  Person,
  GoalPost,
  Team,
  ThreadMessage,
  AIGeneratedPlan,
} from '../types';

export const initialUser: UserProfile = {
  id: 'user-me',
  name: 'New Member',
  username: '@new_member',
  avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
  level: 1,
  xp: 0,
  nextLevelXp: 100,
  streak: 0,
  email: '',
  bio: 'Ready to set my first goal and grow consistently.',
  consistencyDays: 0,
  isPro: false,
  age: 20,
  location: 'Toshkent',
  country: 'Uzbekistan',
  language: 'English / Uzbek',
  timezone: 'GMT+5 (Tashkent)',
  availability: 'Daily 60 min',
  commitmentLevel: 'consistent',
  growthLevel: 'beginner',
  verified: true,
  privateProfile: false,
  hideProgress: false,
};


export const initialMatchPreferences: MatchPreferences = {
  goalsFocus: '',
  minAge: 18,
  maxAge: 30,
  language: 'English / Uzbek',
  country: 'Uzbekistan',
  timezone: 'GMT+5 (Tashkent)',
  availability: '60 min / day',
  commitmentLevel: 'consistent',
};

export const initialNotificationSettings: NotificationSettings = {
  dailyReminder: true,
  partnerActivity: true,
  teamUpdates: true,
  chatMessages: true,
  reminderTime: '20:00',
};

export const REMINDER_TIMES = ['18:00', '19:00', '20:00', '21:00', '22:00'];

/** Phones set up before 1.14 hold an unused '08:00'; those get the evening default. */
export const reminderTimeOf = (s: NotificationSettings): string =>
  REMINDER_TIMES.includes(s.reminderTime) ? s.reminderTime : initialNotificationSettings.reminderTime;

export const initialSharingPermissions: SharingPermissions = {
  shareDailyTasks: true,
  shareStreak: true,
  shareGoalProgress: true,
  allowCheckInPrompts: true,
};

export const initialSubscription: SubscriptionState = {
  planId: 'free',
  status: 'active',
  renewsAt: '',
  paymentConfigured: false,
  history: [],
};

export const goalCategories: GoalCategory[] = [
  {
    id: 'education',
    emoji: '🎓',
    label: { uz: "Ta'lim", ru: 'Образование', en: 'Education' },
    subcategories: [
      { id: 'ielts', label: { uz: 'IELTS / SAT', ru: 'IELTS / SAT', en: 'IELTS / SAT' } },
      { id: 'data', label: { uz: 'Data analitika', ru: 'Аналитика данных', en: 'Data Analytics' } },
      { id: 'coding', label: { uz: 'Dasturlash', ru: 'Программирование', en: 'Programming' } },
    ],
  },
  {
    id: 'reading',
    emoji: '📚',
    label: { uz: 'Kitobxonlik', ru: 'Чтение', en: 'Reading' },
    subcategories: [
      { id: 'nonfiction', label: { uz: 'Shaxsiy rivojlanish', ru: 'Саморазвитие', en: 'Self-Development' } },
      { id: 'business-books', label: { uz: 'Biznes adabiyot', ru: 'Бизнес-книги', en: 'Business Books' } },
    ],
  },
  {
    id: 'business',
    emoji: '💼',
    label: { uz: 'Biznes', ru: 'Бизнес', en: 'Business' },
    subcategories: [
      { id: 'startup', label: { uz: 'Startap hamkor', ru: 'Стартап-партнер', en: 'Co-Founder / Startup' } },
      { id: 'marketing', label: { uz: 'Marketing & Savdo', ru: 'Маркетинг и продажи', en: 'Marketing & Sales' } },
    ],
  },
  {
    id: 'sport',
    emoji: '⚽',
    label: { uz: 'Sport', ru: 'Спорт и фитнес', en: 'Sports & Fitness' },
    subcategories: [
      { id: 'football', label: { uz: "To'p o'ynash", ru: 'Футбол / Командный спорт', en: 'Football / Team Sport' } },
      { id: 'running', label: { uz: 'Yugurish & Workout', ru: 'Бег и тренировки', en: 'Running & Workout' } },
    ],
  },
  {
    id: 'growth',
    emoji: '🚀',
    label: { uz: 'Rivojlanish', ru: 'Личностный рост', en: 'Personal Growth' },
    subcategories: [
      { id: 'habits', label: { uz: '5 AM Intizom', ru: 'Дисциплина 5 AM', en: '5 AM Discipline' } },
      { id: 'languages', label: { uz: "Til o'rganish", ru: 'Изучение языков', en: 'Language Learning' } },
    ],
  },
];

export const interestCatalog: { id: string; label: { uz: string; en: string } }[] = [
  { id: "Ta'lim", label: { uz: "Ta'lim", en: 'Education' } },
  { id: 'Kitobxonlik', label: { uz: 'Kitobxonlik', en: 'Reading' } },
  { id: 'Biznes', label: { uz: 'Biznes', en: 'Business' } },
  { id: 'IELTS/SAT', label: { uz: 'IELTS/SAT', en: 'IELTS/SAT' } },
  { id: 'Sport', label: { uz: 'Sport', en: 'Sports' } },
  { id: "Til o'rganish", label: { uz: "Til o'rganish", en: 'Languages' } },
  { id: 'Shaxsiy rivojlanish', label: { uz: 'Shaxsiy rivojlanish', en: 'Personal Growth' } },
  { id: 'Karyera', label: { uz: 'Karyera', en: 'Career' } },
];

export const uzbekRegions = [
  'Toshkent',
  "Farg'ona",
  'Samarqand',
  'Buxoro',
  'Namangan',
  'Andijon',
];

// All lists start empty (0 friends/partners, 0 posts, 0 teams, 0 tasks, 0 goals)
export const initialPeople: Person[] = [];
export const initialGoalPosts: GoalPost[] = [];
export const initialTeams: Team[] = [];
export const initialThreadMessages: Record<string, ThreadMessage[]> = {};
export const initialTasks: Task[] = [];
export const initialProjects: Project[] = [];
export const initialGoals: Goal[] = [];
export const initialCalendarEvents: CalendarEvent[] = [];
export const initialCommunities: CommunityGroup[] = [];
export const initialFriends: Friend[] = [];

// Badges exist as locked targets (0 unlocked at start)
export const initialBadges: AchievementBadge[] = [
  {
    id: 'b-1',
    title: '7-Day Streak',
    subtitle: '7 days of unbroken focus',
    icon: 'flame',
    isUnlocked: false,
    isClaimed: false,
    xpReward: 150,
    category: 'badges',
    description: 'Complete your daily growth tasks for 7 consecutive days.',
  },
  {
    id: 'b-2',
    title: 'Trusted Partner',
    subtitle: '10 shared tasks with partner',
    icon: 'users',
    isUnlocked: false,
    isClaimed: false,
    xpReward: 200,
    category: 'badges',
    description: 'Complete 10 shared accountability sessions with a 1:1 Growth Partner.',
  },
  {
    id: 'b-3',
    title: 'AI Strategist',
    subtitle: 'Create your first AI growth plan',
    icon: 'book',
    isUnlocked: false,
    isClaimed: false,
    xpReward: 120,
    category: 'badges',
    description: 'Turn your goal into an actionable daily roadmap using the AI Growth Planner.',
  },
  {
    id: 'b-4',
    title: 'Club Leader',
    subtitle: 'Join or create a growth club',
    icon: 'trophy',
    isUnlocked: false,
    isClaimed: false,
    xpReward: 250,
    category: 'badges',
    description: 'Join or create an accountability club and participate in weekly challenges.',
  },
];

// Weekly analytics start at 0 across all 7 days
export const initialWeeklyAnalytics: DailyAnalytics[] = [
  { day: 'Sun', date: '2026-11-22', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Mon', date: '2026-11-23', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Tue', date: '2026-11-24', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Wed', date: '2026-11-25', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Thu', date: '2026-11-26', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Fri', date: '2026-11-27', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
  { day: 'Sat', date: '2026-11-28', tasksCompleted: 0, focusHours: 0, score: 0, partnerScore: 0 },
];

export const defaultAIPlan: AIGeneratedPlan = {
  id: 'plan-empty',
  goalTitle: 'No AI Growth Plan Yet',
  summary: 'Enter a goal below or tap "+ Add Milestone" to generate your personalized weekly action plan from scratch.',
  durationWeeks: 4,
  dailyMinutes: 0,
  paused: false,
  scheduleSlot: 'Morning',
  routines: [],
};

export const initialChatMessages: ChatMessage[] = [];
export const initialNotifications: NotificationItem[] = [];
