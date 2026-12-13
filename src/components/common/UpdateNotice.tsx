import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { APK_URL, snoozeUpdate, watchForUpdate } from '../../services/appUpdate';
import { AppUpdate } from '../../services/appUpdateInfo';

/** Card on Home when a newer APK is on the site. */
export const UpdateNotice: React.FC = () => {
  const { t, language } = useApp();
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  useEffect(() => watchForUpdate(setUpdate), []);
  if (!update) return null;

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
        onClick={() => window.open(APK_URL, '_blank')}
        className="mt-4 w-full h-12 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2"
      >
        <Download size={18} /> {t('Yangilash', 'Обновить', 'Update')}
      </button>
      <p className="mt-2.5 text-[13px] leading-snug text-muted">
        {t(
          'Fayl yuklangach, uni ochib «Yangilash»ni bosing. Ma’lumotlaringiz saqlanadi.',
          'Когда файл загрузится, откройте его и нажмите «Обновить». Ваши данные сохранятся.',
          'When the file is downloaded, open it and tap “Update”. Your data stays.'
        )}
      </p>
    </section>
  );
};
