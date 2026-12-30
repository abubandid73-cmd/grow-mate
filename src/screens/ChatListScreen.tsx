import React, { useState } from 'react';
import { ArrowRight, Check, Target, UserPlus, Users, X } from 'lucide-react';
import { useApp, MAX_PARTNERS } from '../context/AppContext';
import { ChatListItem } from '../types';
import { relativeDay, withoutEmoji } from '../services/format';
import { toDateKey } from '../services/growth';
import { Avatar, IconButton, PrimaryButton, Screen } from '../components/ui';

/** "14:05" today, "Kecha" / weekday this week, else day-month. */
function listTime(iso: string, today: string, language: 'uz' | 'ru' | 'en'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  const key = toDateKey(d);
  if (key === today) return d.toLocaleTimeString(language === 'en' ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit' });
  return relativeDay(key, today, language);
}

const GroupIcon: React.FC<{ kind: ChatListItem['kind'] }> = ({ kind }) => (
  <span
    className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${
      kind === 'goal' ? 'bg-amber-soft text-amber' : 'bg-accent-soft text-accent'
    }`}
  >
    {kind === 'goal' ? <Target size={24} /> : <Users size={24} />}
  </span>
);

/** Telegram-style list: one row per partner chat and per group, newest first. */
export const ChatListScreen: React.FC = () => {
  const { t, language, today, user, partners, chatList, setActiveThreadId, setCurrentScreen } = useApp();
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const myUid = user.uid || user.id;

  const preview = (c: ChatListItem) => {
    if (!c.lastMessage) {
      return c.kind === 'dm'
        ? t('Salom yozing', 'Напишите привет', 'Say hello')
        : t('Hali xabar yo‘q', 'Пока нет сообщений', 'No messages yet');
    }
    if (c.lastAuthorId === 'system') return withoutEmoji(c.lastMessage);
    return c.lastAuthorId === myUid ? `${t('Siz', 'Вы', 'You')}: ${c.lastMessage}` : c.lastMessage;
  };

  if (chatList.length === 0) {
    return (
      <Screen className="min-h-[calc(100dvh-8rem)] flex flex-col">
        <h1 className="text-[34px] font-extrabold tracking-tight">{t('Chat', 'Чат', 'Chat')}</h1>
        <div className="my-auto text-center">
          <div className="mx-auto w-20 h-20 rounded-full bg-accent-soft text-accent flex items-center justify-center">
            <UserPlus size={34} />
          </div>
          <h2 className="mt-6 text-[28px] font-extrabold tracking-tight">{t('Hali sherik yo‘q', 'Пока нет партнёра', 'No partner yet')}</h2>
          <p className="mt-2 text-[16px] text-muted">
            {t(
              'Sherik topilgach, shu yerda kunlik check-in va suhbat bo‘ladi.',
              'Когда найдёте партнёра, здесь будут чат и check-in.',
              'Once you have a partner, your chat and daily check-ins live here.'
            )}
          </p>
        </div>
        <PrimaryButton onClick={() => setCurrentScreen('matches')}>
          {t('Sherik topish', 'Найти партнёра', 'Find a partner')} <ArrowRight size={22} />
        </PrimaryButton>
      </Screen>
    );
  }

  return (
    <Screen>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[34px] font-extrabold tracking-tight">{t('Chat', 'Чат', 'Chat')}</h1>
        {partners.length >= 2 && (
          <IconButton label={t('Yangi guruh', 'Новая группа', 'New group')} onClick={() => setNewGroupOpen(true)}>
            <Users size={22} />
          </IconButton>
        )}
      </header>

      {partners.length < MAX_PARTNERS && (
        <button
          type="button"
          onClick={() => setCurrentScreen('matches')}
          className="mt-5 w-full gm-card px-5 py-4 flex items-center gap-3 text-left"
        >
          <span className="w-11 h-11 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <UserPlus size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[16px] font-bold">{t('Yana sherik topish', 'Найти ещё партнёра', 'Find another partner')}</span>
            <span className="block text-[14px] text-muted tabular">
              {t('Sheriklar', 'Партнёры', 'Partners')}: {partners.length}/{MAX_PARTNERS}
            </span>
          </span>
          <ArrowRight size={20} className="text-muted" />
        </button>
      )}

      <ul className="mt-4 -mx-2">
        {chatList.map((c) => (
          <li key={c.threadId}>
            <button
              type="button"
              onClick={() => setActiveThreadId(c.threadId)}
              className="w-full flex items-center gap-3.5 px-2 py-3 rounded-[22px] text-left active:bg-surface-2"
            >
              {c.person ? <Avatar name={c.person.name} seed={c.person.id} size={56} /> : <GroupIcon kind={c.kind} />}
              <span className="flex-1 min-w-0 border-b border-line pb-3 -mb-3">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[17px] font-extrabold truncate">{c.title}</span>
                  <span className={`text-[13px] tabular shrink-0 ${c.unread ? 'text-accent font-bold' : 'text-muted'}`}>
                    {listTime(c.updatedAt, today, language)}
                  </span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className={`text-[15px] truncate ${c.unread ? 'text-ink font-semibold' : 'text-muted'}`}>{preview(c)}</span>
                  {c.unread && <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" aria-label={t('yangi', 'новое', 'new')} />}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {partners.length === 1 && (
        <p className="mt-6 text-center text-[14px] text-muted">
          {t(
            'Guruh ochish uchun kamida 2 ta sherik kerak.',
            'Чтобы создать группу, нужно хотя бы 2 партнёра.',
            'You need at least 2 partners to start a group.'
          )}
        </p>
      )}

      {newGroupOpen && <NewGroupSheet onClose={() => setNewGroupOpen(false)} />}
    </Screen>
  );
};

/** Pick a name and 2+ partners; the new group opens right away. */
const NewGroupSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t, partners, createPartnerGroup, showToast } = useApp();
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string[]>(() => partners.map((p) => p.id));
  const [saving, setSaving] = useState(false);

  const toggle = (id: string) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const canCreate = name.trim().length > 0 && picked.length >= 2 && !saving;

  const create = async () => {
    if (!canCreate) return;
    setSaving(true);
    try {
      await createPartnerGroup(name, picked);
      onClose();
    } catch (err) {
      showToast((err as Error)?.message || t('Guruh ochilmadi', 'Не удалось создать группу', 'Could not create the group'));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Yangi guruh', 'Новая группа', 'New group')}
        className="w-full max-w-[480px] bg-bg rounded-t-[32px] p-5 pb-[max(20px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[24px] font-extrabold">{t('Yangi guruh', 'Новая группа', 'New group')}</h2>
          <IconButton label={t('Yopish', 'Закрыть', 'Close')} onClick={onClose}>
            <X size={22} />
          </IconButton>
        </div>

        <label className="mt-4 block">
          <span className="text-[14px] font-bold text-muted">{t('Guruh nomi', 'Название группы', 'Group name')}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 60))}
            placeholder={t('Masalan: IELTS jamoasi', 'Например: Команда IELTS', 'e.g. IELTS crew')}
            className="mt-2 w-full h-14 px-5 rounded-full bg-surface border border-line text-[17px] focus:outline-none focus:border-accent"
            autoFocus
          />
        </label>

        <p className="mt-5 text-[14px] font-bold text-muted">{t('A’zolar', 'Участники', 'Members')}</p>
        <ul className="mt-2 space-y-2">
          {partners.map((p) => {
            const on = picked.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={on}
                  className="w-full flex items-center gap-3 p-3 rounded-[20px] bg-surface border border-line text-left"
                >
                  <Avatar name={p.name} seed={p.id} size={44} />
                  <span className="flex-1 text-[17px] font-bold truncate">{p.name}</span>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 ${
                      on ? 'bg-accent border-accent text-white' : 'border-line-strong'
                    }`}
                  >
                    {on && <Check size={16} strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <PrimaryButton className="mt-5" onClick={create} disabled={!canCreate} loading={saving}>
          {t('Guruh ochish', 'Создать группу', 'Create group')}
        </PrimaryButton>
      </div>
    </div>
  );
};
