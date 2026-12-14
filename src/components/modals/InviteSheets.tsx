import React, { useEffect, useState } from 'react';
import { Copy, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Person } from '../../types';
import { areaById, pick } from '../../services/areas';
import { planText } from '../../services/planTexts';
import { inviteUrl, newInviteCode, parseInviteCode, telegramShareUrl } from '../../services/inviteCode';
import { myInviteCode } from '../../services/invite';
import { Avatar } from '../ui';
import { ReferralProgress } from './ProSheet';

/** Shown to the friend who opened an invite link: one tap sends a partner request. */
export const InviteSheet: React.FC<{ person: Person }> = ({ person }) => {
  const { t, language, connectionStates, incomingRequests, sendConnectionRequest, acceptConnectionRequest, closeModal, setCurrentScreen, setActiveThreadId } =
    useApp();
  const name = person.name.split(' ')[0];
  const state = connectionStates[person.id] || 'none';
  const askedMe = incomingRequests.includes(person.id);
  const g = person.growth;
  const goal = g ? [pick(areaById(g.area).label, language), g.levelFrom && g.levelTo ? `${planText(g.levelFrom, language)} → ${planText(g.levelTo, language)}` : ''].filter(Boolean).join(' · ') : '';

  const action =
    state === 'connected'
      ? {
          label: t('Xabar yozish', 'Написать', 'Message'),
          run: () => {
            setActiveThreadId(person.id);
            setCurrentScreen('chat');
          },
        }
      : askedMe
      ? { label: t('Qabul qilish', 'Принять', 'Accept'), run: () => acceptConnectionRequest(person.id) }
      : state === 'pending'
      ? null
      : { label: t("Sheriklik so'rovi yuborish", 'Отправить запрос', 'Send partner request'), run: () => sendConnectionRequest(person.id, person) };

  return (
    <div className="pt-2 pb-2 text-center">
      <div className="flex justify-center">
        <Avatar name={person.name} seed={person.id} size={88} />
      </div>
      <p className="mt-4 text-[24px] font-extrabold leading-tight">{person.name}</p>
      {goal && <p className="mt-1 text-[16px] font-semibold text-muted">{goal}</p>}
      <p className="mt-4 text-[16px] leading-relaxed text-muted">
        {state === 'connected'
          ? t(`${name} bilan allaqachon sheriksiz.`, `Вы с ${name} уже партнёры.`, `You and ${name} are already partners.`)
          : state === 'pending' && !askedMe
          ? t(`So‘rov yuborilgan. ${name} qabul qilishini kuting.`, `Запрос отправлен. Ждём ответа: ${name}.`, `Request sent. Waiting for ${name} to accept.`)
          : t(
              `${name} sizni birga harakat qilishga taklif qildi. Sherik bo‘lsangiz, bir-biringizning check-in’laringizni ko‘rasiz.`,
              `${name} приглашает вас двигаться к цели вместе. Став партнёрами, вы будете видеть чек-ины друг друга.`,
              `${name} invites you to work on your goals together. As partners you see each other's check-ins.`
            )}
      </p>
      <button
        type="button"
        onClick={() => {
          closeModal();
          action?.run();
        }}
        className="mt-6 w-full h-14 rounded-full gm-btn-primary text-[16px]"
      >
        {action ? action.label : t('Tushunarli', 'Понятно', 'Got it')}
      </button>
    </div>
  );
};

