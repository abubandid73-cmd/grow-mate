import React from 'react';
import { Bell, Camera, Check, ChevronRight, Flame, ListChecks, MessageSquare, Trophy, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROOF_POINTS, weekDays } from '../services/growth';
import { dayMonth, longDate, shortWeekdays } from '../services/format';
import { Avatar, Screen, StatTile } from '../components/ui';

const Tile: React.FC<{
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  accent?: boolean;
  labelClass?: string;
}> = ({ onClick, icon, label, children, accent, labelClass = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-left p-5 rounded-[26px] min-h-[132px] flex flex-col active:scale-[0.98] transition-transform ${
      accent ? 'gm-pill-accent !shadow-none' : 'gm-card'
    }`}
  >
    <span className={`flex items-center gap-2 text-[16px] font-semibold ${accent ? '' : 'text-muted'} ${labelClass}`}>
      {icon}
      {label}
    </span>
    <div className="mt-auto pt-3">{children}</div>
  </button>
);

export const HomeScreen: React.FC = () => {
  const {
    t,
    language,
    user,
    today,
    tasks,
    activePartner,
    isPartnerConnected,
    partnerCheckIns,
    todayCheckIn,
    myCheckIns,
    sharedStreak,
    personalStreak,
    trust,
    threadMessages,
    challenges,
    unreadNotificationCount,
    openModal,
    setCurrentScreen,
    setActiveThreadId,
  } = useApp();

  const firstName = (user.name || '').split(' ')[0] || t('do‘st', 'друг', 'friend');
  const partnerName = isPartnerConnected ? activePartner.name.split(' ')[0] : '';

  const todayTasks = tasks.filter((tk) => tk.date === today);
  const doneToday = todayTasks.filter((tk) => tk.completed).length;
  const partnerToday = partnerCheckIns.find((c) => c.date === today);

  const week = weekDays(today);
  const checkedDays = new Set(myCheckIns.map((c) => c.date));
  const labels = shortWeekdays(language);

  const partnerThread = isPartnerConnected ? threadMessages[activePartner.id] || [] : [];
  const lastPartnerMessage = [...partnerThread].reverse().find((m) => m.authorId === activePartner?.id && m.kind !== 'checkin');
  const nextChallenge = challenges.find((c) => c.startsOn >= today) || challenges[0];
  const checkInPoints = PROOF_POINTS.audio;

  return (
    <Screen>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[16px] text-muted">{longDate(today, language)}</p>
          <h1 className="mt-1 text-[34px] leading-tight font-extrabold tracking-tight truncate">
            {t('Salom', 'Привет', 'Hi')}, {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1.5 rounded-full bg-surface border border-line shrink-0">
          <button
            type="button"
            onClick={() => openModal('notifications')}
            aria-label={t('Bildirishnomalar', 'Уведомления', 'Notifications')}
            className="relative w-12 h-12 rounded-full flex items-center justify-center text-ink"
          >
            <Bell size={22} />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-2.5 right-3 w-2.5 h-2.5 rounded-full bg-coral" />
            )}
          </button>
          <button type="button" onClick={() => setCurrentScreen('profile')} aria-label={t('Profil', 'Профиль', 'Profile')}>
            <Avatar name={user.name || 'A'} seed={user.uid || user.id} size={52} />
          </button>
        </div>
      </header>

      <section className="gm-hero mt-6 p-5">
        <div className="flex items-center gap-4">
          <span className="text-[80px] leading-[0.9] font-extrabold tabular">
            {isPartnerConnected ? sharedStreak : personalStreak}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[20px] font-extrabold">{t('kunlik streak', 'дней подряд', 'day streak')}</p>
            <p className="text-[15px] text-hero-muted truncate">
              {isPartnerConnected
                ? t(`${partnerName} bilan birga`, `вместе с ${partnerName}`, `together with ${partnerName}`)
                : t('yolg‘iz', 'в одиночку', 'solo')}
            </p>
          </div>
          {isPartnerConnected ? (
            <div className="flex -space-x-3 shrink-0">
              <Avatar name={user.name || 'A'} seed={user.uid || user.id} size={52} className="ring-2 ring-[var(--hero-tile-line)]" />
              <Avatar name={activePartner.name} seed={activePartner.id} size={52} className="ring-2 ring-[var(--hero-tile-line)]" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentScreen('matches')}
              className="h-11 px-4 rounded-full bg-invert text-invert-ink text-[14px] font-bold flex items-center gap-1.5 shrink-0"
            >
              <UserPlus size={16} /> {t('Sherik', 'Партнёр', 'Partner')}
            </button>
          )}
        </div>
        <div className="mt-5 flex gap-3">
          <StatTile value={`${doneToday}/${todayTasks.length}`} label={t('siz bugun', 'вы сегодня', 'you today')} />
          {isPartnerConnected && (
            <StatTile
              value={partnerToday ? `${partnerToday.items.length}/${partnerToday.plannedCount || partnerToday.items.length}` : '—'}
              label={t(`${partnerName} bugun`, `${partnerName} сегодня`, `${partnerName} today`)}
            />
          )}
          <StatTile value={trust.score} label={t('trust ball', 'доверие', 'trust')} />
        </div>
      </section>

      <section className="gm-card mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold">{t('Bu hafta', 'Эта неделя', 'This week')}</h2>
          <span className="flex items-center gap-1 text-amber font-bold">
            <Flame size={18} /> <span className="tabular">{personalStreak}</span>
          </span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1">
          {week.map((d, i) => {
            const done = checkedDays.has(d);
            const isToday = d === today;
            return (
              <div
                key={d}
                className={`flex flex-col items-center gap-2 py-2.5 rounded-full ${isToday ? 'bg-accent-soft' : ''}`}
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    done
                      ? 'gm-pill-accent !shadow-none'
                      : isToday
                      ? 'border-2 border-accent'
                      : 'bg-surface-3'
                  }`}
                >
                  {done ? <Check size={20} strokeWidth={3} /> : isToday ? <span className="w-1.5 h-1.5 rounded-full bg-accent" /> : null}
                </span>
                <span className={`text-[14px] ${isToday ? 'font-bold text-ink' : 'text-muted'}`}>{labels[i]}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-8 mb-4 flex items-center justify-between">
        <h2 className="text-[24px] font-extrabold tracking-tight">{t('Bugun', 'Сегодня', 'Today')}</h2>
        <button
          type="button"
          onClick={() => setCurrentScreen('ai')}
          className="flex items-center gap-0.5 text-[16px] font-bold text-accent"
        >
          {t('AI reja', 'AI план', 'AI plan')} <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <Tile onClick={() => openModal('all-tasks')} icon={<ListChecks size={18} />} label={t('Vazifalar', 'Задачи', 'Tasks')}>
          <p className="text-[34px] leading-none font-extrabold tabular">
            {doneToday}
            <span className="text-[22px] text-muted">/{todayTasks.length}</span>
          </p>
        </Tile>

        <Tile onClick={() => setCurrentScreen('checkin')} icon={<Camera size={18} />} label="Check-in" accent>
          {todayCheckIn ? (
            <p className="text-[24px] leading-tight font-extrabold">{t('Yuborildi', 'Отправлен', 'Sent')} ✓</p>
          ) : (
            <p className="text-[34px] leading-none font-extrabold">
              +{checkInPoints}
              <span className="ml-1 text-[18px] font-bold">{t('ball', 'балл', 'pts')}</span>
            </p>
          )}
        </Tile>

        {isPartnerConnected ? (
          <Tile
            onClick={() => {
              setActiveThreadId('');
              setCurrentScreen('chat');
            }}
            icon={<MessageSquare size={18} />} label={partnerName}>
            <p className="text-[17px] leading-snug font-bold line-clamp-2">
              {lastPartnerMessage?.text || t('Salom yozing', 'Напишите привет', 'Say hello')}
            </p>
          </Tile>
        ) : (
          <Tile onClick={() => setCurrentScreen('matches')} icon={<UserPlus size={18} />} label={t('Sherik', 'Партнёр', 'Partner')}>
            <p className="text-[17px] leading-snug font-bold">{t('Mos sherik topish', 'Найти партнёра', 'Find a partner')}</p>
          </Tile>
        )}

        <Tile
          onClick={() => setCurrentScreen('premium')}
          icon={<Trophy size={18} />}
          label={t('Marafon', 'Марафон', 'Challenge')}
          labelClass="!text-amber"
        >
          <p className="text-[17px] leading-snug font-bold line-clamp-2">
            {nextChallenge
              ? `${nextChallenge.title}, ${dayMonth(nextChallenge.startsOn, language)}`
              : t("Challenge'lar va Premium", 'Челленджи и Premium', 'Challenges & Premium')}
          </p>
        </Tile>
      </div>
    </Screen>
  );
};
