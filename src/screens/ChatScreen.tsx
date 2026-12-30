import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Image as ImageIcon, LogOut, MoreVertical, Pencil, Plus, Sparkles, Users, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CheckIn, ThreadMessage } from '../types';
import { checkInMinutes, TRUST_RULES, toDateKey, weekDays } from '../services/growth';
import { relativeDay, withoutEmoji } from '../services/format';
import { getDirectThreadId, getGoalGroupThreadId, resolveProofUrl } from '../services/firestoreSync';
import { Avatar } from '../components/ui';
import { ChatListScreen } from './ChatListScreen';

const isGroupThread = (id: string) => id.startsWith('post_group__') || id.startsWith('team-') || id.startsWith('grp__');

const CheckInCard: React.FC<{
  checkIn: CheckIn | undefined;
  fallbackText: string;
  mine: boolean;
  onVerify: () => Promise<void>;
}> = ({ checkIn, fallbackText, mine, onVerify }) => {
  const { t } = useApp();
  const [verifying, setVerifying] = useState(false);
  const [proofSrc, setProofSrc] = useState('');
  useEffect(() => {
    let alive = true;
    setProofSrc('');
    if (checkIn?.proofUrl) {
      resolveProofUrl(checkIn.proofUrl)
        .then((src) => alive && setProofSrc(src))
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [checkIn?.proofUrl]);
  if (!checkIn) {
    return <div className="gm-card px-5 py-4 text-[16px]">{fallbackText}</div>;
  }
  const headline = checkIn.items[0]?.skill || checkIn.items[0]?.title || 'Check-in';
  const isImage = proofSrc && (checkIn.proofType === 'photo' || checkIn.proofType === 'screen');

  return (
    <div className="gm-card gm-card-accent p-4 w-full">
      <div className="flex items-center justify-between px-1">
        <span className="flex items-center gap-1.5 text-[16px] font-bold text-accent">
          <Check size={18} strokeWidth={3} /> Check-in · {headline}
        </span>
        {checkIn.proofType !== 'none' && <span className="text-[16px] font-extrabold text-amber">+{TRUST_RULES.proof}</span>}
      </div>

      {isImage ? (
        <img src={proofSrc} alt="" className="mt-3 w-full max-h-72 object-cover rounded-[18px]" />
      ) : checkIn.proofType === 'audio' && proofSrc ? (
        <audio src={proofSrc} controls className="mt-3 w-full" />
      ) : (
        <div className="mt-3 rounded-[18px] p-4 bg-surface-2 flex items-center gap-2 text-[15px] text-muted">
          <ImageIcon size={18} />{' '}
          {checkIn.proofUrl && checkIn.proofType !== 'none'
            ? t('isbot yuklanmoqda…', 'загрузка…', 'loading proof…')
            : t('isbotsiz', 'без доказательства', 'no proof')}
        </div>
      )}

      <ul className="mt-3 px-1 space-y-1 text-[15px]">
        {checkIn.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className="truncate">{it.title}</span>
            <span className="text-muted tabular shrink-0">{it.minutes} {t('daq', 'мин', 'min')}</span>
          </li>
        ))}
      </ul>

      {checkIn.verifiedBy ? (
        <p className="mt-3 h-12 rounded-full bg-accent-soft text-accent text-[15px] font-bold flex items-center justify-center gap-1.5">
          <Check size={18} strokeWidth={3} /> {t('Tasdiqlandi', 'Подтверждено', 'Verified')}
        </p>
      ) : mine ? (
        <p className="mt-3 text-center text-[14px] text-muted">{t('Sherik tasdig‘i kutilmoqda', 'Ждёт подтверждения', 'Waiting for partner')}</p>
      ) : (
        checkIn.proofType !== 'none' && (
          <button
            type="button"
            disabled={verifying}
            onClick={async () => {
              setVerifying(true);
              try {
                await onVerify();
              } finally {
                setVerifying(false);
              }
            }}
            className="mt-3 w-full h-14 rounded-full bg-invert text-invert-ink text-[16px] font-bold disabled:opacity-60"
          >
            {t('Isbotni tasdiqlayman', 'Подтверждаю', 'I confirm the proof')}
          </button>
        )
      )}
    </div>
  );
};

