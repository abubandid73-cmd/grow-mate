import React from 'react';
import { ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Person } from '../types';
import { PACES, TIME_SLOTS, areaById, pick } from '../services/areas';
import { TRUST_START } from '../services/growth';
import { AVATAR_COLORS, Avatar, BackButton, Chip, IconButton, InvertButton, PrimaryButton, Screen } from '../components/ui';

const MAX_SUGGESTIONS = 3;

export const MatchesScreen: React.FC = () => {
  const {
    t,
    language,
    people,
    blockedUserIds,
    connectionStates,
    incomingRequests,
    isPartnerConnected,
    sendConnectionRequest,
    acceptConnectionRequest,
    setCurrentScreen,
    navigateBack,
    user,
    openModal,
  } = useApp();

  const visible = people.filter((p) => !blockedUserIds.includes(p.id) && connectionStates[p.id] !== 'connected');
  const incoming = visible.filter((p) => incomingRequests.includes(p.id));
  const suggestions = visible
    .filter((p) => !incomingRequests.includes(p.id) && (p.matchScore || 0) > 0)
    .slice(0, MAX_SUGGESTIONS);
  const anyPending = suggestions.some((p) => connectionStates[p.id] === 'pending');

  const subtitle = (p: Person) => {
    const g = p.growth;
    const parts = [pick(areaById(g?.area).label, language)];
    if (g?.levelFrom && g?.levelTo) parts.push(`${g.levelFrom} → ${g.levelTo}`);
    if (p.location) parts.push(p.location);
    return parts.join(' · ');
  };

  const chips = (p: Person) => {
    const g = p.growth;
    if (!g) return [];
    const out = [
      pick(TIME_SLOTS.find((s) => s.id === g.timeSlot)!.label, language),
      pick(PACES.find((s) => s.id === g.pace)!.label, language),
    ];
    if (g.weakArea) out.push(`${g.weakArea} ${t('zaif', 'слабо', 'weak')}`);
    else if ((p.trust ?? TRUST_START) === TRUST_START && !p.streak) out.push(t('Yangi', 'Новый', 'New'));
    return out;
  };

  const renderCard = (p: Person, i: number, isIncoming: boolean) => {
    const state = connectionStates[p.id] || 'none';
    return (
      <div key={p.id} className={`p-5 rounded-[28px] border ${i === 0 && !isIncoming ? 'gm-card-accent' : 'bg-surface border-line'}`}>
        <div className="flex items-start gap-4">
          <Avatar name={p.name} size={64} color={AVATAR_COLORS[i % AVATAR_COLORS.length]} />
          <div className="flex-1 min-w-0">
            <p className="text-[21px] font-extrabold truncate">
              {p.name.split(' ')[0]}
              {p.age > 0 ? `, ${p.age}` : ''}
            </p>
            <p className="mt-1 text-[15px] leading-snug text-muted">{subtitle(p)}</p>
          </div>
          {!isIncoming && (
            <div className="text-right shrink-0">
              <p className="text-[34px] leading-none font-extrabold tabular">{p.matchScore}%</p>
              <p className="mt-1 text-[14px] text-muted">{t('moslik', 'совпадение', 'match')}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {chips(p).map((c) => (
            <Chip key={c}>{c}</Chip>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[17px] font-bold text-blue">
            <ShieldCheck size={20} />
            {t('Ishonch', 'Доверие', 'Trust')} <span className="tabular">{p.trust ?? TRUST_START}</span>
          </span>
          {isIncoming ? (
            <InvertButton onClick={() => acceptConnectionRequest(p.id)}>
              {t('Qabul qilish', 'Принять', 'Accept')}
            </InvertButton>
          ) : (
            <InvertButton disabled={state === 'pending'} onClick={() => sendConnectionRequest(p.id)}>
              {state === 'pending' ? t('Yuborildi', 'Отправлено', 'Sent') : t("So'rov yuborish", 'Отправить запрос', 'Send request')}
            </InvertButton>
          )}
        </div>
      </div>
    );
  };

  return (
    <Screen withNav={false} className="min-h-[100dvh] flex flex-col">
      <div className="flex items-center justify-between">
        <BackButton onClick={() => (isPartnerConnected ? navigateBack() : setCurrentScreen('home'))} />
        {!isPartnerConnected && <span className="text-[16px] font-bold text-muted tabular">3/3</span>}
        {user.isPro ? (
          <IconButton label={t('Filtrlar', 'Фильтры', 'Filters')} onClick={() => openModal('match-preferences')}>
            <SlidersHorizontal size={22} />
          </IconButton>
        ) : (
          <span className="w-14" />
        )}
      </div>

      <h1 className="mt-8 text-[38px] leading-tight font-extrabold tracking-tight">
        {suggestions.length > 0
          ? t(`Sizga mos ${suggestions.length} sherik`, `${suggestions.length} подходящих партнёра`, `${suggestions.length} partners for you`)
          : t('Sherik qidirilmoqda', 'Ищем партнёра', 'Looking for a partner')}
      </h1>
      <p className="mt-2 text-[17px] text-muted">
        {t(
          "AI maqsad, daraja, vaqt va temp bo'yicha tanladi",
          'AI подобрал по цели, уровню, времени и темпу',
          'AI matched on goal, level, time and pace'
        )}
      </p>

      {incoming.length > 0 && (
        <div className="mt-7 space-y-4">
          <p className="text-[15px] font-bold text-muted">{t('Sizga so‘rov yuborganlar', 'Вам отправили запрос', 'Requests to you')}</p>
          {incoming.map((p, i) => renderCard(p, i, true))}
        </div>
      )}

      <div className="mt-7 space-y-4">
        {suggestions.map((p, i) => renderCard(p, i, false))}
        {suggestions.length === 0 && incoming.length === 0 && (
          <div className="gm-card p-6 text-center">
            <p className="text-[18px] font-bold">
              {t('Hozircha mos sherik yo‘q', 'Пока нет подходящих партнёров', 'No matching partners yet')}
            </p>
            <p className="mt-2 text-[15px] text-muted">
              {t(
                'Shu sohada yangi foydalanuvchi qo‘shilishi bilan shu yerda ko‘rasiz.',
                'Как только появится человек с той же целью, он будет здесь.',
                'As soon as someone with the same goal joins, they will show up here.'
              )}
            </p>
          </div>
        )}
      </div>

      <p className="mt-8 text-center text-[15px] leading-relaxed text-muted">
        {t(
          "So'rov 24 soatda qabul qilinmasa, AI keyingi nomzodni taklif qiladi",
          'Если запрос не примут за 24 часа, AI предложит следующего кандидата',
          'If a request is not accepted within 24 hours, AI suggests the next candidate'
        )}
      </p>

      {(anyPending || suggestions.length === 0) && !isPartnerConnected && (
        <div className="mt-auto pt-8">
          <PrimaryButton onClick={() => setCurrentScreen('home')}>
            {t('Bosh sahifaga', 'На главную', 'Go to home')}
          </PrimaryButton>
        </div>
      )}
    </Screen>
  );
};
