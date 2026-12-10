import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sprout,
  Loader2,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BackButton, Glow, PrimaryButton, StatTile } from '../components/ui';
import {
  openTelegramDeepLink,
} from '../services/firebase';

const GoogleLogoIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const TelegramLogoIcon: React.FC = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M20.665 3.717L2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"
      fill="#229ED9"
    />
  </svg>
);

export const OnboardingScreen: React.FC = () => {
  const {
    loginWithGoogle,
    startTelegramLogin,
    pollTelegramLogin,
    confirmTelegramOtp,
    language,
    setLanguage,
    t,
  } = useApp();

  const [step, setStep] = useState<'welcome' | 'telegram-verify'>('welcome');

  // Real Telegram Bot Auth session
  const [tgSessionId, setTgSessionId] = useState('');
  const [tgBotUsername, setTgBotUsername] = useState('');
  const [tgDeepLink, setTgDeepLink] = useState('');
  const [tgAppLink, setTgAppLink] = useState('');
  const [tgStatus, setTgStatus] = useState<'waiting_bot' | 'code_sent' | 'approved'>('waiting_bot');
  const [tgMemberName, setTgMemberName] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [loadingAction, setLoadingAction] = useState<
    'google' | 'telegram-start' | 'telegram-verify' | null
  >(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const cycleLanguage = () => {
    if (language === 'uz') setLanguage('ru');
    else if (language === 'ru') setLanguage('en');
    else setLanguage('uz');
  };

  // Poll Telegram Bot status every 2.5s while waiting on telegram-verify
  useEffect(() => {
    if (step !== 'telegram-verify' || !tgSessionId) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const res = await pollTelegramLogin(tgSessionId);
        if (cancelled) return;
        if (res.status === 'code_sent') {
          setTgStatus('code_sent');
          if (res.telegramName) setTgMemberName(res.telegramName);
        }
      } catch {
        // silent poll retry
      }
    };

    const interval = window.setInterval(tick, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [step, tgSessionId, pollTelegramLogin]);

  const handleGoogleSignIn = async () => {
    setErrorBanner(null);
    setLoadingAction('google');
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          t(
            'Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.',
            'Не удалось войти через Google. Попробуйте снова.',
            'Google Sign-In could not be completed. Please try again.'
          )
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleStartTelegram = async () => {
    setErrorBanner(null);
    setLoadingAction('telegram-start');
    try {
      const res = await startTelegramLogin();
      setTgSessionId(res.sessionId);
      setTgBotUsername(res.botUsername);
      setTgDeepLink(res.deepLink);
      setTgAppLink(res.tgAppLink);
      setTgStatus('waiting_bot');
      setTgMemberName('');
      setOtpCode('');
      setStep('telegram-verify');
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          t(
            'Telegram botga ulanib bo‘lmadi. Server ishlayotganini tekshiring.',
            'Не удалось подключиться к Telegram боту.',
            'Could not reach the Telegram auth server.'
          )
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleVerifyTelegramCode = async () => {
    setErrorBanner(null);
    const clean = otpCode.replace(/[^0-9]/g, '');
    if (clean.length !== 6) {
      setErrorBanner(
        t(
          'Telegram bot yuborgan 6 xonali kodni to‘liq kiriting.',
          'Введите все 6 цифр кода из Telegram бота.',
          'Please enter all 6 digits sent by the Telegram bot.'
        )
      );
      return;
    }
    setLoadingAction('telegram-verify');
    try {
      await confirmTelegramOtp(tgSessionId, clean);
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          t(
            "Kod noto'g'ri yoki muddati tugagan.",
            'Неверный или просроченный код.',
            'Incorrect or expired verification code.'
          )
      );
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="relative min-h-full flex flex-col">
      <Glow tone="green" />
      <div className="relative flex-1 flex flex-col px-5 pt-[max(20px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-[18px] gm-pill-accent !shadow-none flex items-center justify-center">
              <Sprout size={26} strokeWidth={2.4} />
            </div>
            <span className="text-[24px] font-extrabold tracking-tight">Grow Mate</span>
          </div>
          <button
            type="button"
            onClick={cycleLanguage}
            className="h-10 px-4 rounded-full bg-surface-2 border border-line text-[13px] font-bold text-muted"
          >
            {language.toUpperCase()}
          </button>
        </div>

        <AnimatePresence>
          {errorBanner && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="alert"
              className="mt-4 p-4 rounded-2xl bg-coral-soft text-ink flex items-start gap-3"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-coral" />
              <p className="flex-1 text-[14px] font-semibold leading-snug">{errorBanner}</p>
              <button
                onClick={() => setErrorBanner(null)}
                className="text-[13px] font-bold text-muted shrink-0"
              >
                {t('Yopish', 'Закрыть', 'Dismiss')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {step === 'welcome' && (
          <>
            <div className="gm-hero mt-8 p-5">
              <div className="flex items-center gap-4">
                <span className="text-[88px] leading-[0.9] font-extrabold tracking-tight tabular">94%</span>
                <div>
                  <p className="text-[20px] font-extrabold">{t('moslik', 'совпадение', 'match')}</p>
                  <p className="text-[15px] text-hero-muted leading-snug">
                    {t('AI topgan sherigingiz bilan', 'с партнёром от AI', 'with your AI-found partner')}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex gap-3">
                <StatTile value="9" label={t('kun ketma-ket', 'дней подряд', 'day streak')} />
                <StatTile value="108" label={t('ishonch balli', 'доверие', 'trust')} />
                <StatTile value="+15" tone="amber" label={t('audio isbot', 'аудио-пруф', 'audio proof')} />
              </div>
            </div>

            <h1 className="mt-10 text-[44px] leading-[1.08] font-extrabold tracking-tight">
              {t('Maqsadingga sherik bilan yet', 'Достигай цели вместе с партнёром', 'Reach your goal with a partner')}
            </h1>
            <p className="mt-4 text-[18px] leading-relaxed text-muted">
              {t(
                "IELTS, dasturlash, sport yoki kitob: qaysi maqsad bo'lmasin, AI senga mos sherik topadi. Har kuni isbot bilan bir-biringni oldinga itaring.",
                'IELTS, программирование, спорт или книги: AI найдёт подходящего партнёра. Каждый день подталкивайте друг друга с доказательствами.',
                'IELTS, coding, sport or reading: AI finds a partner who fits. Push each other forward every day, with proof.'
              )}
            </p>

            <div className="mt-auto pt-10 space-y-4">
              <motion.button
                whileTap={{ scale: 0.98 }}
                disabled={loadingAction !== null}
                onClick={handleGoogleSignIn}
                className="w-full h-16 rounded-full bg-white text-[#0a0f0d] border border-line text-[18px] font-bold flex items-center justify-center gap-3 disabled:opacity-60"
              >
                {loadingAction === 'google' ? <Loader2 size={20} className="animate-spin" /> : <GoogleLogoIcon />}
                <span>{t('Google orqali davom etish', 'Продолжить с Google', 'Continue with Google')}</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.98 }}
                disabled={loadingAction !== null}
                onClick={handleStartTelegram}
                className="w-full h-16 rounded-full text-white text-[18px] font-bold flex items-center justify-center gap-3 shadow-[0_10px_30px_-10px_rgba(14,165,233,0.7)] disabled:opacity-60"
                style={{ background: 'var(--sky-grad)' }}
              >
                {loadingAction === 'telegram-start' ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Send size={20} className="fill-white" />
                )}
                <span>{t('Telegram orqali davom etish', 'Продолжить с Telegram', 'Continue with Telegram')}</span>
              </motion.button>
              <p className="pt-1 text-center text-[13px] text-dim">
                {t(
                  'Davom etib, hurmat va halollik qoidalariga rozilik bildirasiz',
                  'Продолжая, вы соглашаетесь с правилами уважения и честности',
                  'By continuing you agree to the respect & honesty rules'
                )}
              </p>
            </div>
          </>
        )}

        {step === 'telegram-verify' && (
          <div className="mt-8 flex-1 flex flex-col">
            <BackButton
              onClick={() => {
                setErrorBanner(null);
                setStep('welcome');
              }}
            />
            <h1 className="mt-6 text-[34px] leading-tight font-extrabold tracking-tight">
              {t('Telegram kodi', 'Код из Telegram', 'Telegram code')}
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              {t(
                `@${tgBotUsername} botida START bosing va bot yuborgan 6 xonali kodni kiriting.`,
                `Нажмите START в @${tgBotUsername} и введите 6-значный код.`,
                `Tap START in @${tgBotUsername} and enter the 6-digit code it sends.`
              )}
            </p>

            <div
              className={`mt-6 p-4 rounded-2xl flex items-center justify-between gap-3 text-[14px] font-semibold ${
                tgStatus === 'code_sent' ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-muted'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {tgStatus === 'code_sent' ? (
                  <CheckCircle2 size={18} className="shrink-0" />
                ) : (
                  <Loader2 size={16} className="animate-spin shrink-0" />
                )}
                <span className="truncate">
                  {tgStatus === 'code_sent'
                    ? t(
                        `Kod yuborildi${tgMemberName ? ` (${tgMemberName})` : ''}`,
                        `Код отправлен${tgMemberName ? ` (${tgMemberName})` : ''}`,
                        `Code sent${tgMemberName ? ` (${tgMemberName})` : ''}`
                      )
                    : t('START kutilmoqda…', 'Ожидание START…', 'Waiting for START…')}
                </span>
              </span>
              <button
                type="button"
                onClick={() => openTelegramDeepLink(tgDeepLink, tgAppLink)}
                className="h-9 px-3 rounded-full bg-surface text-ink text-[13px] font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <ExternalLink size={14} />
                {t('Ochish', 'Открыть', 'Open')}
              </button>
            </div>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleVerifyTelegramCode();
              }}
              placeholder="••••••"
              aria-label={t('Tasdiqlash kodi', 'Код подтверждения', 'Verification code')}
              className="mt-4 w-full h-16 rounded-2xl bg-surface-2 border border-line text-center text-[28px] font-extrabold tracking-[0.5em] focus:outline-none focus:border-accent"
            />

            <div className="mt-auto pt-8">
              <PrimaryButton loading={loadingAction === 'telegram-verify'} onClick={handleVerifyTelegramCode}>
                {t('Tasdiqlash', 'Подтвердить', 'Verify')}
              </PrimaryButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