/** The chat tab: the chat list, or one conversation when a chat is open. */
export const ChatScreen: React.FC = () => {
  const { activeThreadId, partners, people } = useApp();
  const isGroup = Boolean(activeThreadId && isGroupThread(activeThreadId));
  const person = !isGroup && activeThreadId
    ? partners.find((p) => p.id === activeThreadId) || people.find((p) => p.id === activeThreadId)
    : undefined;
  if (!isGroup && !person) return <ChatListScreen />;
  return <Conversation key={activeThreadId} threadId={activeThreadId} />;
};

const Conversation: React.FC<{ threadId: string }> = ({ threadId }) => {
  const {
    t,
    language,
    user,
    today,
    goalPosts,
    teams,
    people,
    partners,
    partnerGroups,
    threadMessages,
    sendThreadMessage,
    myCheckIns,
    partnerCheckInsOf,
    partnerTrustOf,
    sharedStreakWith,
    verifyPartnerCheckIn,
    setActiveThreadId,
    setCurrentScreen,
    openModal,
    markRoomRead,
    leavePartnerGroup,
    toggleJoinTeam,
  } = useApp();

  const [input, setInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const myUid = user.uid || user.id;

  const groupId = isGroupThread(threadId) ? threadId : '';
  const partnerGroup = partnerGroups.find((g) => g.roomId === groupId);
  const groupTitle = useMemo(() => {
    if (!groupId) return '';
    if (partnerGroup) return partnerGroup.name;
    const post = goalPosts.find((p) => getGoalGroupThreadId(p.id) === groupId);
    return post?.title || teams.find((tm) => tm.id === groupId)?.name || t('Guruh', 'Группа', 'Group');
  }, [groupId, partnerGroup, goalPosts, teams]);
  const club = teams.find((tm) => tm.id === groupId);
  const inClub = Boolean(club?.memberIds.includes(myUid));
  const groupSubtitle = partnerGroup
    ? partnerGroup.memberIds
        .filter((id) => id !== myUid)
        .map((id) => (people.find((p) => p.id === id)?.name || partnerGroup.memberNames[id] || '').split(' ')[0])
        .filter(Boolean)
        .join(', ')
    : club
    ? `${t('a’zolar', 'участников', 'members')} ${club.memberIds.length}/${club.capacity}`
    : '';
  const leave = (action: () => void) => () => {
    if (window.confirm(t('Guruhdan chiqasizmi?', 'Выйти из группы?', 'Leave this group?'))) action();
  };
  const groupMenu: { label: string; icon: React.ReactNode; run: () => void; danger?: boolean }[] = partnerGroup
    ? [{ label: t('Guruhdan chiqish', 'Выйти из группы', 'Leave group'), icon: <LogOut size={18} />, run: leave(() => leavePartnerGroup(partnerGroup.roomId)), danger: true }]
    : club && !inClub
    ? [{ label: t('Klubga qo‘shilish', 'Вступить в клуб', 'Join the club'), icon: <Plus size={18} />, run: () => toggleJoinTeam(club.id) }]
    : club
    ? [
        { label: t('Sherik qo‘shish', 'Добавить партнёра', 'Add a partner'), icon: <UserPlus size={18} />, run: () => openModal('invite-member', club) },
        club.ownerId === myUid
          ? { label: t('Tahrirlash', 'Редактировать', 'Edit'), icon: <Pencil size={18} />, run: () => openModal('edit-team', club) }
          : { label: t('Klubdan chiqish', 'Выйти из клуба', 'Leave the club'), icon: <LogOut size={18} />, run: leave(() => toggleJoinTeam(club.id)), danger: true },
      ]
    : [];

  // 1:1 chat: the person on the other side, and whether they are still a partner.
  const dmPerson = groupId ? undefined : partners.find((p) => p.id === threadId) || people.find((p) => p.id === threadId);
  const isPartner = Boolean(dmPerson && partners.some((p) => p.id === dmPerson.id));
  const theirCheckIns = dmPerson ? partnerCheckInsOf(dmPerson.id) : [];
  const theirTrust = dmPerson && isPartner ? partnerTrustOf(dmPerson.id) : null;

  const roomId = groupId || (dmPerson ? getDirectThreadId(myUid, dmPerson.id) : '');
  const messages: ThreadMessage[] = threadMessages[threadId] || (roomId ? threadMessages[roomId] : undefined) || [];

  // By id, not by count: a long chat always holds the newest 100, so its length stops changing.
  const lastMessageId = messages[messages.length - 1]?.id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
    if (roomId) markRoomRead(roomId);
  }, [lastMessageId, roomId]);

  const send = () => {
    if (!input.trim()) return;
    sendThreadMessage(threadId, input.trim());
    setInput('');
  };

  const back = () => setActiveThreadId('');

  const partnerName = dmPerson?.name.split(' ')[0] || '';
  const myToday = myCheckIns.find((c) => c.date === today);
  const partnerToday = theirCheckIns.find((c) => c.date === today);
  const fraction = (c?: CheckIn) => (c ? `${c.items.length}/${c.plannedCount || c.items.length}` : '0');
  const week = weekDays(today);
  const weekMinutes = myCheckIns.filter((c) => week.includes(c.date)).reduce((s, c) => s + checkInMinutes(c), 0);
  const weekTarget = user.growth?.weeklyTargetMinutes || 0;
  const weekPct = weekTarget > 0 ? Math.min(100, Math.round((weekMinutes / weekTarget) * 100)) : 0;

  const findCheckIn = (m: ThreadMessage) =>
    m.kind === 'checkin' && m.checkInDate
      ? (m.authorId === myUid ? myCheckIns : partnerCheckInsOf(m.authorId)).find((c) => c.date === m.checkInDate)
      : undefined;

  let lastDay = '';

  return (
    <div className="relative h-[100dvh] flex flex-col">
      <div className="relative shrink-0 px-5 pt-[max(16px,env(safe-area-inset-top))]">
        <div className="gm-nav rounded-full p-2 pr-3 flex items-center gap-3">
          <button type="button" onClick={back} aria-label={t('Orqaga', 'Назад', 'Back')} className="w-12 h-12 rounded-full flex items-center justify-center">
            <ChevronLeft size={24} />
          </button>
          {groupId ? (
            <>
              <span className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <Users size={24} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[20px] font-extrabold truncate">{groupTitle}</p>
                {groupSubtitle && <p className="text-[14px] text-muted truncate">{groupSubtitle}</p>}
              </div>
              {groupMenu.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-label={t('Ko‘proq', 'Ещё', 'More')}
                    aria-expanded={menuOpen}
                    className="w-11 h-11 rounded-full flex items-center justify-center"
                  >
                    <MoreVertical size={22} />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-12 z-20 gm-card p-1.5 min-w-[200px]">
                      {groupMenu.map((m) => (
                        <button
                          key={m.label}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            m.run();
                          }}
                          className={`w-full h-12 px-4 rounded-[16px] flex items-center gap-2.5 font-bold text-[16px] whitespace-nowrap ${m.danger ? 'text-coral' : ''}`}
                        >
                          {m.icon} {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : dmPerson ? (
            <>
              <Avatar name={dmPerson.name} seed={dmPerson.id} size={56} />
              <div className="flex-1 min-w-0">
                <p className="text-[21px] font-extrabold truncate">{partnerName}</p>
                <p className="text-[14px] font-semibold text-accent">
                  {isPartner
                    ? `${t('ishonch', 'доверие', 'trust')} ${theirTrust?.score ?? dmPerson.trust ?? 100}`
                    : t('sherik emas', 'не партнёр', 'not a partner')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openModal('partner-profile', dmPerson)}
                aria-label={t('Ko‘proq', 'Ещё', 'More')}
                className="w-11 h-11 rounded-full flex items-center justify-center"
              >
                <MoreVertical size={22} />
              </button>
            </>
          ) : null}
        </div>

        {/* One card with three columns: the numbers stay, the chat gets more room. */}
        {dmPerson && isPartner && (
          <div className="mt-3 gm-card rounded-[20px] py-2.5 grid grid-cols-3 divide-x divide-line">
            {[
              { v: `${sharedStreakWith(dmPerson.id)} ${t('kun', 'дн', 'd')}`, l: t('ketma-ket', 'подряд', 'streak') },
              { v: `${fraction(myToday)} · ${fraction(partnerToday)}`, l: t('bugun', 'сегодня', 'today') },
              { v: `${weekPct}%`, l: t('hafta rejasi', 'план недели', 'week plan') },
            ].map((s) => (
              <div key={s.l} className="px-4 min-w-0">
                <p className="text-[18px] leading-tight font-extrabold tabular truncate">{s.v}</p>
                <p className="text-[13px] text-muted truncate">{s.l}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="relative flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-4 space-y-3">
        {messages.length === 0 && (
          <p className="pt-16 text-center text-[15px] text-muted">
            {t('Birinchi xabarni yozing', 'Напишите первое сообщение', 'Write the first message')}
          </p>
        )}
        {messages.map((m) => {
          const mine = m.authorId === myUid;
          const day = toDateKey(new Date(m.createdAt));
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <React.Fragment key={m.id}>
              {showDay && (
                <p className="pt-4 pb-1 text-center text-[14px] font-semibold text-muted">{relativeDay(day, today, language)}</p>
              )}
              {m.kind === 'checkin' ? (
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className="w-[88%]">
                    <CheckInCard
                      checkIn={findCheckIn(m)}
                      fallbackText={m.text}
                      mine={mine}
                      onVerify={() => verifyPartnerCheckIn(m.checkInDate!, m.authorId)}
                    />
                  </div>
                </div>
              ) : m.kind === 'ai' || m.isSystem ? (
                <div className="rounded-[24px] p-4 bg-blue-soft border border-line text-[16px] leading-relaxed flex gap-2.5">
                  <Sparkles size={18} className="text-blue shrink-0 mt-1" />
                  <p>
                    <b>Grow Mate:</b> {m.isSystem ? withoutEmoji(m.text) : m.text}
                  </p>
                </div>
              ) : (
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] px-5 py-3.5 text-[17px] leading-snug ${
                      mine
                        ? 'gm-pill-accent !shadow-none rounded-[24px] rounded-br-[8px]'
                        : 'bg-surface border border-line rounded-[24px] rounded-bl-[8px]'
                    }`}
                  >
                    {groupId && !mine && m.authorName && (
                      <p className="mb-1 text-[13px] font-bold text-accent">{m.authorName}</p>
                    )}
                    {m.text}
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="relative shrink-0 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-2">
        <div className="gm-nav rounded-full p-2 flex items-center gap-2">
          {isPartner && (
            <button
              type="button"
              onClick={() => setCurrentScreen('checkin')}
              aria-label="Check-in"
              className="w-14 h-14 shrink-0 rounded-full bg-surface-3 flex items-center justify-center"
            >
              <Plus size={24} />
            </button>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder={t('Xabar yozing...', 'Напишите сообщение...', 'Write a message...')}
            className="flex-1 min-w-0 h-14 px-3 bg-transparent text-[17px] focus:outline-none"
          />
          <button
            type="button"
            onClick={send}
            disabled={!input.trim()}
            aria-label={t('Yuborish', 'Отправить', 'Send')}
            className="w-14 h-14 shrink-0 rounded-full gm-pill-accent !shadow-none flex items-center justify-center disabled:opacity-60"
          >
            <ArrowRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};
