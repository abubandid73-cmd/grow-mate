import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Image as ImageIcon, MoreVertical, Plus, Sparkles, UserPlus, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CheckIn, ThreadMessage } from '../types';
import { checkInMinutes, PROOF_POINTS, toDateKey, weekDays } from '../services/growth';
import { relativeDay } from '../services/format';
import { getGoalGroupThreadId, resolveProofUrl } from '../services/firestoreSync';
import { Avatar, PrimaryButton, Screen } from '../components/ui';

const isGroupThread = (id: string) => id.startsWith('post_group__') || id.startsWith('team-');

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
        <span className="text-[16px] font-extrabold text-amber">+{PROOF_POINTS[checkIn.proofType]}</span>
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

export const ChatScreen: React.FC = () => {
  const {
    t,
    language,
    user,
    today,
    goalPosts,
    teams,
    activePartner,
    isPartnerConnected,
    threadMessages,
    activeThreadId,
    sendThreadMessage,
    myCheckIns,
    partnerCheckIns,
    partnerTrust,
    sharedStreak,
    verifyPartnerCheckIn,
    navigateBack,
    setCurrentScreen,
    openModal,
  } = useApp();

  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const myUid = user.uid || user.id;

  const groupId = activeThreadId && isGroupThread(activeThreadId) ? activeThreadId : '';
  const groupTitle = useMemo(() => {
    if (!groupId) return '';
    const post = goalPosts.find((p) => getGoalGroupThreadId(p.id) === groupId);
    return post?.title || teams.find((tm) => tm.id === groupId)?.name || t('Guruh', 'Группа', 'Group');
  }, [groupId, goalPosts, teams]);

  const threadKey = groupId || (isPartnerConnected ? activePartner.id : '');
  const messages: ThreadMessage[] = threadKey ? threadMessages[threadKey] || [] : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  const send = () => {
    if (!input.trim() || !threadKey) return;
    sendThreadMessage(threadKey, input.trim());
    setInput('');
  };

  if (!threadKey) {
    return (
      <Screen withNav={false} className="min-h-[100dvh] flex flex-col">
        <button type="button" onClick={navigateBack} aria-label={t('Orqaga', 'Назад', 'Back')} className="w-14 h-14 rounded-full bg-surface-2 border border-line flex items-center justify-center">
          <ChevronLeft size={24} />
        </button>
        <div className="my-auto text-center">
          <div className="mx-auto w-20 h-20 rounded-full bg-accent-soft text-accent flex items-center justify-center">
            <UserPlus size={34} />
          </div>
          <h1 className="mt-6 text-[30px] font-extrabold tracking-tight">{t('Hali sherik yo‘q', 'Пока нет партнёра', 'No partner yet')}</h1>
          <p className="mt-2 text-[16px] text-muted">
            {t('Sherik topilgach, shu yerda kunlik check-in va suhbat bo‘ladi.', 'Когда найдёте партнёра, здесь будут чат и check-in.', 'Once you have a partner, your chat and daily check-ins live here.')}
          </p>
        </div>
        <PrimaryButton onClick={() => setCurrentScreen('matches')}>
          {t('Sherik topish', 'Найти партнёра', 'Find a partner')} <ArrowRight size={22} />
        </PrimaryButton>
      </Screen>
    );
  }

  const partnerName = activePartner?.name.split(' ')[0] || '';
  const myToday = myCheckIns.find((c) => c.date === today);
  const partnerToday = partnerCheckIns.find((c) => c.date === today);
  const fraction = (c?: CheckIn) => (c ? `${c.items.length}/${c.plannedCount || c.items.length}` : '0');
  const week = weekDays(today);
  const weekMinutes = myCheckIns.filter((c) => week.includes(c.date)).reduce((s, c) => s + checkInMinutes(c), 0);
  const weekTarget = user.growth?.weeklyTargetMinutes || 0;
  const weekPct = weekTarget > 0 ? Math.min(100, Math.round((weekMinutes / weekTarget) * 100)) : 0;

  const findCheckIn = (m: ThreadMessage) =>
    m.kind === 'checkin' && m.checkInDate
      ? (m.authorId === myUid ? myCheckIns : partnerCheckIns).find((c) => c.date === m.checkInDate)
      : undefined;

  let lastDay = '';

  return (
    <div className="relative h-[100dvh] flex flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{ background: 'radial-gradient(60% 50% at 10% 0%, var(--glow-green), transparent 70%), radial-gradient(40% 50% at 100% 25%, var(--glow-blue), transparent 72%)' }}
      />

      <div className="relative shrink-0 px-5 pt-[max(16px,env(safe-area-inset-top))]">
        <div className="gm-nav rounded-full p-2 pr-3 flex items-center gap-3">
          <button type="button" onClick={navigateBack} aria-label={t('Orqaga', 'Назад', 'Back')} className="w-12 h-12 rounded-full flex items-center justify-center">
            <ChevronLeft size={24} />
          </button>
          {groupId ? (
            <>
              <span className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <Users size={24} />
              </span>
              <p className="flex-1 min-w-0 text-[20px] font-extrabold truncate">{groupTitle}</p>
            </>
          ) : (
            <>
              <Avatar name={activePartner.name} seed={activePartner.id} size={56} />
              <div className="flex-1 min-w-0">
                <p className="text-[21px] font-extrabold truncate">{partnerName}</p>
                <p className="text-[14px] font-semibold text-accent">
                  {t('ishonch', 'доверие', 'trust')} {partnerTrust?.score ?? activePartner.trust ?? 100}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openModal('partner-profile', activePartner)}
                aria-label={t('Ko‘proq', 'Ещё', 'More')}
                className="w-11 h-11 rounded-full flex items-center justify-center"
              >
                <MoreVertical size={22} />
              </button>
            </>
          )}
        </div>

        {!groupId && (
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {[
              { v: `${sharedStreak} ${t('kun', 'дн', 'd')}`, l: t('ketma-ket', 'подряд', 'streak') },
              { v: `${fraction(myToday)} · ${fraction(partnerToday)}`, l: t('bugun', 'сегодня', 'today') },
              { v: `${weekPct}%`, l: t('hafta rejasi', 'план недели', 'week plan') },
            ].map((s) => (
              <div key={s.l} className="gm-card rounded-[20px] px-4 py-3">
                <p className="text-[20px] font-extrabold tabular truncate">{s.v}</p>
                <p className="text-[13px] text-muted">{s.l}</p>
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
                      onVerify={() => verifyPartnerCheckIn(m.checkInDate!)}
                    />
                  </div>
                </div>
              ) : m.kind === 'ai' || m.isSystem ? (
                <div className="rounded-[24px] p-4 bg-blue-soft border border-line text-[16px] leading-relaxed flex gap-2.5">
                  <Sparkles size={18} className="text-blue shrink-0 mt-1" />
                  <p>
                    <b>{t('AI yordamchi', 'AI помощник', 'AI assistant')}:</b> {m.text}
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
          {!groupId && (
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
