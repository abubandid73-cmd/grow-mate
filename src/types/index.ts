/**
 * Grow Mate — UI/UX Design Specification 1.0 Types
 * Primary 5 navigation tabs: Home, Discover, AI Planner, Progress, Profile
 * Connected screens: Create Goal, Partner & Teams, Chat, Onboarding, Tasks/Calendar, Achievements
 */
export type ScreenType =
  | 'home'
  | 'discover'
  | 'ai'
  | 'aicoach'
  | 'analytics'
  | 'profile'
  | 'create'
  | 'teams'
  | 'chat'
  | 'onboarding'
  | 'checkin'
  | 'matches';

export type WallpaperType = 'ios18' | 'aurora' | 'sunset' | 'crystal';

export type ThemePreference = 'system' | 'light' | 'dark';

export type GoalArea = 'ielts' | 'coding' | 'sport' | 'reading' | 'language' | 'business';
export type TimeSlot = 'morning' | 'afternoon' | 'evening';
export type Pace = 'light' | 'medium' | 'intense';
export type ProofType = 'none' | 'screen' | 'photo' | 'audio';
export type Mood = 'hard' | 'ok' | 'good' | 'great';

/** Public goal profile used for partner matching and trust; stored on `users/{uid}.growth`. */
export interface GrowthProfile {
  area: GoalArea;
  levelFrom?: string;
  levelTo?: string;
  timeSlot: TimeSlot;
  pace: Pace;
  weakArea?: string;
  /** 0 = Monday … 6 = Sunday */
  plannedWeekdays: number[];
  weeklyTargetMinutes: number;
  /** YYYY-MM-DD; missed planned days before this date never count against trust. */
  trustSince: string;
}

export interface CheckInItem {
  title: string;
  minutes: number;
  skill?: string;
}

/** One per user per day: `users/{uid}/checkins/{date}`. */
export interface CheckIn {
  uid: string;
  date: string;
  items: CheckInItem[];
  plannedCount: number;
  proofType: ProofType;
  proofUrl?: string;
  mood: Mood;
  createdAt: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export type TrustEventKind = 'proof' | 'full_week' | 'weekly_goal' | 'missed_day';

export interface TrustEvent {
  id: string;
  kind: TrustEventKind;
  delta: number;
  date: string;
  proofType?: ProofType;
}

export interface Challenge {
  id: string;
  title: string;
  area?: GoalArea;
  startsOn: string;
  durationDays: number;
  priceUzs: number;
  participants: number;
}

export interface FirestoreUserDoc {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoUrl: string | null;
  createdAt: string;
  authProvider: 'google' | 'telegram' | 'phone';
}

/** Opened by inviting friends (server/tiers.ts). */
export type Tier = 'free' | 'pro' | 'ultra';

export interface UserProfile {
  id: string;
  uid?: string;
  name: string;
  username: string;
  avatar: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  streak: number;
  email: string;
  phoneNumber?: string;
  createdAt?: string;
  authProvider?: 'google' | 'telegram' | 'phone';
  bio: string;
  consistencyDays: number;
  /** True for PRO and ULTRA; `tier` says which (absent before 1.27). */
  isPro: boolean;
  tier?: Tier;
  customTitle?: string;
  age?: number;
  location?: string;
  country?: string;
  language?: string;
  timezone?: string;
  availability?: string;
  commitmentLevel?: 'casual' | 'consistent' | 'intense';
  growthLevel?: 'beginner' | 'intermediate' | 'advanced';
  verified?: boolean;
  privateProfile?: boolean;
  hideProgress?: boolean;
  growth?: GrowthProfile;
}

export interface MatchPreferences {
  /** Set when the person saves the filter: the first values are only a suggestion. */
  ageFilterOn?: boolean;
  goalsFocus: string;
  minAge: number;
  maxAge: number;
  language: string;
  country: string;
  timezone: string;
  availability: string;
  commitmentLevel: 'any' | 'casual' | 'consistent' | 'intense';
}

export interface NotificationSettings {
  dailyReminder: boolean;
  partnerActivity: boolean;
  teamUpdates: boolean;
  chatMessages: boolean;
  reminderTime: string;
}

export interface SharingPermissions {
  shareDailyTasks: boolean;
  shareStreak: boolean;
  shareGoalProgress: boolean;
  allowCheckInPrompts: boolean;
}

export type LocalizedText = { uz: string; ru?: string; en: string };

export type GoalFormat = 'online' | 'offline' | 'hybrid';
export type GenderPreference = 'any' | 'male' | 'female';
export type MembershipStatus = 'none' | 'pending' | 'joined';
export type MatchReason = 'sameGoal' | 'nearby' | 'sameFormat' | 'similarSchedule' | 'sameLevel';

export interface GoalSubcategory {
  id: string;
  label: LocalizedText;
}

export interface GoalCategory {
  id: string;
  emoji: string;
  label: LocalizedText;
  subcategories: GoalSubcategory[];
}

export interface Person {
  tier?: Tier;
  id: string;
  name: string;
  username?: string;
  age: number;
  location: string;
  country?: string;
  language?: string;
  timezone?: string;
  availability?: string;
  commitmentLevel?: string;
  bio?: string;
  goals?: string[];
  interests?: string[];
  streak?: number;
  completedTasksRate?: number;
  avatar?: string;
  avatarColor: string;
  verified?: boolean;
  growth?: GrowthProfile;
  trust?: number;
  online?: boolean;
  matchScore?: number;
  matchBreakdown?: {
    criterion: string;
    detail: string;
    score: number;
  }[];
}

export interface GoalPostComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  parentId?: string;
}

export interface GoalJoinRequest {
  userId: string;
  userName: string;
  userAvatar?: string;
  userAge?: number;
  userLocation?: string;
  createdAt: string;
}