/** My own link to send, and a field for a code someone gave me. */
export const InviteFriendSheet: React.FC = () => {
  const { t, user, tier, referral, showToast, openInvite, closeModal } = useApp();
  const uid = user.uid || user.id;
  const [code, setCode] = useState('');
  const [failed, setFailed] = useState(false);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!uid) return;
    let gone = false;
    myInviteCode(uid, newInviteCode)
      .then((c) => !gone && setCode(c))
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [uid]);

  const message = t(
    'Men Grow Mate’da maqsadim ustida ishlayapman. Keling, sherik bo‘lib, har kuni bir-birimizni qo‘llaymiz!',
    'Я иду к своей цели в Grow Mate. Давай станем партнёрами и будем поддерживать друг друга каждый день!',
    'I am working on my goal in Grow Mate. Let’s be partners and keep each other going every day!'
  );
  const theirs = parseInviteCode(typed);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl(code));
      showToast(t('Havola nusxalandi', 'Ссылка скопирована', 'Link copied'));
    } catch {
      showToast(t('Nusxalab bo‘lmadi', 'Не удалось скопировать', 'Could not copy'));
    }
  };

  return (
    <div className="pt-1 pb-2">
      <p className="text-[16px] leading-relaxed text-muted">
        {t(
          'Havolani do‘stingizga yoki guruhga yuboring. Ochgan odam sizga so‘rov yuboradi, siz qabul qilasiz.',
          'Отправьте ссылку другу или в группу. Кто откроет, пришлёт вам запрос, а вы решите, принять ли его.',
          'Send the link to a friend or a group. Whoever opens it sends you a request, and you accept it.'
        )}
      </p>
      {tier !== 'ultra' && (
        <div className="mt-5">
          <ReferralProgress />
          <p className="mt-2.5 text-[14px] leading-snug text-muted">
            {tier === 'free'
              ? t(`${referral?.needed || 3} ta yangi do‘st qo‘shilsa, sizga PRO butunlay ochiladi.`, `Новых друзей для PRO: ${referral?.needed || 3}. Он откроется навсегда.`, `When ${referral?.needed || 3} new friends join, PRO is yours for good.`)
              : t(`${referral?.ultraNeeded || 10} ta yangi do‘st qo‘shilsa, sizga ULTRA butunlay ochiladi.`, `Новых друзей для ULTRA: ${referral?.ultraNeeded || 10}. Он откроется навсегда.`, `When ${referral?.ultraNeeded || 10} new friends join, ULTRA is yours for good.`)}
          </p>
        </div>
      )}
      {failed ? (
        <p className="mt-5 p-4 rounded-[20px] bg-coral-soft text-coral text-[15px] font-semibold">
          {t('Havola yaratilmadi. Internetni tekshirib, qayta oching.', 'Ссылка не создана. Проверьте интернет и откройте снова.', 'No link yet. Check your connection and open this again.')}
        </p>
      ) : (
        <>
          <div className="mt-5 p-5 rounded-[20px] bg-surface-2 text-center">
            <p className="text-[14px] font-semibold text-muted">{t('Sizning kodingiz', 'Ваш код', 'Your code')}</p>
            <p className="mt-1 text-[30px] leading-tight font-extrabold tracking-[0.12em] tabular">{code || '········'}</p>
          </div>
          <button
            type="button"
            disabled={!code}
            onClick={() => window.open(telegramShareUrl(inviteUrl(code), message), '_blank')}
            className="mt-4 w-full h-14 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send size={19} /> {t('Telegram orqali yuborish', 'Отправить в Telegram', 'Send on Telegram')}
          </button>
          <button
            type="button"
            disabled={!code}
            onClick={copy}
            className="mt-2.5 w-full h-14 rounded-full gm-btn-secondary text-[16px] flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Copy size={19} /> {t('Havolani nusxalash', 'Скопировать ссылку', 'Copy link')}
          </button>
        </>
      )}

      <div className="mt-7">
        <label className="gm-label" htmlFor="invite-code">
          {t('Sizga kod berishganmi?', 'Вам дали код?', 'Got a code from someone?')}
        </label>
        <div className="flex gap-2">
          <input
            id="invite-code"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="ABCD2345"
            autoCapitalize="characters"
            autoComplete="off"
            className="flex-1 min-w-0 gm-input"
          />
          <button
            type="button"
            disabled={!theirs}
            onClick={() => {
              closeModal();
              openInvite(theirs);
            }}
            className="h-14 px-6 rounded-full gm-btn-secondary text-[16px] disabled:opacity-50"
          >
            {t('Ochish', 'Открыть', 'Open')}
          </button>
        </div>
      </div>
    </div>
  );
};
