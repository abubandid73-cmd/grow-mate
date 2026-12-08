import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ChevronLeft,
  Loader2,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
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
    <div className="min-h-[calc(100vh-44px)] flex flex-col justify-between max-w-md mx-auto pt-4 relative">
      {/* Top Language Pill */}
      <div className="px-6 flex justify-end">
        <button
          type="button"
          onClick={cycleLanguage}
          className="h-9 px-3 rounded-full ios-glass-button text-[11px] font-extrabold text-[#111315]"
        >
          {language === 'uz' ? '🇺🇿 UZ' : language === 'ru' ? '🇷🇺 RU' : '🇬🇧 EN'}
        </button>
      </div>

      {/* Calm Error / Recovery Banner */}
      <AnimatePresence>
        {errorBanner && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            role="alert"
            className="mx-5 mt-2 p-3.5 rounded-2xl bg-[#111315] text-white shadow-xl flex items-start justify-between gap-2.5 z-50 border border-white/10"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={17} className="shrink-0 mt-0.5 text-amber-400" />
              <div className="space-y-1">
                <p className="text-xs font-bold leading-snug">{errorBanner}</p>
              </div>
            </div>
            <button
              onClick={() => setErrorBanner(null)}
              className="text-[11px] font-extrabold underline shrink-0 opacity-85 hover:opacity-100"
            >
              {t('Yopish', 'Закрыть', 'Dismiss')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UPPER BRAND HERO SECTION */}
      <div className="px-6 pt-4 pb-5 flex flex-col items-center text-center space-y-3.5 my-auto">
        <div className="w-22 h-22 rounded-[28px] bg-white/70 backdrop-blur-xl border border-white p-3.5 flex items-center justify-center shadow-[0_18px_40px_-10px_rgba(17,19,21,0.12)]">
          <div className="w-14 h-14 rounded-2xl bg-[#111315] text-white flex items-center justify-center shadow-md">
            <Sparkles size={27} className="stroke-[2.2]" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[30px] font-extrabold text-[#111315] tracking-tight leading-none">
            Grow Mate
          </h1>
          <p className="text-[13px] font-medium text-[#6B7280]">
            {t(
              'Hamfikringizni toping. Birga rivojlaning.',
              'Найдите единомышленников. Растите вместе.',
              'Find your people. Grow together.'
            )}
          </p>
        </div>
      </div>

      {/* LOWER WHITE ELEVATED AUTHENTICATION SHEET */}
      <div className="zenvest-bottom-sheet px-6 pt-7 pb-10 flex flex-col justify-between space-y-6">
        {step === 'welcome' && (
          <div className="space-y-6">
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-[23px] font-bold text-[#111315] tracking-tight">
                {t('Grow Mate’ga xush kelibsiz', 'Добро пожаловать в Grow Mate', 'Welcome to Grow Mate')}
              </h2>
              <p className="text-xs font-medium text-[#6B7280] leading-relaxed">
                {t(
                  'Haqiqiy maqsaddoshlar bilan bog‘lanish va kunlik rejangizni yuritish uchun Google yoki Telegram orqali kiring.',
                  'Войдите через Google или Telegram, чтобы находить партнеров по целям и вести свой план.',
                  'Sign in with Google or Telegram to match with real accountability partners and track your goals.'
                )}
              </p>
            </div>

            <div className="space-y-3">
              {/* 1. Real Google Sign-In */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                disabled={loadingAction !== null}
                onClick={handleGoogleSignIn}
                className="w-full h-14 px-5 rounded-full bg-[#111315] hover:bg-[#1E2226] text-white text-[13px] font-bold flex items-center justify-center gap-3 shadow-[0_10px_24px_-6px_rgba(17,19,21,0.35)] transition-all disabled:opacity-60"
              >
                {loadingAction === 'google' ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{t('Google ochilmoqda...', 'Вход через Google...', 'Signing in with Google...')}</span>
                  </>
                ) : (
                  <>
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs">
                      <GoogleLogoIcon />
                    </span>
                    <span>{t('Google orqali kirish', 'Войти через Google', 'Continue with Google')}</span>
                  </>
                )}
              </motion.button>

              {/* 2. Real Telegram Bot Auth */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                disabled={loadingAction !== null}
                onClick={handleStartTelegram}
                className="w-full h-14 px-5 rounded-full bg-[#F2F4F7] hover:bg-[#E5E9F0] text-[#111315] text-[13px] font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-60"
              >
                {loadingAction === 'telegram-start' ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{t('Telegram ochilmoqda...', 'Открытие Telegram...', 'Opening Telegram...')}</span>
                  </>
                ) : (
                  <>
                    <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs">
                      <TelegramLogoIcon />
                    </span>
                    <span>{t('Telegram orqali kirish', 'Войти через Telegram', 'Continue with Telegram')}</span>
                  </>
                )}
              </motion.button>
            </div>

            <p className="text-[11px] text-center font-medium text-[#6B7280] pt-1">
              {t(
                '100% bepul kirish • Telegram kod faqat rasmiy bot ichida yuboriladi',
                'Бесплатный вход • Код отправляется только внутри Telegram бота',
                'Free & secure • Codes are sent strictly inside Telegram'
              )}
            </p>
          </div>
        )}

        {step === 'telegram-verify' && (
          <div className="space-y-5">
            <button
              onClick={() => {
                setErrorBanner(null);
                setStep('welcome');
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#111315]"
            >
              <ChevronLeft size={16} />
              <span>{t('Orqaga', 'Назад', 'Back')}</span>
            </button>

            <div className="space-y-1.5">
              <h2 className="text-[21px] font-bold text-[#111315] tracking-tight">
                {t('Telegram tasdiqlash kodi', 'Код из Telegram', 'Telegram Verification')}
              </h2>
              <p className="text-xs font-medium text-[#6B7280] leading-relaxed">
                {t(
                  `1) @${tgBotUsername} botida START bosing. 2) Bot yuborgan 6 xonali kodni kiriting (yoki botda "✅ Kirishni tasdiqlash" tugmasini bosing).`,
                  `1) Нажмите START в боте @${tgBotUsername}. 2) Введите 6-значный код (или нажмите кнопку подтверждения в боте).`,
                  `1) Tap START in @${tgBotUsername}. 2) Enter the 6-digit code sent by the bot (or tap Approve inside Telegram).`
                )}
              </p>
            </div>

            {/* Live Telegram Bot Status Pill */}
            <div
              className={`p-3 rounded-2xl flex items-center justify-between gap-2 text-xs font-bold ${
                tgStatus === 'code_sent'
                  ? 'bg-[#10B981]/12 text-[#0F9F6E]'
                  : 'bg-[#F2F4F7] text-[#6B7280]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {tgStatus === 'code_sent' ? (
                  <CheckCircle2 size={15} className="shrink-0" />
                ) : (
                  <Loader2 size={14} className="animate-spin shrink-0" />
                )}
                <span className="truncate">
                  {tgStatus === 'code_sent'
                    ? t(
                        `Kod Telegram'ga yuborildi${tgMemberName ? ` (${tgMemberName})` : ''}!`,
                        `Код отправлен в Telegram${tgMemberName ? ` (${tgMemberName})` : ''}!`,
                        `Code sent in Telegram${tgMemberName ? ` (${tgMemberName})` : ''}!`
                      )
                    : t(
                        `@${tgBotUsername} da START bosilishi kutilmoqda...`,
                        `Ожидание START в @${tgBotUsername}...`,
                        `Waiting for START in @${tgBotUsername}...`
                      )}
                </span>
              </span>

              <button
                type="button"
                onClick={() => openTelegramDeepLink(tgDeepLink, tgAppLink)}
                className="px-2.5 py-1 rounded-full bg-white text-[#111315] text-[11px] font-extrabold inline-flex items-center gap-1 shadow-2xs shrink-0"
              >
                <ExternalLink size={11} />
                <span>{t('Ochish', 'Открыть', 'Open')}</span>
              </button>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleVerifyTelegramCode();
              }}
              placeholder="••••••"
              className="w-full h-14 rounded-2xl bg-[#F2F4F7] text-center text-2xl font-extrabold tracking-[0.45em] text-[#111315] focus:outline-none"
            />

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={loadingAction !== null}
              onClick={handleVerifyTelegramCode}
              className="w-full h-14 rounded-full bg-[#111315] hover:bg-[#1E2226] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60"
            >
              {loadingAction === 'telegram-verify' ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{t('Tekshirilmoqda...', 'Проверка...', 'Verifying...')}</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>{t('Tasdiqlash va Kirish', 'Подтвердить и войти', 'Verify & Continue')}</span>
                </>
              )}
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
};
