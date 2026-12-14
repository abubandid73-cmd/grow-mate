import React, { useState } from 'react';
import { BarChart3, ChevronRight, Crown, LogOut, Pencil, Send, Settings, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrustEvent } from '../types';
import { TRUST_MAX, TRUST_RULES } from '../services/growth';
import { relativeDay } from '../services/format';
import { areaById, pick } from '../services/areas';
import { IconButton, Screen, Segmented } from '../components/ui';
import { regionLabel } from '../services/regions';
import { TierAvatar, TierLabel } from '../components/common/TierBadge';
import { planText } from '../services/planTexts';

const RING = 128;
const STROKE = 12;

const TrustRing: React.FC<{ score: number }> = ({ score }) => {
  const r = (RING - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, score / TRUST_MAX));
  return (
    <div className="relative shrink-0" style={{ width: RING, height: RING }}>
      <svg width={RING} height={RING} className="-rotate-90" aria-hidden>
        <circle cx={RING / 2} cy={RING / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={STROKE} />
        <circle
          cx={RING / 2}
          cy={RING / 2}
          r={r}
          fill="none"
          stroke="var(--blue)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${c * filled} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[38px] leading-none font-extrabold tabular">{score}</span>
        <span className="mt-1 text-[15px] opacity-70">/ {TRUST_MAX}</span>
      </div>
    </div>
  );
};

const DeltaPill: React.FC<{ delta: number }> = ({ delta }) => (
  <span
    className={`min-w-[64px] h-11 px-3 rounded-full flex items-center justify-center text-[16px] font-bold tabular ${
      delta >= 0 ? 'bg-accent-soft text-accent' : 'bg-coral-soft text-coral'
    }`}
  >
    {delta > 0 ? `+${delta}` : delta}
  </span>
);

