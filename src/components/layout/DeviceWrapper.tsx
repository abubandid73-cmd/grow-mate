import React, { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';
import { BottomNavigation } from '../navigation/BottomNavigation';
import { BackButton } from '../ui';
import { FloatingAiButton } from '../ui/FloatingAiButton';
import { HomeScreen } from '../../screens/HomeScreen';
import { CreateGoalScreen } from '../../screens/CreateGoalScreen';
import { AiAssistantScreen } from '../../screens/AiAssistantScreen';
import { AiCoachScreen } from '../../screens/AiCoachScreen';
import { ChatScreen } from '../../screens/ChatScreen';
import { AnalyticsScreen } from '../../screens/AnalyticsScreen';
import { ProfileScreen } from '../../screens/ProfileScreen';
import { OnboardingScreen } from '../../screens/OnboardingScreen';
import { GoalOnboardingQuiz } from '../../screens/GoalOnboardingQuiz';
import { AchievementsScreen } from '../../screens/AchievementsScreen';
import { CalendarScreen } from '../../screens/CalendarScreen';
import { ProjectsScreen } from '../../screens/ProjectsScreen';
import { CheckInScreen } from '../../screens/CheckInScreen';
import { PremiumScreen } from '../../screens/PremiumScreen';
import { MatchesScreen } from '../../screens/MatchesScreen';
import { CommunityHubScreen } from '../../screens/CommunityHubScreen';

/** Older screens that don't draw their own header get a back button from the shell. */
const LEGACY_SCREENS: Partial<Record<ScreenType, React.FC>> = {
  create: CreateGoalScreen,
  achievements: AchievementsScreen,
  calendar: CalendarScreen,
  tasks: CalendarScreen,
  projects: ProjectsScreen,
};

const MAIN_SCREENS: Partial<Record<ScreenType, React.FC>> = {
  home: HomeScreen,
  chat: ChatScreen,
  analytics: AnalyticsScreen,
  profile: ProfileScreen,
  ai: AiAssistantScreen,
  aicoach: AiCoachScreen,
  checkin: CheckInScreen,
  premium: PremiumScreen,
  matches: MatchesScreen,
  discover: CommunityHubScreen,
  teams: CommunityHubScreen,
  community: CommunityHubScreen,
};

export const DeviceWrapper: React.FC = () => {
  const { isAuthenticated, needsGoalSetup, accountLoading, currentScreen, navigateBack, setCurrentScreen, t } = useApp();

  // Android hardware back: close the open sheet, else go back a screen, else leave the app.
  const { activeModal, closeModal, activeThreadId, setActiveThreadId } = useApp();
  const backState = useRef({ activeModal, currentScreen, navigateBack, closeModal, activeThreadId, setActiveThreadId });
  backState.current = { activeModal, currentScreen, navigateBack, closeModal, activeThreadId, setActiveThreadId };
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const sub = CapApp.addListener('backButton', () => {
      const s = backState.current;
      if (s.activeModal) s.closeModal();
      else if (s.currentScreen === 'chat' && s.activeThreadId) s.setActiveThreadId('');
      else if (s.currentScreen !== 'home') s.navigateBack();
      else CapApp.minimizeApp();
    });
    return () => {
      sub.then((h) => h.remove());
    };
  }, []);

  let content: React.ReactNode;
  if (!isAuthenticated) {
    content = <OnboardingScreen />;
  } else if (accountLoading) {
    content = (
      <div role="status" className="h-full flex flex-col items-center justify-center gap-4 text-muted">
        <Loader2 size={32} className="animate-spin text-accent" />
        <p className="text-[16px] font-semibold">{t('Ma’lumotlaringiz yuklanmoqda', 'Загружаем ваши данные', 'Loading your data')}</p>
      </div>
    );
  } else if (needsGoalSetup) {
    content = <GoalOnboardingQuiz />;
  } else if (LEGACY_SCREENS[currentScreen]) {
    const Legacy = LEGACY_SCREENS[currentScreen]!;
    content = (
      <div className="pb-32">
        <div className="px-5 pt-[max(16px,env(safe-area-inset-top))] pb-2">
          <BackButton onClick={navigateBack} />
        </div>
        <Legacy />
      </div>
    );
  } else {
    const Main = MAIN_SCREENS[currentScreen] || HomeScreen;
    content = <Main />;
  }

  return (
    <div className="h-[100dvh] w-full bg-bg text-ink flex justify-center overflow-hidden">
      <div className="relative w-full max-w-[480px] h-full flex flex-col overflow-hidden">
        <main key={['discover', 'teams', 'community'].includes(currentScreen) ? 'community' : currentScreen} className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          {content}
        </main>
        <BottomNavigation />
        {isAuthenticated && !needsGoalSetup && currentScreen === 'home' && (
          <FloatingAiButton onOpen={() => setCurrentScreen('aicoach')} label={t('AI murabbiy', 'AI-коуч', 'AI coach')} />
        )}
      </div>
    </div>
  );
};
