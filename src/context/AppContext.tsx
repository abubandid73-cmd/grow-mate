import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import {
  ScreenType,
  UserProfile,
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
} from '../types';
import {
  initialUser,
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
} from '../services/initialData';

interface AppContextType {
  currentScreen: ScreenType;
  setCurrentScreen: (screen: ScreenType) => void;
  previousScreen: ScreenType;
  navigateBack: () => void;
  
  user: UserProfile;
  updateUser: (updates: Partial<UserProfile>) => void;
  
  tasks: Task[];
  toggleTask: (id: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  deleteTask: (id: string) => void;
  
  projects: Project[];
  addProject: (project: { title: string; description: string; icon: string; color: string }) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  
  goals: Goal[];
  updateGoalProgress: (id: string, delta: number) => void;
  
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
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
  
  weeklyAnalytics: DailyAnalytics[];
  
  chatMessages: ChatMessage[];
  sendChatMessage: (text: string) => Promise<void>;
  isAiTyping: boolean;
  clearChat: () => void;
  
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  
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
  resetAllData: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'growmate_app_state_v1';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Screen navigation state
  const [currentScreen, setCurrentScreenState] = useState<ScreenType>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenType>('home');

  const setCurrentScreen = (screen: ScreenType) => {
    setPreviousScreen(currentScreen);
    setCurrentScreenState(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    setCurrentScreenState(previousScreen === currentScreen ? 'home' : previousScreen);
  };

  // Persistent States
  const [user, setUser] = useState<UserProfile>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_user`);
    return saved ? JSON.parse(saved) : initialUser;
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_tasks`);
    return saved ? JSON.parse(saved) : initialTasks;
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_projects`);
    return saved ? JSON.parse(saved) : initialProjects;
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_goals`);
    return saved ? JSON.parse(saved) : initialGoals;
  });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_events`);
    return saved ? JSON.parse(saved) : initialCalendarEvents;
  });

  const [selectedDate, setSelectedDate] = useState<string>('2026-11-01');

  const [communities, setCommunities] = useState<CommunityGroup[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_communities`);
    return saved ? JSON.parse(saved) : initialCommunities;
  });

  const [friends] = useState<Friend[]>(initialFriends);

  const [badges, setBadges] = useState<AchievementBadge[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_badges`);
    return saved ? JSON.parse(saved) : initialBadges;
  });

  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);

  const [weeklyAnalytics] = useState<DailyAnalytics[]>(initialWeeklyAnalytics);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_chat`);
    return saved ? JSON.parse(saved) : initialChatMessages;
  });

  const [isAiTyping, setIsAiTyping] = useState<boolean>(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_notifications`);
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  // Modal State
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalPayload, setModalPayload] = useState<any>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const openModal = (modalName: string, payload: any = null) => {
    setActiveModal(modalName);
    setModalPayload(payload);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalPayload(null);
  };

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#22C55E', '#10B981', '#34D399', '#FBBF24', '#60A5FA'],
      });
    } catch {
      // safe fallback
    }
  };

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_user`, JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_tasks`, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_projects`, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_goals`, JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_events`, JSON.stringify(calendarEvents));
  }, [calendarEvents]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_communities`, JSON.stringify(communities));
  }, [communities]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_badges`, JSON.stringify(badges));
  }, [badges]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_chat`, JSON.stringify(chatMessages));
  }, [chatMessages]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
  }, [notifications]);

  // Recalculate Today's Progress
  const todayTasks = tasks.filter((t) => t.date === '2026-11-01');
  const completedToday = todayTasks.filter((t) => t.completed).length;
  const totalToday = todayTasks.length || 12;
  const todayPercentage = Math.round((completedToday / totalToday) * 100);

  const todayProgress = {
    completed: completedToday,
    total: totalToday,
    percentage: todayPercentage,
  };

  // User Actions
  const updateUser = (updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));
    showToast('Profile updated successfully!');
  };

  // Task Actions
  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextState = !t.completed;
          if (nextState) {
            triggerConfetti();
            showToast('Task completed! +25 XP');
            // Give XP
            setUser((u) => {
              const newXp = u.xp + 25;
              if (newXp >= u.nextLevelXp) {
                showToast(`🎉 Level Up! You reached Level ${u.level + 1}!`);
                return {
                  ...u,
                  level: u.level + 1,
                  xp: newXp - u.nextLevelXp,
                  nextLevelXp: Math.round(u.nextLevelXp * 1.25),
                };
              }
              return { ...u, xp: newXp };
            });
          }
          return { ...t, completed: nextState };
        }
        return t;
      })
    );
  };

  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast('New task added!');
    closeModal();
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task removed');
  };

  // Project Actions
  const addProject = ({
    title,
    description,
    icon,
    color,
  }: {
    title: string;
    description: string;
    icon: string;
    color: string;
  }) => {
    const newProj: Project = {
      id: `p-${Date.now()}`,
      title,
      description,
      icon,
      color,
      completedTasks: 0,
      totalTasks: 1,
      progress: 0,
      isShared: false,
    };
    setProjects((prev) => [newProj, ...prev]);
    showToast('Project created!');
    closeModal();
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    showToast('Project updated');
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    showToast('Project deleted');
  };

  // Goal Actions
  const updateGoalProgress = (id: string, delta: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === id) {
          const newSessions = Math.min(Math.max(0, g.completedSessions + delta), g.totalSessions);
          const progress = Math.round((newSessions / g.totalSessions) * 100);
          if (progress === 100 && g.progress < 100) {
            triggerConfetti();
            showToast(`🎯 Goal Completed: ${g.title}!`);
          }
          return { ...g, completedSessions: newSessions, progress };
        }
        return g;
      })
    );
  };

  // Calendar Actions
  const addCalendarEvent = (eventData: Omit<CalendarEvent, 'id'>) => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: `ev-${Date.now()}`,
    };
    setCalendarEvents((prev) => [...prev, newEvent]);
    showToast('Event added to calendar');
    closeModal();
  };

  const toggleCalendarEvent = (id: string) => {
    setCalendarEvents((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const next = !e.completed;
          if (next) triggerConfetti();
          return { ...e, completed: next };
        }
        return e;
      })
    );
  };

  // Community Actions
  const toggleJoinCommunity = (id: string) => {
    setCommunities((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const willJoin = !c.isJoined;
          showToast(willJoin ? `Joined ${c.name}!` : `Left ${c.name}`);
          return {
            ...c,
            isJoined: willJoin,
            rawMembers: willJoin ? c.rawMembers + 1 : c.rawMembers - 1,
            members: `${((willJoin ? c.rawMembers + 1 : c.rawMembers - 1) / 1000).toFixed(1)}K members`,
          };
        }
        return c;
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
      members: '1 member',
      rawMembers: 1,
      isJoined: true,
      avatars: [user.avatar],
      trending: true,
    };
    setCommunities((prev) => [newComm, ...prev]);
    showToast(`Community "${name}" launched!`);
    closeModal();
  };

  // AI Chat Actions
  const sendChatMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: 'Just now',
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsAiTyping(true);

    // AI intelligent answer generation based on context
    setTimeout(() => {
      let reply = "I'm analyzing your current progress. Let's make today super productive!";
      let suggestions: string[] = ['Plan my day', 'Review stats', 'Motivate me'];
      let actionLink: ScreenType | undefined = undefined;

      const lower = text.toLowerCase();
      if (lower.includes('plan') || lower.includes('day') || lower.includes('schedule')) {
        reply = `Here is your optimized plan for today, ${user.name}:\n\n1. 09:00 AM — Learn English (30 min) ✅\n2. 10:30 AM — Work Focus Block (45 min)\n3. 04:00 PM — Read a Book (20 min)\n4. 07:00 PM — Review Analytics\n\nYou are already at 50% completion. You can easily hit 100% before sunset!`;
        suggestions = ['Mark next task done', 'Show calendar', 'Add focus block'];
        actionLink = 'calendar';
      } else if (lower.includes('motivate') || lower.includes('advice') || lower.includes('tired')) {
        reply = `You have a 7-day consistency streak going! 🔥 Remember: small daily improvements over time lead to stunning results. Don't break the chain today — tackle just one 20-minute session and momentum will take over!`;
        suggestions = ['Start 20 min timer', 'Check achievements', 'Study tips'];
        actionLink = 'achievements';
      } else if (lower.includes('progress') || lower.includes('stats') || lower.includes('analytics')) {
        reply = `You're +24% more productive compared to last week! Your overall goal achievement rate is 92%, and you have logged 12 hours of deep focus. Keep this pace and you will unlock Level 13 soon! 🚀`;
        suggestions = ['View full analytics', 'See badges', 'Weekly summary'];
        actionLink = 'analytics';
      } else if (lower.includes('study') || lower.includes('english') || lower.includes('learn')) {
        reply = `For your English mastery goal: we recommend a 30-min active recall & shadow speaking session today. You are at 3 of 4 sessions for the week (75%)! Finish this session to complete your weekly goal!`;
        suggestions = ['Open English project', 'Vocabulary flashcards', 'Start plan'];
        actionLink = 'projects';
      } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
        reply = `Hello ${user.name}! Great to see you back. Your 7-day streak is burning bright. What would you like to accomplish next?`;
        suggestions = ['Plan my day', 'Motivate me', 'Analyze progress', 'Study help'];
      }

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: reply,
        timestamp: 'Just now',
        suggestions,
        actionLink,
      };

      setChatMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 900);
  };

  const clearChat = () => {
    setChatMessages(initialChatMessages);
    showToast('Chat history cleared');
  };

  // Notification Actions
  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read');
  };

  const resetAllData = () => {
    localStorage.removeItem(`${STORAGE_KEY}_user`);
    localStorage.removeItem(`${STORAGE_KEY}_tasks`);
    localStorage.removeItem(`${STORAGE_KEY}_projects`);
    localStorage.removeItem(`${STORAGE_KEY}_goals`);
    localStorage.removeItem(`${STORAGE_KEY}_events`);
    localStorage.removeItem(`${STORAGE_KEY}_communities`);
    localStorage.removeItem(`${STORAGE_KEY}_badges`);
    localStorage.removeItem(`${STORAGE_KEY}_chat`);
    localStorage.removeItem(`${STORAGE_KEY}_notifications`);

    setUser(initialUser);
    setTasks(initialTasks);
    setProjects(initialProjects);
    setGoals(initialGoals);
    setCalendarEvents(initialCalendarEvents);
    setCommunities(initialCommunities);
    setBadges(initialBadges);
    setChatMessages(initialChatMessages);
    setNotifications(initialNotifications);
    showToast('Reset to original reference seed data');
    closeModal();
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        setCurrentScreen,
        previousScreen,
        navigateBack,
        user,
        updateUser,
        tasks,
        toggleTask,
        addTask,
        deleteTask,
        projects,
        addProject,
        updateProject,
        deleteProject,
        goals,
        updateGoalProgress,
        calendarEvents,
        addCalendarEvent,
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
        weeklyAnalytics,
        chatMessages,
        sendChatMessage,
        isAiTyping,
        clearChat,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        activeModal,
        modalPayload,
        openModal,
        closeModal,
        todayProgress,
        triggerConfetti,
        resetAllData,
        toastMessage,
        showToast,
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
