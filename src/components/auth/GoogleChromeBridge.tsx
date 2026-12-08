import React, { useState } from 'react';
import { Sparkles, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  ANDROID_RETURN_TO_APP_INTENT,
  completeGoogleChromeBridge,
} from '../../services/firebase';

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

export const GoogleChromeBridge: React.FC<{ stateId: string }> = ({ stateId }) => {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectAccount = async () => {
    setError(null);
    setLoading(true);
    try {
      await completeGoogleChromeBridge(stateId);
      setDone(true);
      // Immediately switch back from Chrome into the Grow Mate Android app
      window.setTimeout(() => {
        window.location.href = ANDROID_RETURN_TO_APP_INTENT;
      }, 250);
    } catch (err: any) {
      setError(err?.message || 'Google orqali tasdiqlab bo‘lmadi. Qayta urinib ko‘ring.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center max-w-md mx-auto px-6 py-8 bg-gradient-to-b from-[#EFFAF7] via-[#F7FBFA] to-white">
      <div className="rounded-[30px] bg-white p-6 shadow-[0_18px_45px_-12px_rgba(17,19,21,0.12)] border border-black/[0.06] space-y-5 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#111315] text-white flex items-center justify-center mx-auto shadow-md">
          {done ? <CheckCircle2 size={28} className="text-[#10B981]" /> : <Sparkles size={26} />}
        </div>

        {done ? (
          <>
            <div className="space-y-1.5">
              <h2 className="text-[20px] font-bold text-[#111315]">
                Muvaffaqiyatli tasdiqlandi!
              </h2>
              <p className="text-xs font-medium text-[#6B7280] leading-relaxed">
                Grow Mate ilovasiga qaytilmoqda. Agar ilova avtomatik ochilmasa, pastdagi tugmani bosing.
              </p>
            </div>
            <a
              href={ANDROID_RETURN_TO_APP_INTENT}
              className="w-full h-14 px-5 rounded-full bg-[#111315] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <span>Grow Mate ilovasiga qaytish</span>
              <ArrowRight size={16} />
            </a>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <h2 className="text-[20px] font-bold text-[#111315]">
                Google orqali Grow Mate&apos;ga kirish
              </h2>
              <p className="text-xs font-medium text-[#6B7280] leading-relaxed">
                Tasdiqlashdan so&apos;ng siz avtomatik ravishda Grow Mate ilovasiga qaytarilasiz.
              </p>
            </div>

            {error && (
              <p className="text-xs font-bold text-rose-600 bg-rose-50 p-3 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleSelectAccount}
              className="w-full h-14 px-5 rounded-full bg-[#111315] hover:bg-[#1E2226] text-white text-[13px] font-bold flex items-center justify-center gap-3 shadow-md disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Tekshirilmoqda...</span>
                </>
              ) : (
                <>
                  <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                    <GoogleLogoIcon />
                  </span>
                  <span>Google akkauntni tanlash</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
