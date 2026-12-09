import React from 'react';
import { useApp } from '../context/AppContext';
import { Screen, Segmented } from '../components/ui';
import { DiscoverScreen } from './DiscoverScreen';
import { TeamsScreen } from './TeamsScreen';

type Tab = 'discover' | 'teams';

/** One bottom-nav destination for goal posts and groups. */
export const CommunityHubScreen: React.FC = () => {
  const { currentScreen, setCurrentScreen, t } = useApp();
  const tab: Tab = currentScreen === 'teams' ? 'teams' : 'discover';

  return (
    <Screen tone="green">
      <h1 className="text-[34px] font-extrabold tracking-tight">{t('Jamiyat', 'Сообщество', 'Community')}</h1>
      <Segmented<Tab>
        className="mt-4"
        value={tab}
        onChange={(v) => setCurrentScreen(v)}
        options={[
          { id: 'discover', label: t("E'lonlar", 'Объявления', 'Posts') },
          { id: 'teams', label: t('Guruhlar', 'Группы', 'Groups') },
        ]}
      />
      {/* The embedded screens bring their own horizontal padding. */}
      <div className="-mx-5 mt-3">{tab === 'teams' ? <TeamsScreen embedded /> : <DiscoverScreen />}</div>
    </Screen>
  );
};