export const ProfileScreen: React.FC = () => {
  const { t, language, referral, tier, user, today, trust, myCheckIns, setCurrentScreen, openModal, logout, isPartnerConnected } = useApp();
  const [tab, setTab] = useState<'history' | 'rules'>('history');

  const level =
    trust.score >= 140
      ? t('Namunali sherik', 'Образцовый партнёр', 'Model partner')
      : trust.score >= 120
      ? t('Juda ishonchli', 'Очень надёжный', 'Highly trusted')
      : trust.score >= 100
      ? t('Ishonchli sherik', 'Надёжный партнёр', 'Trusted partner')
      : trust.score >= 80
      ? t('Tiklanmoqda', 'Восстанавливается', 'Recovering')
      : t('Past ishonch', 'Низкое доверие', 'Low trust');

  const proofLabel = (e: TrustEvent) =>
    e.proofType === 'audio'
      ? t('audio', 'аудио', 'audio')
      : e.proofType === 'photo'
      ? t('foto', 'фото', 'photo')
      : t('skrinshot', 'скриншот', 'screenshot');

  const eventTitle = (e: TrustEvent) => {
    switch (e.kind) {
      case 'proof':
        return `${t('Isbotli check-in', 'Check-in с пруфом', 'Check-in with proof')} (${proofLabel(e)})`;
      case 'full_week':
        return t("7 kunlik to'liq hafta", 'Полная неделя', 'Full 7-day week');
      case 'weekly_goal':
        return t('Haftalik maqsad bajarildi', 'Недельная цель выполнена', 'Weekly goal met');
      case 'missed_day':
        return t("Rejadagi kunda check-in yo'q", 'Нет check-in в плановый день', 'No check-in on a planned day');
    }
  };

  const eventWhen = (e: TrustEvent) => {
    const day = relativeDay(e.date, today, language);
    if (e.kind !== 'proof') return day;
    const c = myCheckIns.find((x) => x.date === e.date);
    if (!c) return day;
    const time = new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${day}, ${time}`;
  };

  const rules = [
    { title: t('Isbotli check-in (skrin, foto, audio)', 'Check-in с пруфом', 'Check-in with proof'), delta: TRUST_RULES.proof },
    { title: t("7 kunlik to'liq hafta", 'Полная неделя', 'Full 7-day week'), delta: TRUST_RULES.full_week },
    { title: t('Haftalik maqsad bajarildi', 'Недельная цель выполнена', 'Weekly goal met'), delta: TRUST_RULES.weekly_goal },
    { title: t("Rejadagi kunda check-in yo'q", 'Пропуск планового дня', 'Missed a planned day'), delta: TRUST_RULES.missed_day },
  ];

  const menu = [
    { icon: Settings, label: t('Sozlamalar: til va mavzu', 'Настройки: язык и тема', 'Settings: language & theme'), onClick: () => openModal('settings') },
    {
      icon: UserPlus,
      label: isPartnerConnected ? t('Boshqa sheriklar', 'Другие партнёры', 'Other partners') : t('Sherik topish', 'Найти партнёра', 'Find a partner'),
      onClick: () => setCurrentScreen('matches'),
    },
    {
      icon: Crown,
      label:
        tier === 'ultra'
          ? t('ULTRA sizda ochiq', 'ULTRA открыт', 'You have ULTRA')
          : (tier === 'pro'
              ? t('ULTRA’ni bepul oching', 'Откройте ULTRA бесплатно', 'Get ULTRA for free')
              : t('PRO’ni bepul oching', 'Откройте PRO бесплатно', 'Get PRO for free')) +
            (referral ? ` · ${referral.count}/${tier === 'pro' ? referral.ultraNeeded : referral.needed}` : ''),
      onClick: () => openModal('pro'),
    },
    { icon: Send, label: t('Do‘stni taklif qilish', 'Пригласить друга', 'Invite a friend'), onClick: () => openModal('invite-friend') },
    { icon: BarChart3, label: t('Analitika', 'Аналитика', 'Analytics'), onClick: () => setCurrentScreen('analytics') },
  ];

  return (
    <Screen tone="blue">
      <h1 className="text-[34px] font-extrabold tracking-tight">{t('Ishonch balli', 'Доверие', 'Trust score')}</h1>

      <section
        className="mt-6 p-5 rounded-[28px] border border-line flex items-center gap-4"
        style={{ background: 'var(--blue-grad)', color: 'var(--blue-grad-ink)' }}
      >
        <TrustRing score={trust.score} />
        <div className="min-w-0">
          <p className="text-[20px] font-extrabold leading-tight">{level}</p>
          <p className="mt-2 text-[14px] leading-snug opacity-80">
            {t(
              'Hamma 100 dan boshlaydi. Faqat bajarilgan ish bilan oshadi, sotib olinmaydi.',
              'Все начинают со 100. Растёт только за сделанную работу, не продаётся.',
              'Everyone starts at 100. It grows only with real work and can’t be bought.'
            )}
          </p>
          <span
            className={`mt-3 inline-flex h-10 px-4 rounded-full items-center text-[15px] font-bold ${
              trust.weekDelta >= 0 ? 'bg-accent-soft text-accent' : 'bg-coral-soft text-coral'
            }`}
          >
            {t('Bu hafta', 'За неделю', 'This week')} {trust.weekDelta >= 0 ? '+' : ''}
            {trust.weekDelta}
          </span>
        </div>
      </section>

      <Segmented
        className="mt-5"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'history', label: t('Tarix', 'История', 'History') },
          { id: 'rules', label: t('Qoidalar', 'Правила', 'Rules') },
        ]}
      />

      <section className="gm-card mt-4 px-5">
        {tab === 'history' ? (
          trust.events.length === 0 ? (
            <p className="py-6 text-[15px] text-muted">
              {t('Birinchi check-in’dan keyin tarix shu yerda paydo bo‘ladi.', 'История появится после первого check-in.', 'History appears after your first check-in.')}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {trust.events.slice(0, 30).map((e) => (
                <li key={e.id} className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[17px] font-bold">{eventTitle(e)}</p>
                    <p className="mt-0.5 text-[15px] text-muted">{eventWhen(e)}</p>
                  </div>
                  <DeltaPill delta={e.delta} />
                </li>
              ))}
            </ul>
          )
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {rules.map((r) => (
              <li key={r.title} className="py-4 flex items-center justify-between gap-4">
                <p className="text-[17px] font-bold">{r.title}</p>
                <DeltaPill delta={r.delta} />
              </li>
            ))}
            <li className="py-4 text-[15px] text-muted leading-snug">
              {t(
                `Boshlang‘ich ball 100, eng yuqori ${TRUST_MAX}. Trust hech qaysi tarifda sotilmaydi va oshirilmaydi.`,
                `Старт 100, максимум ${TRUST_MAX}. Доверие не продаётся ни в одном тарифе.`,
                `Start at 100, max ${TRUST_MAX}. Trust is never sold or boosted on any plan.`
              )}
            </li>
          </ul>
        )}
      </section>

      <section className="gm-card mt-6 p-5 flex items-center gap-4">
        <TierAvatar tier={tier} name={user.name || 'A'} seed={user.uid || user.id} size={60} />
        <div className="flex-1 min-w-0">
          <TierLabel tier={tier} className="block leading-none mb-1" />
          <p className="text-[20px] font-extrabold truncate">{user.name}</p>
          <p className="text-[15px] text-muted truncate">
            {pick(areaById(user.growth?.area).label, language)}
            {user.growth?.levelFrom ? ` · ${planText(user.growth.levelFrom, language)} → ${planText(user.growth.levelTo, language)}` : ''}
            {user.location ? ` · ${regionLabel(user.location, language)}` : ''}
          </p>
        </div>
        <IconButton label={t('Tahrirlash', 'Изменить', 'Edit')} onClick={() => openModal('edit-profile')}>
          <Pencil size={20} />
        </IconButton>
      </section>

      <section className="gm-card mt-4 px-2 py-1">
        {menu.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={m.onClick}
            className="w-full h-16 px-3 flex items-center gap-3 text-left border-b border-line last:border-0"
          >
            <m.icon size={21} className="text-muted" />
            <span className="flex-1 text-[17px] font-semibold">{m.label}</span>
            <ChevronRight size={20} className="text-dim" />
          </button>
        ))}
      </section>

      <button
        type="button"
        onClick={logout}
        className="mt-4 w-full h-16 rounded-full bg-coral-soft text-coral text-[17px] font-bold flex items-center justify-center gap-2"
      >
        <LogOut size={20} /> {t('Chiqish', 'Выйти', 'Log out')}
      </button>
      <p className="mt-4 text-center text-[13px] text-dim">Grow Mate {__APP_VERSION__}</p>
    </Screen>
  );
};
