import React from 'react';
import { Check, Crown, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/** "1/3" and a bar; also on the invite window. */
export const ReferralProgress: React.FC = () => {
  const { t, referral } = useApp();
  const needed = referral?.needed || 3;
  const count = Math.min(referral?.count || 0, needed);
  return (
    <div className="p-5 rounded-[20px] bg-surface-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[15px] font-semibold text-muted">{t('Taklif qilgan do‘stlaringiz', 'Приглашённые друзья', 'Friends you invited')}</p>
        <p className="text-[24px] leading-none font-extrabold tabular">
          {referral ? count : '–'}
          <span className="text-[17px] text-muted">/{needed}</span>
        </p>
      </div>
      <div className="mt-3.5 flex gap-2" aria-hidden>
        {Array.from({ length: needed }, (_, i) => (
          <span key={i} className={`h-2.5 flex-1 rounded-full ${i < count ? 'bg-accent' : 'bg-surface-3'}`} />
        ))}
      </div>
    </div>
  );
};

/** What PRO gives, and how to get it: by inviting friends, not for money. */
export const ProSheet: React.FC = () => {
  const { t, user, openModal } = useApp();
  // Only what really works: task XP, boosted posts, and the filter in Matches.
  const perks = [
    t('Har bir vazifa uchun 2 barobar XP', 'Вдвое больше XP за каждую задачу', 'Double XP for every task'),
    t('Yangi e’lonlaringiz TOP’da va PRO belgisi bilan chiqadi', 'Ваши новые объявления в ТОПе и со значком PRO', 'Your new posts go to the TOP with a PRO mark'),
    t('Sheriklarni yoshi bo‘yicha tanlash', 'Подбор партнёров по возрасту', 'Choose partners by age'),
  ];
  return (
    <div className="pt-1 pb-2">
      <div className="flex items-center gap-4">
        <span className="w-14 h-14 shrink-0 rounded-full bg-amber-soft text-amber flex items-center justify-center">
          <Crown size={26} />
        </span>
        <p className="text-[16px] leading-relaxed text-muted">
          {user.isPro
            ? t('PRO sizda ochiq va doim shunday qoladi.', 'PRO у вас открыт навсегда.', 'You have PRO, for good.')
            : t(
                'PRO sotilmaydi. 3 ta do‘stingizni taklif qiling, u sizga butunlay ochiladi.',
                'PRO не продаётся. Пригласите 3 друзей, и он откроется навсегда.',
                'PRO is not for sale. Invite 3 friends and it is yours for good.'
              )}
        </p>
      </div>

      <ul className="mt-5 space-y-3">
        {perks.map((p) => (
          <li key={p} className="flex items-start gap-3 text-[16px] font-semibold">
            <Check size={20} strokeWidth={3} className="mt-0.5 shrink-0 text-accent" />
            <span>{p}</span>
          </li>
        ))}
      </ul>

      {!user.isPro && (
        <>
          <div className="mt-6">
            <ReferralProgress />
          </div>
          <p className="mt-3 text-[14px] leading-snug text-muted">
            {t(
              'Do‘stingiz ilovaga birinchi marta kirib, havolangizni ochsa yoki kodingizni yozsa, hisobga olinadi.',
              'Друг засчитывается, если он впервые в приложении и открыл вашу ссылку или ввёл ваш код.',
              'A friend counts when they are new to the app and open your link or enter your code.'
            )}
          </p>
          <button
            type="button"
            onClick={() => openModal('invite-friend')}
            className="mt-5 w-full h-14 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2"
          >
            <Send size={19} /> {t('Do‘stni taklif qilish', 'Пригласить друга', 'Invite a friend')}
          </button>
        </>
      )}
    </div>
  );
};
