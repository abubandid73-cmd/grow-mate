import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InstallResult, installUpdate, openInBrowser, snoozeUpdate, watchForUpdate } from '../../services/appUpdate';
import { AppUpdate } from '../../services/appUpdateInfo';

/** Card on Home when a newer APK is on the site. */
export const UpdateNotice: React.FC = () => {
  const { t, language } = useApp();
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  /** Download progress in percent while it runs. */
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<InstallResult | null>(null);
  useEffect(() => watchForUpdate(setUpdate), []);
  if (!update) return null;

  const run = async () => {
    setResult(null);
    setProgress(0);
    setResult(await installUpdate(update, setProgress));
    setProgress(null);
  };

  const hint =
    result === 'failed'
      ? t('Yuklab bo‘lmadi. Internetni tekshirib, qayta bosing.', 'Не удалось скачать. Проверьте интернет и нажмите ещё раз.', 'The download failed. Check your connection and tap again.')
      : result === 'denied'
      ? t(
          'O‘rnatish uchun ruxsat kerak. Qayta bosing va Grow Mate uchun ruxsatni yoqing.',
          'Нужно разрешение на установку. Нажмите ещё раз и включите его для Grow Mate.',
          'Installing needs your permission. Tap again and turn it on for Grow Mate.'
        )
      : result === 'ready'
      ? t('Yuklandi. O‘rnatish uchun yana bir marta bosing.', 'Загружено. Нажмите ещё раз, чтобы установить.', 'Downloaded. Tap once more to install.')
      : result === 'browser'
      ? t(
          'Fayl yuklangach, uni ochib «Yangilash»ni bosing.',
          'Когда файл загрузится, откройте его и нажмите «Обновить».',
          'When the file is downloaded, open it and tap “Update”.'
        )
      : t(
          'Telefon so‘rasa, ruxsat bering va «Yangilash»ni tasdiqlang. Ma’lumotlaringiz saqlanadi.',
          'Если телефон спросит, дайте разрешение и подтвердите обновление. Ваши данные сохранятся.',
          'If your phone asks, allow it and confirm the update. Your data stays.'
        );

  return (
    <section className="gm-card-accent mt-5 p-5 rounded-[26px] border border-accent" role="status">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[18px] font-extrabold leading-tight">
            {update.required
              ? t('Ilovani yangilash kerak', 'Нужно обновить приложение', 'Please update the app')
              : t('Yangi versiya bor', 'Есть новая версия', 'A new version is out')}{' '}
            <span className="tabular">{update.version}</span>
          </p>
          {update.notes[language] && <p className="mt-1.5 text-[15px] leading-snug text-muted">{update.notes[language]}</p>}
        </div>
        {!update.required && (
          <button
            type="button"
            onClick={() => {
              snoozeUpdate(update);
              setUpdate(null);
            }}
            aria-label={t('Keyinroq', 'Позже', 'Later')}
            className="w-11 h-11 -mt-2 -mr-2 shrink-0 rounded-full flex items-center justify-center text-muted"
          >
            <X size={20} />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={run}
        disabled={progress !== null}
        className="mt-4 w-full h-12 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2 disabled:opacity-70"
      >
        <Download size={18} />
        {progress !== null ? (
          <span className="tabular">
            {t('Yuklanmoqda', 'Загрузка', 'Downloading')} {progress}%
          </span>
        ) : result === 'ready' ? (
          t('O‘rnatish', 'Установить', 'Install')
        ) : (
          t('Yangilash', 'Обновить', 'Update')
        )}
      </button>
      <p className={`mt-2.5 text-[14px] leading-snug ${result === 'failed' || result === 'denied' ? 'text-coral font-semibold' : 'text-muted'}`}>
        {hint}
      </p>
      {(result === 'failed' || result === 'denied') && (
        <button type="button" onClick={openInBrowser} className="mt-1 h-11 text-[15px] font-bold text-accent">
          {t('Brauzer orqali yuklash', 'Скачать через браузер', 'Download in the browser')}
        </button>
      )}
    </section>
  );
};
