import React from 'react';
import { ChevronRight, Send, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useApp, MAX_PARTNERS } from '../context/AppContext';
import { Person } from '../types';
import { PACES, TIME_SLOTS, areaById, pick } from '../services/areas';
import { TRUST_START } from '../services/growth';
import { AVATAR_COLORS, Avatar, BackButton, Chip, IconButton, InvertButton, PrimaryButton, Screen } from '../components/ui';
import { regionLabel } from '../services/regions';
import { planText } from '../services/planTexts';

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
    partners,
    sendConnectionRequest,
    acceptConnectionRequest,
    setCurrentScreen,
    navigateBack,
    user,
    openModal,
    matchPreferences,
  } = useApp();

  const visible = people.filter((p) => !blockedUserIds.includes(p.id) && connectionStates[p.id] !== 'connected');
  const incoming = visible.filter((p) => incomingRequests.includes(p.id));
  // PRO: the age filter. People who have not given their age are still shown.
  const byAge = user.isPro && matchPreferences.ageFilterOn;
  const rightAge = (age: number) => !byAge || !age || (age >= matchPreferences.minAge && age <= matchPreferences.maxAge);
  const suggestions = visible
    .filter((p) => !incomingRequests.includes(p.id) && (p.matchScore || 0) > 0 && rightAge(p.age))
    .slice(0, MAX_SUGGESTIONS);
  const anyPending = suggestions.some((p) => connectionStates[p.id] === 'pending');
  const outgoingPending = Object.entries(connectionStates).filter(
    ([id, st]) => st === 'pending' && !incomingRequests.includes(id)
  ).length;
  const full = partners.length >= MAX_PARTNERS;
  const noMoreRequests = partners.length + outgoingPending >= MAX_PARTNERS;

  const subtitle = (p: Person) => {
    const g = p.growth;
    const parts = [pick(areaById(g?.area).label, language)];
    if (g?.levelFrom && g?.levelTo) parts.push(`${planText(g.levelFrom, language)} → ${planText(g.levelTo, language)}`);
    if (p.location) parts.push(regionLabel(p.location, language));
    return parts.join(' · ');
  };

  const chips = (p: Person) => {
    const g = p.growth;
    if (!g) return [];
    const out = [
      pick(TIME_SLOTS.find((s) => s.id === g.timeSlot)!.label, language),
      pick(PACES.find((s) => s.id === g.pace)!.label, language),
    ];
    if (g.weakArea) out.push(`${planText(g.weakArea, language)} ${t('zaif', 'слабо', 'weak')}`);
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
            <InvertButton disabled={full} onClick={() => acceptConnectionRequest(p.id)}>
              {t('Qabul qilish', 'Принять', 'Accept')}
            </InvertButton>
          ) : (
            <InvertButton disabled={state === 'pending' || noMoreRequests} onClick={() => sendConnectionRequest(p.id)}>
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
        <span className="text-[16px] font-bold text-muted tabular">
          {t('Sheriklar', 'Партнёры', 'Partners')} {partners.length}/{MAX_PARTNERS}
        </span>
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
          "Maqsad, daraja, vaqt va temp bo'yicha tanlandi",
          'Подобраны по цели, уровню, времени и темпу',
          'Matched on goal, level, time and pace'
        )}
      </p>

      {(full || noMoreRequests) && (
        <div className="mt-6 gm-card p-5 text-[16px] leading-relaxed">
          {full
            ? t(
                `Sizda ${MAX_PARTNERS} ta sherik bor, bu eng ko‘p. Yangi sherik qo‘shish uchun birortasi bilan sheriklikni tugating.`,
                `У вас ${MAX_PARTNERS} партнёра, это максимум. Чтобы добавить нового, завершите одно из партнёрств.`,
                `You have ${MAX_PARTNERS} partners, the most allowed. End one partnership to add someone new.`
              )
            : t(
                'Javob kutilayotgan so‘rovlar bilan birga sheriklar soni chegaraga yetdi. Javobni kuting.',
                'Вместе с ожидающими запросами достигнут лимит партнёров. Дождитесь ответа.',
                'With the requests still waiting, you are at the partner limit. Wait for an answer.'
              )}
        </div>
      )}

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

      {!full && (
        <button
          type="button"
          onClick={() => openModal('invite-friend')}
          className="mt-4 w-full gm-card p-5 flex items-center gap-4 text-left active:scale-[0.98] transition-transform"
        >
          <span className="w-12 h-12 shrink-0 rounded-full bg-accent-soft text-accent flex items-center justify-center">
            <Send size={21} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[17px] font-extrabold">{t('Do‘stni taklif qilish', 'Пригласить друга', 'Invite a friend')}</span>
            <span className="block mt-0.5 text-[15px] text-muted">
              {t('Havola yuboring yoki kodni kiriting', 'Отправьте ссылку или введите код', 'Send a link or enter a code')}
            </span>
          </span>
          <ChevronRight size={20} className="text-dim" />
        </button>
      )}

      <p className="mt-8 text-center text-[15px] leading-relaxed text-muted">
        {t(
          "So'rov 24 soatda qabul qilinmasa, keyingi nomzod taklif qilinadi",
          'Если запрос не примут за 24 часа, предложим следующего кандидата',
          'If a request is not accepted within 24 hours, we suggest the next candidate'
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
