import React from 'react';
import { useApp } from '../../context/AppContext';
import { ScreenType } from '../../types';
import { BottomNavigation } from '../navigation/BottomNavigation';
import { BackButton } from '../ui';
import { HomeScreen } from '../../screens/HomeScreen';
import { DiscoverScreen } from '../../screens/DiscoverScreen';
import { CreateGoalScreen } from '../../screens/CreateGoalScreen';
import { AiAssistantScreen } from '../../screens/AiAssistantScreen';
import { TeamsScreen } from '../../screens/TeamsScreen';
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

/** Older screens that don't draw their own header get a back button from the shell. */
const LEGACY_SCREENS: Partial<Record<ScreenType, React.FC>> = {
  discover: DiscoverScreen,
  community: DiscoverScreen,
  create: CreateGoalScreen,
  teams: TeamsScreen,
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
  checkin: CheckInScreen,
  premium: PremiumScreen,
  matches: MatchesScreen,
};

export const DeviceWrapper: React.FC = () => {
  const { isAuthenticated, needsGoalSetup, currentScreen, navigateBack } = useApp();

  let content: React.ReactNode;
  if (!isAuthenticated) {
    content = <OnboardingScreen />;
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
        <main key={currentScreen} className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          {content}
        </main>
        <BottomNavigation />
      </div>
    </div>
  );
};
