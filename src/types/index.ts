export type ScreenType = 
  | 'home'
  | 'ai'
  | 'analytics'
  | 'achievements'
  | 'community'
  | 'calendar'
  | 'projects'
  | 'profile'
  | 'tasks';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  avatar: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  streak: number;
  email: string;
  bio: string;
  consistencyDays: number;
  isPro: boolean;
}

export interface Task {
  id: string;
  title: string;
  duration?: string;
  completed: boolean;
  date: string; // YYYY-MM-DD
  time?: string;
  category: 'study' | 'work' | 'fitness' | 'personal' | 'growth';
  projectId?: string;
}

export interface Project {
  id: string;
  title: string;
  icon: string; // emoji or lucide key
  completedTasks: number;
  totalTasks: number;
  progress: number;
  color: string;
  description: string;
  isShared?: boolean;
  tasks?: Task[];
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
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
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
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  suggestions?: string[];
  actionLink?: ScreenType;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'streak' | 'task' | 'community' | 'achievement' | 'tip';
}
