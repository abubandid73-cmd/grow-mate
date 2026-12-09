import React, { useState } from 'react';
import { Check, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { dayMonth, formatUzs } from '../services/format';
import { BackButton, Screen, Segmented } from '../components/ui';

const PREMIUM_PRICE_UZS = 39_000;

export const PremiumScreen: React.FC = () => {
  const { t, language, user, subscription, challenges, selectSubscriptionPlan, navigateBack, showToast } = useApp();
  const [tab, setTab] = useState<'free' | 'premium'>('premium');

  const free = [t('1 ta maqsad, 1 ta sherik', '1 цель, 1 партнёр', '1 goal, 1 partner'), t('AI haftalik reja', 'AI недельный план', 'AI weekly plan')];
  const premium = [
    ...free,
    t('3 tagacha maqsad va sherik', 'До 3 целей и партнёров', 'Up to 3 goals and partners'),
    t('Filtrlar: shahar, jins, yosh', 'Фильтры: город, пол, возраст', 'Filters: city, gender, age'),
    t("To'liq statistika, band prognozi", 'Полная статистика, прогноз балла', 'Full stats, score forecast'),
  ];
  const features = tab === 'premium' ? premium : free;
  const isCurrent = tab === 'premium' ? user.isPro : !user.isPro;
  const awaitingPayment = subscription.status === 'requires_payment_config' && subscription.planId !== 'free';

  return (
    <Screen tone="wine" withNav={false}>
      <div className="flex items-center gap-4">
        <BackButton onClick={navigateBack} />
        <h1 className="text-[24px] leading-tight font-extrabold tracking-tight">{t('Premium va challenge', 'Premium и челленджи', 'Premium & challenges')}</h1>
      </div>

      <Segmented
        className="mt-6"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'free', label: t('Bepul', 'Бесплатно', 'Free') },
          { id: 'premium', label: 'Premium' },
        ]}
      />

      <section
        className="mt-4 p-6 rounded-[28px] border border-line"
        style={{ background: tab === 'premium' ? 'var(--wine-grad)' : 'var(--surface)', color: tab === 'premium' ? 'var(--wine-grad-ink)' : 'var(--ink)' }}
      >
        <p className="text-[16px] opacity-75">{tab === 'premium' ? 'Grow Mate Premium' : 'Grow Mate'}</p>
        <p className="mt-2 flex items-baseline gap-2">
          <span className="text-[56px] leading-none font-extrabold tracking-tight tabular">
            {tab === 'premium' ? formatUzs(PREMIUM_PRICE_UZS) : '0'}
          </span>
          <span className="text-[17px] opacity-75">{t("so'm / oy", 'сум / мес', 'UZS / mo')}</span>
        </p>
        <ul className="mt-6 space-y-3.5">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-3 text-[17px] font-semibold">
              <span className="w-8 h-8 shrink-0 rounded-full bg-invert text-invert-ink flex items-center justify-center">
                <Check size={18} strokeWidth={3} />
              </span>
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[14px] opacity-70">
          {t(
            'Trust score hech qaysi tarifda sotilmaydi va oshirilmaydi.',
            'Доверие не продаётся и не повышается ни в одном тарифе.',
            'Trust score is never sold or boosted on any plan.'
          )}
        </p>
        {tab === 'premium' && !user.isPro && (
          <button
            type="button"
            onClick={() => selectSubscriptionPlan('monthly')}
            className="mt-6 w-full h-16 rounded-full bg-invert text-invert-ink text-[17px] font-extrabold"
          >
            {t('Premium olish · Click / Payme', 'Получить Premium · Click / Payme', 'Get Premium · Click / Payme')}
          </button>
        )}
        {isCurrent && (
          <p className="mt-6 h-14 rounded-full bg-accent-soft text-accent text-[16px] font-bold flex items-center justify-center">
            {t('Joriy tarifingiz', 'Ваш тариф', 'Your current plan')}
          </p>
        )}
        {awaitingPayment && tab === 'premium' && !user.isPro && (
          <p className="mt-3 text-[14px] text-center opacity-75">
            {t("To'lov tizimi hali ulanmagan. Ulangach, shu yerdan to'lay olasiz.", 'Оплата ещё не подключена.', 'Payments are not connected yet.')}
          </p>
        )}
      </section>

      <h2 className="mt-9 mb-4 text-[24px] font-extrabold tracking-tight">{t("Challenge'lar", 'Челленджи', 'Challenges')}</h2>
      {challenges.length === 0 ? (
        <p className="gm-card p-5 text-[15px] text-muted">
          {t("Yangi challenge'lar tez orada e'lon qilinadi.", 'Новые челленджи скоро.', 'New challenges coming soon.')}
        </p>
      ) : (
        <div className="space-y-3.5">
          {challenges.map((c) => (
            <div key={c.id} className="gm-card p-4 flex items-center gap-4">
              <span className="w-16 h-16 shrink-0 rounded-[20px] flex items-center justify-center text-[#3a2200]" style={{ background: 'var(--amber-grad)' }}>
                <Trophy size={26} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[18px] font-extrabold leading-snug">{c.title}</p>
                <p className="mt-1 text-[14px] text-muted">
                  {dayMonth(c.startsOn, language)}
                  {t('dan', '', '')} · {c.participants} {t('kishi', 'чел.', 'people')}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast(t("To'lov tizimi hali ulanmagan", 'Оплата ещё не подключена', 'Payments are not connected yet'))
                }
                className="h-12 px-4 shrink-0 rounded-full bg-invert text-invert-ink text-[15px] font-bold tabular"
              >
                {formatUzs(c.priceUzs)} {t("so'm", 'сум', 'UZS')}
              </button>
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
};
