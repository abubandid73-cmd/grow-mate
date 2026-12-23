import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Flag, ListChecks, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { loadAccount, saveAccount } from '../services/accountStorage';
import { submitReportLive } from '../services/firestoreSync';
import { AiUsage, askCoach, loadAiUsage, CoachPlan, CoachTurn, planFromCoach, takeCoachDraft } from '../services/aiPlan';

function loadTurns(uid: string): CoachTurn[] {
  try {
    const saved = loadAccount<CoachTurn[]>(uid, 'aiCoachChat', []);
    return Array.isArray(saved) ? saved.filter((t) => t && (t.role === 'user' || t.role === 'ai') && typeof t.text === 'string') : [];
  } catch {
    return [];
  }
}

export const AiCoachScreen: React.FC = () => {
  const { t, language, user, tier, referral, today, setActiveAIPlan, setCurrentScreen, navigateBack, openModal, showToast } = useApp();
  const uid = user.uid || user.id;
  const planLanguage = language === 'ru' || language === 'en' ? language : 'uz';

  const greeting: CoachTurn = {
    role: 'ai',
    text: t(
      "Salom! Men Grow Mate AI murabbiyiman. Nimaga erishmoqchisiz va bu siz uchun nega muhim? O'z so'zlaringiz bilan yozing, keyin birga reja tuzamiz.",
      'Привет! Я AI-коуч Grow Mate. Чего вы хотите добиться и почему это важно? Напишите своими словами, и мы вместе составим план.',
      "Hi! I'm the Grow Mate AI coach. What do you want to achieve, and why does it matter to you? Tell me in your own words and we'll build a plan together."
    ),
  };

  const [turns, setTurns] = useState<CoachTurn[]>(() => {
    const saved = loadTurns(uid);
    return saved.length ? saved : [greeting];
  });
  const [input, setInput] = useState('');
  const [state, setState] = useState<'idle' | 'thinking' | 'failed' | 'off' | 'busy'>('idle');
  const bottomRef = useRef<HTMLDivElement>(null);
  // Messages left today; unknown (offline, old server) never blocks anything here.
  const [usage, setUsage] = useState<AiUsage | undefined>(undefined);
  const refreshUsage = () => loadAiUsage().then(setUsage).catch(() => {});
  useEffect(() => {
    void refreshUsage();
  }, [tier]);
  const noneLeft = usage?.left === 0;

  useEffect(() => {
    saveAccount(uid, 'aiCoachChat', turns.slice(-40));
    bottomRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [turns, state]);

  const ask = async (next: CoachTurn[]) => {
    setState('thinking');
    const answer = await askCoach(next, user.growth, planLanguage);
    if (answer === 'off' || answer === 'busy' || !answer) {
      setState(answer === 'off' ? 'off' : answer === 'busy' ? 'busy' : 'failed');
      if (answer === 'busy') void refreshUsage();
      return;
    }
    setTurns([...next, { role: 'ai', text: answer.reply, plan: answer.plan }]);
    if (answer.usage) setUsage(answer.usage);
    setState('idle');
  };

  const send = () => {
    const text = input.trim();
    if (!text || state === 'thinking' || noneLeft) return;
    const next = [...turns, { role: 'user' as const, text }];
    setTurns(next);
    setInput('');
    void ask(next);
  };

  // A request left by another screen (e.g. "make it lighter") is sent once, on opening.
  useEffect(() => {
    const draft = takeCoachDraft();
    if (!draft) return;
    const next = [...turns, { role: 'user' as const, text: draft }];
    setTurns(next);
    void ask(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retry = () => {
    if (turns[turns.length - 1]?.role === 'user') void ask(turns);
  };

  // Google Play asks for a way to report AI answers inside the app. Only this one answer is sent.
  const [reported, setReported] = useState<string[]>([]);
  const report = (text: string) => {
    setReported((prev) => [...prev, text]);
    submitReportLive({ reporterId: uid, targetUid: 'ai_coach', targetType: 'message', targetId: 'ai_coach', reason: `AI: ${text}` })
      .then(() => showToast(t("Shikoyat yuborildi. Ko'rib chiqamiz.", 'Жалоба отправлена. Мы её рассмотрим.', 'Report sent. We will look into it.')))
      .catch(() => {
        setReported((prev) => prev.filter((r) => r !== text));
        showToast(t("Shikoyatni yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.", 'Не удалось отправить жалобу. Проверьте интернет и попробуйте ещё раз.', 'Could not send the report. Check your connection and try again.'));
      });
  };

  const restart = () => {
    setTurns([greeting]);
    setState('idle');
  };

  const accept = (plan: CoachPlan) => {
    if (!user.growth) {
      showToast(t('Avval maqsadingizni tanlang', 'Сначала выберите цель', 'Pick your goal first'));
      return;
    }
    setActiveAIPlan(planFromCoach(plan, user.growth, today));
    showToast(t('Reja saqlandi', 'План сохранён', 'Plan saved'));
    setCurrentScreen('ai');
  };

  const nextTier = tier === 'free' ? 'PRO' : 'ULTRA';
  const nextLimit = tier === 'free' ? referral?.aiPerDay.pro || 50 : referral?.aiPerDay.ultra || 150;
  const lastIsUser = turns[turns.length - 1]?.role === 'user';

  return (
    <div className="relative h-[100dvh] flex flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{ background: 'radial-gradient(60% 50% at 10% 0%, var(--glow-blue), transparent 70%), radial-gradient(40% 50% at 100% 25%, var(--glow-green), transparent 72%)' }}
      />

      <div className="relative shrink-0 px-5 pt-[max(16px,env(safe-area-inset-top))]">
        <div className="gm-nav rounded-full p-2 pr-3 flex items-center gap-3">
          <button type="button" onClick={navigateBack} aria-label={t('Orqaga', 'Назад', 'Back')} className="w-12 h-12 rounded-full flex items-center justify-center">
            <ChevronLeft size={24} />
          </button>
          <span className="w-12 h-12 rounded-full bg-blue-soft text-blue flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[20px] font-extrabold truncate">{t('AI murabbiy', 'AI-коуч', 'AI coach')}</p>
            <p className="text-[13px] text-muted truncate tabular">
              {usage ? t(`Bugun: ${usage.left}/${usage.limit} xabar`, `Сегодня: ${usage.left}/${usage.limit}`, `Today: ${usage.left}/${usage.limit} left`) : 'Google Gemini'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentScreen('ai')}
            aria-label={t('Mening rejam', 'Мой план', 'My plan')}
            className="w-12 h-12 rounded-full bg-surface-3 flex items-center justify-center"
          >
            <ListChecks size={20} />
          </button>
          <button
            type="button"
            onClick={restart}
            aria-label={t('Yangi suhbat', 'Новый чат', 'New chat')}
            className="w-12 h-12 rounded-full bg-surface-3 flex items-center justify-center"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-4 space-y-3">
        <p className="text-center text-[13px] text-muted px-4">
          {t(
            "Bu yerda yozganlaringiz Google Gemini AI'ga yuboriladi. Ism va shaxsiy ma'lumot yozmang.",
            'Всё, что вы пишете здесь, отправляется в Google Gemini AI. Не пишите имён и личных данных.',
            "What you write here is sent to Google Gemini AI. Don't share names or personal details."
          )}
        </p>

        {turns.map((m, i) => (
          <React.Fragment key={i}>
            <div className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] px-5 py-3.5 text-[17px] leading-snug whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'gm-pill-accent !shadow-none rounded-[24px] rounded-br-[8px]'
                    : 'bg-surface border border-line rounded-[24px] rounded-bl-[8px]'
                }`}
              >
                {m.text}
              </div>
            </div>
            {m.role === 'ai' && i > 0 && (
              <button
                type="button"
                onClick={() => report(m.text)}
                disabled={reported.includes(m.text)}
                className="!mt-0 h-11 px-3 flex items-center gap-1.5 text-[13px] text-muted disabled:opacity-60"
              >
                <Flag size={14} />
                {reported.includes(m.text)
                  ? t('Shikoyat yuborildi', 'Жалоба отправлена', 'Reported')
                  : t('Shikoyat qilish', 'Пожаловаться', 'Report')}
              </button>
            )}
            {m.plan && (
              <div className="gm-card p-5">
                <p className="text-[14px] font-semibold text-blue flex items-center gap-1.5">
                  <Sparkles size={15} /> {t('Taklif qilingan reja', 'Предложенный план', 'Proposed plan')}
                </p>
                <p className="mt-1 text-[19px] font-extrabold leading-snug">{m.plan.title}</p>
                <p className="mt-1 text-[15px] text-muted">
                  {m.plan.weeks.length} {t('hafta', 'нед.', 'weeks')} · {t('kuniga', 'в день', 'a day')} {m.plan.dailyMinutes} {t('daq', 'мин', 'min')}
                </p>
                <ol className="mt-3 space-y-2">
                  {m.plan.weeks.slice(0, 3).map((w, wi) => (
                    <li key={wi} className="text-[15px] leading-snug">
                      <b>{wi + 1}.</b> {w.title}
                      <span className="text-muted"> · {w.items.slice(0, 2).join(' · ')}</span>
                    </li>
                  ))}
                  {m.plan.weeks.length > 3 && <li className="text-[15px] text-muted">… +{m.plan.weeks.length - 3}</li>}
                </ol>
                <button
                  type="button"
                  onClick={() => accept(m.plan!)}
                  className="mt-4 w-full h-12 rounded-full gm-pill-accent !shadow-none text-[16px] font-bold flex items-center justify-center gap-2"
                >
                  <Check size={18} /> {t('Rejani qabul qilish', 'Принять план', 'Use this plan')}
                </button>
                <p className="mt-2 text-center text-[13px] text-muted">
                  {t("O'zgartirish kerak bo'lsa, shunchaki yozing", 'Нужны правки? Просто напишите', 'Want changes? Just say so')}
                </p>
              </div>
            )}
          </React.Fragment>
        ))}

        {state === 'thinking' && (
          <div className="flex justify-start">
            <div className="px-5 py-3.5 rounded-[24px] rounded-bl-[8px] bg-surface border border-line text-[17px] text-muted">
              {t('AI yozmoqda…', 'AI печатает…', 'AI is typing…')}
            </div>
          </div>
        )}
        {noneLeft && state !== 'thinking' && (
          <div className="gm-card p-5">
            <p className="text-[17px] font-extrabold">
              {t(`Bugungi ${usage!.limit} ta xabar tugadi`, `Сообщения на сегодня закончились (${usage!.limit})`, `That was today's ${usage!.limit} messages`)}
            </p>
            <p className="mt-1 text-[15px] leading-snug text-muted">
              {t('Yarim tunda yana ochiladi.', 'Лимит обновится в полночь.', 'You get a new set at midnight.')}
              {tier !== 'ultra' &&
                ' ' +
                  t(
                    `${nextTier} bilan kuniga ${nextLimit} ta yozasiz.`,
                    `С ${nextTier} можно писать ${nextLimit} в день.`,
                    `With ${nextTier} you can send ${nextLimit} a day.`
                  )}
            </p>
            {tier !== 'ultra' && (
              <button type="button" onClick={() => openModal('pro')} className="mt-4 w-full h-12 rounded-full gm-btn-secondary text-[16px] font-bold">
                {t(`${nextTier}’ni bepul ochish`, `Открыть ${nextTier} бесплатно`, `Get ${nextTier} for free`)}
              </button>
            )}
          </div>
        )}
        {(state === 'failed' || (state === 'busy' && !noneLeft) || state === 'off') && (
          <div className="rounded-[20px] p-4 bg-surface border border-line text-[15px] text-muted">
            {state === 'off'
              ? t('AI hozircha ulanmagan.', 'AI пока не подключён.', 'AI is not set up yet.')
              : state === 'busy'
              ? t('Juda ko‘p xabar yubordingiz. Birozdan keyin yozing.', 'Слишком много сообщений подряд. Напишите чуть позже.', 'Too many messages in a row. Try again a bit later.')
              : t('AI hozir javob bermadi.', 'AI сейчас не ответил.', 'AI did not answer.')}
            {state === 'failed' && lastIsUser && (
              <button type="button" onClick={retry} className="ml-2 font-bold text-accent">
                {t('Qayta urinish', 'Повторить', 'Try again')}
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="relative shrink-0 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-2">
        <div className="gm-nav rounded-full p-2 pl-4 flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            maxLength={1200}
            placeholder={t('Maqsadingizni yozing...', 'Опишите вашу цель...', 'Describe your goal...')}
            className="flex-1 min-w-0 h-14 px-1 bg-transparent text-[17px] focus:outline-none"
          />
          <button
            type="button"
            onClick={send}
            disabled={!input.trim() || state === 'thinking' || noneLeft}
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
