import React from 'react';
import { Bell, Camera, Check, ChevronRight, Flame, ListChecks, MessageSquare, UserPlus } from 'lucide-react';
import { useApp, MAX_PARTNERS } from '../context/AppContext';
import { TRUST_RULES, weekDays } from '../services/growth';
import { longDate, shortWeekdays } from '../services/format';
import { Avatar, IconButton, Screen, StatTile } from '../components/ui';
import { LiquidFlame } from '../components/common/LiquidFlame';
import { UpdateNotice } from '../components/common/UpdateNotice';

const Tile: React.FC<{
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  accent?: boolean;
  labelClass?: string;
  /** Shown right after the label. */
  aside?: React.ReactNode;
}> = ({ onClick, icon, label, children, accent, labelClass = '', aside }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full text-left p-5 rounded-[20px] min-h-[124px] flex flex-col active:scale-[0.98] transition-transform ${
      accent ? 'gm-pill-accent !shadow-none' : 'gm-card'
    }`}
  >
    <span className={`flex items-center gap-2 text-[16px] font-semibold ${accent ? '' : 'text-muted'} ${labelClass}`}>
      {icon}
      {label}
      {aside}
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
    partners,
    chatList,
    isPartnerConnected,
    partnerCheckIns,
    todayCheckIn,
    myCheckIns,
    sharedStreak,
    personalStreak,
    trust,
    threadMessages,
    unreadNotificationCount,
    openModal,
    setCurrentScreen,
    setActiveThreadId,
  } = useApp();

  const partnerName = isPartnerConnected ? activePartner.name.split(' ')[0] : '';

  const todayTasks = tasks.filter((tk) => tk.date === today);
  const doneToday = todayTasks.filter((tk) => tk.completed).length;
  const partnerToday = partnerCheckIns.find((c) => c.date === today);

  const week = weekDays(today);
  const checkedDays = new Set(myCheckIns.map((c) => c.date));
  const weekDone = week.filter((d) => checkedDays.has(d)).length;
  const labels = shortWeekdays(language);

  const partnerThread = isPartnerConnected ? threadMessages[activePartner.id] || [] : [];
  const lastPartnerMessage = [...partnerThread].reverse().find((m) => m.authorId === activePartner?.id && m.kind !== 'checkin');
  // With several partners the tile shows the newest 1:1 message and opens the chat list.
  const latestPartnerChat = chatList.find((c) => c.kind === 'dm' && c.lastMessage);
  const otherPartners = partners.filter((p) => p.id !== activePartner?.id);
  const streakDays = isPartnerConnected ? sharedStreak : personalStreak;

  return (
    <Screen>
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCurrentScreen('profile')}
          aria-label={t('Profil', 'Профиль', 'Profile')}
          className="min-w-0 rounded-full flex items-center gap-3 active:scale-[0.97] transition-transform"
        >
          <Avatar name={user.name || 'A'} seed={user.uid || user.id} size={56} />
          <span className="min-w-0 truncate text-[20px] font-extrabold tracking-tight">{user.name}</span>
        </button>
        <IconButton
          label={t('Bildirishnomalar', 'Уведомления', 'Notifications')}
          onClick={() => openModal('notifications')}
          className="relative"
        >
          <Bell size={22} />
          {unreadNotificationCount > 0 && (
            <span className="absolute top-3.5 right-4 w-2.5 h-2.5 rounded-full bg-coral" />
          )}
        </IconButton>
      </header>

      <UpdateNotice />

      <section className="gm-hero mt-6 p-5">
        <div className="flex items-center gap-3">
          <LiquidFlame
            level={weekDone / 7}
            label={t(`Bu hafta ${weekDone}/7 kun`, `На этой неделе ${weekDone}/7 дней`, `${weekDone}/7 days this week`)}
          />
          <div className="flex-1 min-w-0">
            {/* The faces share the row with the number, so any number of partners leaves the words clear. */}
            <div className="flex items-center justify-between gap-2">
              <p className="text-[44px] leading-none font-extrabold tabular">{streakDays}</p>
              {isPartnerConnected ? (
                <div className={`flex shrink-0 ${otherPartners.length ? '-space-x-3' : '-space-x-2.5'}`}>
                  {/* Smaller faces with more partners, so the row never covers the streak label. */}
                  <Avatar name={user.name || 'A'} seed={user.uid || user.id} size={otherPartners.length ? 34 : 44} className="ring-2 ring-[var(--hero-tile-line)]" />
                  {[activePartner, ...otherPartners].map((p) => (
                    <Avatar key={p.id} name={p.name} seed={p.id} size={otherPartners.length ? 34 : 44} className="ring-2 ring-[var(--hero-tile-line)]" />
                  ))}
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
            <p className="mt-1 text-[17px] font-extrabold leading-tight whitespace-nowrap">
              {t('kun ketma-ket', 'дней подряд', 'day streak')}
            </p>
            <p className="text-[15px] text-hero-muted truncate">
              {/* The partner's name always shows; alone, a zero streak invites to start instead of "solo". */}
              {isPartnerConnected
                ? t(`${partnerName} bilan`, `с ${partnerName}`, `with ${partnerName}`) +
                  (otherPartners.length ? ` · +${otherPartners.length}` : '')
                : streakDays === 0 && !todayCheckIn
                ? t('Bugun boshlang', 'Начните сегодня', 'Start today')
                : t('yolg‘iz', 'в одиночку', 'solo')}
            </p>
          </div>
        </div>
        <div className="mt-5 flex gap-3">
          <StatTile
            value={
              todayCheckIn
                ? `${todayCheckIn.items.length}/${todayCheckIn.plannedCount || todayCheckIn.items.length}`
                : todayTasks.length
                ? `${doneToday}/${todayTasks.length}`
                : '—'
            }
            label={t('Siz bugun', 'Вы сегодня', 'You today')}
          />
          {isPartnerConnected && (
            <StatTile
              value={partnerToday ? `${partnerToday.items.length}/${partnerToday.plannedCount || partnerToday.items.length}` : '—'}
              label={t('Sherik bugun', 'Партнёр сегодня', 'Partner today')}
            />
          )}
          <StatTile value={trust.score} label={t('Ishonch', 'Доверие', 'Trust')} />
        </div>
      </section>

      <section className="gm-card mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold">{t('Bu hafta', 'Эта неделя', 'This week')}</h2>
          <span className="flex items-center gap-1 text-accent font-bold">
            <Flame size={18} fill="currentColor" /> <span className="tabular">{personalStreak}</span>
          </span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1">
          {week.map((d, i) => {
            const done = checkedDays.has(d);
            const isToday = d === today;
            return (
              <button
                type="button"
                key={d}
                onClick={() => openModal('day', d)}
                aria-label={longDate(d, language)}
                className="flex flex-col items-center gap-2 py-1 active:scale-95 transition-transform"
              >
                <span className={`text-[14px] ${isToday ? 'font-bold text-ink' : 'text-muted'}`}>{labels[i]}</span>
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    done
                      ? 'gm-pill-accent !shadow-none'
                      : isToday
                      ? 'border-2 border-accent'
                      : d < today
                      ? 'bg-surface-2'
                      : 'border-2 border-line-strong'
                  }`}
                >
                  {done ? <Check size={20} strokeWidth={3} /> : isToday ? <Flame size={18} fill="currentColor" className="text-accent" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-7 mb-4 flex items-center justify-between">
        <h2 className="text-[24px] font-extrabold tracking-tight">{t('Bugun', 'Сегодня', 'Today')}</h2>
        {user.growth && (
          <button
            type="button"
            onClick={() => setCurrentScreen('ai')}
            className="flex items-center gap-1 text-[16px] font-bold text-accent"
          >
            <ListChecks size={17} /> {t('Rejam', 'Мой план', 'My plan')} <ChevronRight size={18} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div className="col-span-2">
          {/* "+1" sits next to the label: the right edge is where the AI button may rest. */}
          <Tile
            onClick={() => setCurrentScreen('checkin')}
            icon={<Camera size={18} />}
            label="Check-in"
            accent
            aside={todayCheckIn ? undefined : <span className="px-2.5 py-0.5 rounded-full bg-black/10 text-[15px] font-extrabold">+{TRUST_RULES.proof}</span>}
          >
            {todayCheckIn ? (
              <p className="text-[26px] leading-tight font-extrabold pr-14">
                {t('Bugungi check-in yuborildi', 'Чек-ин отправлен', 'Today’s check-in sent')} <Check size={26} strokeWidth={3} className="inline align-[-4px]" />
              </p>
            ) : (
              <p className="text-[26px] leading-tight font-extrabold pr-14">
                {t('Bugun nima qildingiz?', 'Что сделали сегодня?', 'What did you do today?')}
              </p>
            )}
          </Tile>
        </div>

        <Tile onClick={() => openModal('all-tasks')} icon={<ListChecks size={18} />} label={t('Vazifalar', 'Задачи', 'Tasks')}>
          <p className="text-[34px] leading-none font-extrabold tabular">
            {doneToday}
            <span className="text-[22px] text-muted">/{todayTasks.length}</span>
          </p>
        </Tile>

        {partners.length > 1 ? (
          <Tile
            onClick={() => {
              setActiveThreadId('');
              setCurrentScreen('chat');
            }}
            icon={<MessageSquare size={18} />}
            label={`${t('Sheriklar', 'Партнёры', 'Partners')} ${partners.length}/${MAX_PARTNERS}`}
          >
            <p className="text-[17px] leading-snug font-bold line-clamp-2">
              {latestPartnerChat
                ? `${latestPartnerChat.title.split(' ')[0]}: ${latestPartnerChat.lastMessage}`
                : t('Salom yozing', 'Напишите привет', 'Say hello')}
            </p>
          </Tile>
        ) : isPartnerConnected ? (
          <Tile
            onClick={() => {
              setActiveThreadId(activePartner.id);
              setCurrentScreen('chat');
            }}
            icon={<MessageSquare size={18} />}
            label={partnerName}
          >
            <p className="text-[17px] leading-snug font-bold line-clamp-2">
              {lastPartnerMessage?.text || t('Salom yozing', 'Напишите привет', 'Say hello')}
            </p>
          </Tile>
        ) : (
          <Tile onClick={() => setCurrentScreen('matches')} icon={<UserPlus size={18} />} label={t('Sherik', 'Партнёр', 'Partner')}>
            <p className="text-[17px] leading-snug font-bold">{t('Mos sherik topish', 'Найти партнёра', 'Find a partner')}</p>
          </Tile>
        )}
      </div>
      {/* Room to scroll the last cards above the AI button and the navigation. */}
      <div className="h-14" aria-hidden />
    </Screen>
  );
};
