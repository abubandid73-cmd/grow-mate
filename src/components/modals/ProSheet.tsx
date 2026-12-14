import React, { useState } from 'react';
import { Check, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TierIcon } from '../common/TierBadge';
import { Segmented } from '../ui';

type Paid = 'pro' | 'ultra';

/** "1/3" and a bar towards PRO, or towards ULTRA; also on the invite window. */
export const ReferralProgress: React.FC<{ towards?: Paid }> = ({ towards }) => {
  const { t, referral, tier } = useApp();
  const goal = towards || (tier === 'free' ? 'pro' : 'ultra');
  const needed = goal === 'ultra' ? referral?.ultraNeeded || 10 : referral?.needed || 3;
  const count = Math.min(referral?.count || 0, needed);
  return (
    <div className="p-5 rounded-[20px] bg-surface-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[15px] font-semibold text-muted">
          {t(`${goal.toUpperCase()} uchun do‘stlar`, `Друзья для ${goal.toUpperCase()}`, `Friends for ${goal.toUpperCase()}`)}
        </p>
        <p className="text-[24px] leading-none font-extrabold tabular">
          {referral ? count : '–'}
          <span className="text-[17px] text-muted">/{needed}</span>
        </p>
      </div>
      <div className="mt-3.5 flex gap-1.5" aria-hidden>
        {Array.from({ length: needed }, (_, i) => (
          <span key={i} className={`h-2.5 flex-1 rounded-full ${i < count ? 'bg-accent' : 'bg-surface-3'}`} />
        ))}
      </div>
    </div>
  );
};

/** What PRO and ULTRA give, and how to get them: by inviting friends, not for money. */
export const ProSheet: React.FC = () => {
  const { t, tier, referral, openModal } = useApp();
  const [shown, setShown] = useState<Paid>(tier === 'free' ? 'pro' : 'ultra');
  const perDay = referral?.aiPerDay || { free: 10, pro: 50, ultra: 150 };
  const needed = shown === 'ultra' ? referral?.ultraNeeded || 10 : referral?.needed || 3;
  const mine = tier === shown || (tier === 'ultra' && shown === 'pro');
  // Only what really works.
  const perks: Record<Paid, string[]> = {
    pro: [
      t('Yangi e’lonlaringiz ro‘yxat boshida, TOP belgisi bilan chiqadi', 'Ваши новые объявления стоят первыми, с меткой ТОП', 'Your new posts come first, marked TOP'),
      t('Sheriklarni yoshi bo‘yicha tanlaysiz', 'Подбор партнёров по возрасту', 'Choose partners by age'),
      t('Profilingizda oltin PRO belgisi', 'Золотой значок PRO в профиле', 'A gold PRO badge on your profile'),
    ],
    ultra: [
      t('Savollaringizga avval kuchliroq AI modeli javob beradi', 'Сначала отвечает более сильная модель AI', 'A stronger AI model answers you first'),
      t('PRO’dagi hamma narsa', 'Всё, что есть в PRO', 'Everything in PRO'),
      t('Profilingizda ULTRA olmosi', 'Алмаз ULTRA в профиле', 'The ULTRA gem on your profile'),
    ],
  };
  return (
    <div className="pt-1 pb-2">
      <Segmented<Paid>
        value={shown}
        onChange={setShown}
        options={[
          { id: 'pro', label: 'PRO' },
          { id: 'ultra', label: 'ULTRA' },
        ]}
      />

      <div className="mt-5 flex items-center gap-4">
        <TierIcon key={shown} tier={shown} size={64} />
        <div className="min-w-0">
          <p className="text-[30px] leading-none font-extrabold tabular">{perDay[shown]}</p>
          <p className="mt-1.5 text-[15px] leading-snug text-muted">
            {t(
              `AI murabbiyga kuniga xabar. Bepulda ${perDay.free} ta.`,
              `сообщений AI-коучу в день. Бесплатно: ${perDay.free}.`,
              `messages a day to the AI coach. Free: ${perDay.free}.`
            )}
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-3">
        {perks[shown].map((p) => (
          <li key={p} className="flex items-start gap-3 text-[16px] leading-snug font-semibold">
            <Check size={20} strokeWidth={3} className="mt-0.5 shrink-0 text-accent" />
            <span>{p}</span>
          </li>
        ))}
      </ul>

      {mine ? (
        <p className="mt-6 p-5 rounded-[20px] bg-accent-soft text-accent text-[16px] font-bold">
          {t(
            `${shown.toUpperCase()} sizda ochiq va doim shunday qoladi.`,
            `${shown.toUpperCase()} у вас открыт навсегда.`,
            `You have ${shown.toUpperCase()}, for good.`
          )}
        </p>
      ) : (
        <>
          <div className="mt-6">
            <ReferralProgress towards={shown} />
          </div>
          <p className="mt-3 text-[14px] leading-snug text-muted">
            {t(
              `Sotilmaydi: ${needed} ta do‘st qo‘shilsa, butunlay ochiladi. Do‘stingiz ilovada yangi bo‘lishi va havolangizni ochishi yoki kodingizni yozishi kerak.`,
              `Не продаётся: откроется навсегда, когда придут друзья (${needed}). Друг должен быть новым в приложении и открыть вашу ссылку или ввести ваш код.`,
              `Not for sale: it opens for good when ${needed} friends join. A friend must be new to the app and open your link or enter your code.`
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