export interface GoalPostMember {
  id: string;
  name: string;
  avatar?: string;
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface GoalPost {
  id: string;
  title: string;
  categoryId: string;
  subcategoryId?: string;
  location: string;
  format: GoalFormat;
  gender: GenderPreference;
  durationDays: number;
  peopleNeeded: number;
  memberIds: string[];
  pendingRequests?: GoalJoinRequest[];
  members?: GoalPostMember[];
  groupThreadId?: string;
  authorId: string;
  authorName?: string;
  authorAge?: number;
  authorAvatar?: string;
  authorTitle?: string;
  authorIsPro?: boolean;
  authorTier?: Tier;
  boosted?: boolean;
  createdAt: string;
  description: string;
  likedByIds?: string[];
  comments?: GoalPostComment[];
}

export interface TeamTask {
  id: string;
  title: string;
  assignedToId: string;
  completed: boolean;
}

export interface Team {
  id: string;
  name: string;
  emoji: string;
  categoryId: string;
  goal: string;
  description: string;
  memberIds: string[];
  ownerId?: string;
  memberRoles?: Record<string, 'owner' | 'admin' | 'member'>;
  invitedUserIds?: string[];
  teamTasks?: TeamTask[];
  capacity: number;
  format: GoalFormat;
  location: string;
  matchScore: number;
  reasons: MatchReason[];
  teamStreak: number;
  weeklyProgress?: number;
  challengeTitle?: string;
  nextSession: { dayOffset: number; time: string };
}

export interface ThreadMessage {
  id: string;
  authorId: string;
  authorName?: string;
  authorAvatar?: string;
  isSystem?: boolean;
  /** Uid of whoever posted a system notice; required by the rules. */
  systemBy?: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  createdAt: string;
  read?: boolean;
  /** 'checkin' messages point at `users/{authorId}/checkins/{checkInDate}`. */
  kind?: 'text' | 'checkin' | 'ai';
  checkInDate?: string;
}

/** One row of the chat list: a 1:1 partner chat or a group. */
export interface ChatListItem {
  /** What `activeThreadId` is set to when the row is opened (partner uid or room id). */
  threadId: string;
  roomId: string;
  kind: 'dm' | 'group' | 'goal' | 'team';
  title: string;
  person?: Person;
  memberCount?: number;
  lastMessage: string;
  lastAuthorId: string;
  updatedAt: string;
  unread: boolean;
}

export interface AIPlanRoutineItem {
  id: string;
  title: string;
  duration: string;
  time: string;
  frequency: 'Daily' | 'Mon-Fri' | 'Weekends';
  category: 'study' | 'work' | 'fitness' | 'personal' | 'growth';
  completed?: boolean;
}

export interface AIGeneratedPlan {
  id: string;
  goalTitle: string;
  summary: string;
  durationWeeks: number;
  dailyMinutes: number;
  paused?: boolean;
  scheduleSlot?: 'Morning' | 'Evening' | 'Flexible';
  routines: AIPlanRoutineItem[];
  area?: GoalArea;
  levelFrom?: string;
  levelTo?: string;
  startedOn?: string;
  weeks?: AIPlanWeek[];
  /** 'ai': weeks written by the AI for this profile; 'template': the built-in plan. */
  source?: 'ai' | 'template';
  /** The goal profile (and language) the weeks were made for; a change rebuilds the plan. */
  profileKey?: string;
}

export interface AIPlanWeek {
  title: string;
  hours: number;
  items: string[];
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  duration?: string;
  completed: boolean;
  started?: boolean;
  priority?: TaskPriority;
  date: string; // YYYY-MM-DD
  time?: string;
  category: 'study' | 'work' | 'fitness' | 'personal' | 'growth';
  projectId?: string;
  isSharedWithPartner?: boolean;
  assignedPartnerId?: string;
}

export interface Project {
  id: string;
  title: string;
  icon: string;
  completedTasks: number;
  totalTasks: number;
  progress: number;
  color: string;
  description: string;
  isShared?: boolean;
  tasks?: Task[];
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  icon: string;
  completedSessions: number;
  totalSessions: number;
  progress: number;
  category: string;
  period: 'daily' | 'weekly' | 'monthly';
  paused?: boolean;
  isShared?: boolean;
  milestones?: GoalMilestone[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  category: string;
  completed: boolean;
}

export interface CommunityGroup {
  id: string;
  name: string;
  members: string;
  rawMembers: number;
  icon: string;
  description: string;
  isJoined: boolean;
  avatars: string[];
  trending?: boolean;
}

export interface Friend {
  id: string;
  name: string;
  username: string;
  avatar: string;
  streak: number;
  status: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  isUnlocked: boolean;
  isClaimed?: boolean;
  xpReward: number;
  unlockedAt?: string;
  category: 'badges' | 'rewards' | 'stats';
  description: string;
}

export interface DailyAnalytics {
  day: string;
  date: string;
  tasksCompleted: number;
  focusHours: number;
  score: number;
  partnerScore?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  suggestions?: string[];
  actionLink?: ScreenType;
  generatedPlan?: AIGeneratedPlan;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  /** ISO time it was created; `time` is the legacy fixed label. */
  createdAt?: string;
  read: boolean;
  type: 'streak' | 'task' | 'community' | 'achievement' | 'tip' | 'match';
  targetScreen?: ScreenType;
  targetPayload?: any;
}

export interface SubscriptionState {
  planId: 'free' | 'monthly' | 'annual';
  status: 'active' | 'cancelled' | 'requires_payment_config';
  renewsAt: string;
  paymentConfigured: boolean;
  history: {
    id: string;
    date: string;
    planName: string;
    amount: string;
    status: string;
  }[];
}
