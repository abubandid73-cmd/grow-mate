import React, { useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Mic, Plus, Square, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CheckInItem, Mood, ProofType } from '../types';
import { TRUST_RULES, skillForTitle, trustGain } from '../services/growth';
import { planText } from '../services/planTexts';
import { IconButton, PrimaryButton, Screen } from '../components/ui';

// Proofs are stored in Firestore (1 MiB per doc), so audio stays short and low-bitrate.
const AUDIO_LIMIT_S = 60;

function parseMinutes(duration?: string): number {
  const n = parseInt(duration || '', 10);
  return Number.isNaN(n) ? 30 : n;
}

export const CheckInScreen: React.FC = () => {
  const { t, language, tasks, today, todayCheckIn, trust, activeAIPlan, submitCheckIn, toggleTask, navigateBack, showToast } = useApp();

  const todayTasks = tasks.filter((tk) => tk.date === today);
  const options: { key: string; item: CheckInItem; taskId?: string }[] =
    todayTasks.length > 0
      ? todayTasks.map((tk) => ({
          key: tk.id,
          taskId: tk.id,
          item: { title: tk.title, minutes: parseMinutes(tk.duration), skill: skillForTitle(tk.title) },
        }))
      : activeAIPlan.routines.map((r) => ({
          key: r.id,
          item: { title: planText(r.title, language), minutes: parseMinutes(r.duration), skill: skillForTitle(r.title) },
        }));

  // What was already sent today is shown again, so a second check-in adds to it instead of replacing it.
  const [extra, setExtra] = useState<CheckInItem[]>(() =>
    (todayCheckIn?.items || []).filter((it) => !options.some((o) => o.item.title === it.title))
  );
  const [selected, setSelected] = useState<Set<string>>(() => {
    const prev = new Set(todayCheckIn?.items.map((i) => i.title));
    return new Set(options.filter((o) => prev.has(o.item.title) || (o.taskId && todayTasks.find((tk) => tk.id === o.taskId)?.completed)).map((o) => o.key));
  });
  const [customTitle, setCustomTitle] = useState('');
  const [proofType, setProofType] = useState<ProofType>(todayCheckIn?.proofType || 'none');
  const [proofFile, setProofFile] = useState<Blob | null>(null);
  const [proofExt, setProofExt] = useState('');
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>(todayCheckIn?.mood || 'good');
  const [sending, setSending] = useState(false);

  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recorderRef.current?.stream.getTracks().forEach((tr) => tr.stop());
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    },
    []
  );

  const setProof = (blob: Blob | null, ext: string) => {
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(blob);
    setProofExt(ext);
    setProofPreview(blob ? URL.createObjectURL(blob) : null);
  };

  const chooseProof = (type: ProofType) => {
    if (recording) stopRecording();
    setProofType(type);
    setProof(null, '');
  };

  const stopRecording = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setRecording(false);
  };

  useEffect(() => {
    if (recording && seconds >= AUDIO_LIMIT_S) stopRecording();
  }, [recording, seconds]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const type = recorder.mimeType || 'audio/webm';
        setProof(new Blob(chunks, { type }), type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm');
      };
      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      showToast(t('Mikrofonga ruxsat berilmadi', 'Нет доступа к микрофону', 'Microphone access denied'));
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setProof(f, (f.name.split('.').pop() || 'jpg').toLowerCase());
    e.target.value = '';
  };

  const addCustom = () => {
    const title = customTitle.trim();
    if (!title) return;
    setExtra((prev) => [...prev, { title, minutes: 30, skill: skillForTitle(title) }]);
    setCustomTitle('');
  };

  // Text typed in the "add" field counts even if "+" was never tapped.
  const typed = customTitle.trim();
  const chosenItems = [
    ...options.filter((o) => selected.has(o.key)).map((o) => o.item),
    ...extra,
    ...(typed ? [{ title: typed, minutes: 30, skill: skillForTitle(typed) }] : []),
  ];
  const needsFile = proofType !== 'none' && !proofFile && !(todayCheckIn?.proofUrl && todayCheckIn.proofType === proofType);
  const hadProof = Boolean(todayCheckIn && todayCheckIn.proofType !== 'none');
  // Exactly what the trust score will get (Profile → Rules), and why when it is nothing.
  const gain = trustGain(proofType, hadProof, trust.score);

  const submit = async () => {
    if (chosenItems.length === 0 || needsFile) return;
    setSending(true);
    try {
      await submitCheckIn({
        items: chosenItems,
        plannedCount: Math.max(options.length, chosenItems.length),
        proofType,
        proofFile: proofFile || undefined,
        proofExt,
        mood,
      });
      options
        .filter((o) => o.taskId && selected.has(o.key) && !todayTasks.find((tk) => tk.id === o.taskId)?.completed)
        .forEach((o) => toggleTask(o.taskId!));
      setCustomTitle('');
      navigateBack();
    } catch (err: any) {
      showToast(
        err?.message ||
          t('Yuborib bo‘lmadi, internetni tekshiring', 'Не удалось отправить', 'Could not send, check your connection')
      );
    } finally {
      setSending(false);
    }
  };

  const proofOptions: { id: ProofType; label: string }[] = [
    { id: 'none', label: t("Yo'q", 'Нет', 'None') },
    { id: 'screen', label: t('Skrin', 'Скрин', 'Screen') },
    { id: 'photo', label: t('Foto', 'Фото', 'Photo') },
    { id: 'audio', label: t('Audio', 'Аудио', 'Audio') },
  ];
  const moods: { id: Mood; label: string }[] = [
    { id: 'hard', label: t('Qiyin', 'Тяжело', 'Hard') },
    { id: 'ok', label: t("O'rta", 'Норм', 'Okay') },
    { id: 'good', label: t('Yaxshi', 'Хорошо', 'Good') },
    { id: 'great', label: t("A'lo", 'Отлично', 'Great') },
  ];
  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <Screen tone="amber" withNav={false} className="min-h-[100dvh] flex flex-col">
      <div className="relative flex items-center justify-center">
        <IconButton label={t('Yopish', 'Закрыть', 'Close')} onClick={navigateBack} className="absolute left-0">
          <X size={24} />
        </IconButton>
        <h1 className="h-14 flex items-center text-[22px] font-extrabold">Check-in</h1>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <span className={`text-[80px] leading-[0.9] font-extrabold tabular ${gain ? 'text-amber' : 'text-muted'}`}>+{gain}</span>
        <div>
          <p className="text-[22px] font-extrabold">{t('ishonch', 'доверия', 'trust')}</p>
          <p className="text-[15px] leading-snug text-muted">
            {gain
              ? t('shu check-in uchun', 'за этот check-in', 'for this check-in')
              : hadProof
              ? t('bugungisi allaqachon olingan', 'за сегодня уже начислено', 'already earned today')
              : proofType === 'none'
              ? t(`isbot qo‘shsangiz +${TRUST_RULES.proof}`, `с подтверждением +${TRUST_RULES.proof}`, `+${TRUST_RULES.proof} with proof`)
              : t('ishonch eng yuqorida', 'доверие уже на максимуме', 'trust is already at the top')}
          </p>
        </div>
      </div>

      <p className="mt-8 mb-3 text-[16px] font-semibold text-muted">1. {t('Nima qildingiz?', 'Что сделали?', 'What did you do?')}</p>
      {options.length === 0 && extra.length === 0 && (
        <p className="mb-3 text-[15px] text-muted leading-snug">
          {t(
            'Bugun uchun vazifa yo‘q. Bugun nima qilganingizni pastga yozing.',
            'На сегодня задач нет. Напишите ниже, что сделали сегодня.',
            'No tasks for today. Write below what you did today.'
          )}
        </p>
      )}
      <div className="space-y-3">
        {options.map((o) => {
          const on = selected.has(o.key);
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setSelected((prev) => {
                  const next = new Set(prev);
                  if (on) next.delete(o.key);
                  else next.add(o.key);
                  return next;
                })
              }
              className={`w-full min-h-[64px] pl-6 pr-3 py-2 rounded-full border flex items-center justify-between gap-3 text-left transition-colors ${
                on ? 'gm-card-accent' : 'bg-surface border-line'
              }`}
            >
              <span className="text-[17px] font-semibold">{o.item.title}</span>
              <span
                className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${
                  on ? 'gm-pill-accent !shadow-none' : 'bg-surface-3'
                }`}
              >
                {on && <Check size={22} strokeWidth={3} />}
              </span>
            </button>
          );
        })}
        {extra.map((it, i) => (
          <div key={`${it.title}-${i}`} className="w-full min-h-[64px] pl-6 pr-3 rounded-full gm-card-accent flex items-center justify-between gap-3">
            <span className="text-[17px] font-semibold">{it.title}</span>
            <button
              type="button"
              aria-label={t("O'chirish", 'Удалить', 'Remove')}
              onClick={() => setExtra((prev) => prev.filter((_, j) => j !== i))}
              className="w-11 h-11 rounded-full bg-surface-3 flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCustom()}
            placeholder={
              options.length === 0 && extra.length === 0
                ? t('Masalan: 30 daqiqa ingliz tili', 'Например: 30 минут английского', 'e.g. 30 min of English')
                : t('Boshqa ish qo‘shish…', 'Добавить другое…', 'Add something else…')
            }
            className="flex-1 h-14 px-6 rounded-full bg-surface border border-line text-[16px] focus:outline-none focus:border-accent"
          />
          <IconButton label={t("Qo'shish", 'Добавить', 'Add')} onClick={addCustom}>
            <Plus size={22} />
          </IconButton>
        </div>
      </div>

      <div className="mt-8 mb-3 flex items-center justify-between">
        <p className="text-[16px] font-semibold text-muted">2. {t('Isbot (ixtiyoriy)', 'Доказательство (необязательно)', 'Proof (optional)')}</p>
        <p className="text-[14px] text-muted">{t(`isbot = +${TRUST_RULES.proof} ishonch`, `пруф = +${TRUST_RULES.proof} доверия`, `proof = +${TRUST_RULES.proof} trust`)}</p>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {proofOptions.map((p) => {
          const on = p.id === proofType;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => chooseProof(p.id)}
              className={`h-[88px] rounded-[24px] flex flex-col items-center justify-center gap-1 border transition-colors ${
                on ? 'border-transparent text-[#3a2200]' : 'bg-surface border-line'
              }`}
              style={on ? { background: 'var(--amber-grad)' } : undefined}
            >
              <span className="text-[18px] font-extrabold">{p.label}</span>
              <span className={`text-[14px] font-semibold ${on ? '' : 'text-muted'}`}>+{p.id === 'none' ? 0 : TRUST_RULES.proof}</span>
            </button>
          );
        })}
      </div>

      {proofType !== 'none' && (
        <div className="mt-3">
          {proofType === 'audio' ? (
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className="w-full h-16 rounded-[24px] border-2 border-dashed border-line-strong flex items-center justify-center gap-2.5 text-[17px] font-bold"
            >
              {recording ? (
                <>
                  <Square size={18} className="text-coral fill-current" /> {t("To'xtatish", 'Стоп', 'Stop')} · <span className="tabular">{mmss}</span>
                </>
              ) : proofFile ? (
                <>
                  <Mic size={20} /> {t('Qayta yozish', 'Перезаписать', 'Record again')}
                </>
              ) : (
                <>
                  <Upload size={20} /> {t('Ovoz yozish (1 daqiqa)', 'Записать голос (1 мин)', 'Record voice (1 min)')}
                </>
              )}
            </button>
          ) : (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture={proofType === 'photo' ? 'environment' : undefined}
                onChange={onFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-16 rounded-[24px] border-2 border-dashed border-line-strong flex items-center justify-center gap-2.5 text-[17px] font-bold"
              >
                <ImageIcon size={20} />
                {proofFile
                  ? t('Boshqa rasm tanlash', 'Выбрать другое', 'Choose another')
                  : proofType === 'photo'
                  ? t('Foto olish', 'Сделать фото', 'Take a photo')
                  : t('Skrinshot yuklash', 'Загрузить скриншот', 'Upload screenshot')}
              </button>
            </>
          )}
          {proofPreview && proofType === 'audio' && !recording && (
            <audio src={proofPreview} controls className="mt-3 w-full" />
          )}
          {proofPreview && proofType !== 'audio' && (
            <img src={proofPreview} alt="" className="mt-3 w-full max-h-56 object-cover rounded-[20px]" />
          )}
        </div>
      )}

      <p className="mt-8 mb-3 text-[16px] font-semibold text-muted">3. {t('Kayfiyat', 'Настроение', 'Mood')}</p>
      <div className="grid grid-cols-4 gap-2.5">
        {moods.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === mood}
            onClick={() => setMood(m.id)}
            className={`h-14 rounded-full text-[16px] font-bold transition-colors ${
              m.id === mood ? 'bg-invert text-invert-ink' : 'bg-surface border border-line'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-auto pt-10">
        {!sending && (chosenItems.length === 0 || needsFile || recording) && (
          <p className="mb-3 text-center text-[15px] font-semibold text-muted">
            {recording
              ? t('Avval ovoz yozishni to‘xtating', 'Сначала остановите запись', 'Stop recording first')
              : chosenItems.length === 0
              ? t('Kamida bitta ishni belgilang yoki yozing', 'Отметьте или напишите хотя бы одно дело', 'Pick or write at least one thing')
              : proofType === 'audio'
              ? t('Ovoz yozing yoki isbotni “Yo‘q” qiling', 'Запишите голос или выберите «Нет»', 'Record your voice or choose “None”')
              : t('Rasm qo‘shing yoki isbotni “Yo‘q” qiling', 'Добавьте фото или выберите «Нет»', 'Add a picture or choose “None”')}
          </p>
        )}
        <PrimaryButton disabled={chosenItems.length === 0 || needsFile || recording} loading={sending} onClick={submit}>
          {t('Yuborish', 'Отправить', 'Send')}
        </PrimaryButton>
      </div>
    </Screen>
  );
};
