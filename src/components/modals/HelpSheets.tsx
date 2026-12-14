import React from 'react';
import { Copy, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/** The same address as in the privacy policy (server/legalPages.ts). */
export const SUPPORT_EMAIL = 'growmate.support@gmail.com';

export const SupportSheet: React.FC = () => {
  const { t, showToast } = useApp();
  const faq = [
    {
      q: t('Sherik qanday tanlanadi?', 'Как подбирается партнёр?', 'How are partners chosen?'),
      a: t(
        'Yo‘nalishingiz bir xil odamlar ko‘rsatiladi. Daraja, vaqt, temp va hudud qancha yaqin bo‘lsa, moslik foizi shuncha yuqori.',
        'Показываем людей с тем же направлением. Чем ближе уровень, время, темп и регион, тем выше процент совпадения.',
        'You see people with the same goal area. The closer the level, time, pace and region, the higher the match.'
      ),
    },
    {
      q: t('Ketma-ket kunlar qanday hisoblanadi?', 'Как считаются дни подряд?', 'How is my streak counted?'),
      a: t(
        'Har kuni check-in yuborsangiz, qator davom etadi. Bir kun o‘tkazib yuborsangiz, u qaytadan boshlanadi.',
        'Серия растёт, пока вы отправляете check-in каждый день. Пропустите день, и она начнётся заново.',
        'It grows while you send a check-in every day. Miss a day and it starts again.'
      ),
    },
    {
      q: t('Ilovani o‘chirsam, ma’lumotlarim qoladimi?', 'Сохранятся ли данные, если удалить приложение?', 'Is my data kept if I uninstall?'),
      a: t(
        'Ha. Vazifa, maqsad va ballaringiz hisobingizda saqlanadi. Qayta o‘rnatib, shu hisob bilan kiring.',
        'Да. Задачи, цели и баллы хранятся в аккаунте. Установите приложение снова и войдите в тот же аккаунт.',
        'Yes. Your tasks, goals and points are kept in your account. Install the app again and sign in to the same account.'
      ),
    },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      showToast(t('Manzil nusxalandi', 'Адрес скопирован', 'Address copied'));
    } catch {
      showToast(t('Nusxalab bo‘lmadi', 'Не удалось скопировать', 'Could not copy'));
    }
  };
  return (
    <div className="pt-1 pb-2">
      <div className="space-y-2.5">
        {faq.map((f) => (
          <div key={f.q} className="p-4 rounded-[20px] bg-surface-2">
            <p className="text-[16px] font-bold">{f.q}</p>
            <p className="mt-1 text-[15px] leading-snug text-muted">{f.a}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-[15px] leading-snug text-muted">
        {t('Javob topmadingizmi? Bizga email yozing:', 'Не нашли ответ? Напишите нам:', 'No answer here? Write to us:')}{' '}
        <b className="text-ink break-all">{SUPPORT_EMAIL}</b>
      </p>
      <button
        type="button"
        onClick={() => {
          window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Grow Mate ${__APP_VERSION__}`)}`;
        }}
        className="mt-4 w-full h-14 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2"
      >
        <Mail size={19} /> {t('Email yozish', 'Написать письмо', 'Write an email')}
      </button>
      <button type="button" onClick={copy} className="mt-2.5 w-full h-14 rounded-full gm-btn-secondary text-[16px] flex items-center justify-center gap-2">
        <Copy size={19} /> {t('Manzilni nusxalash', 'Скопировать адрес', 'Copy the address')}
      </button>
    </div>
  );
};

export const AboutSheet: React.FC = () => {
  const { t } = useApp();
  const points = [
    {
      title: t('Sherik', 'Партнёр', 'A partner'),
      text: t('Maqsadi siznikiga o‘xshash odam bilan birga harakat qilasiz.', 'Вы идёте к цели вместе с человеком, у которого похожая цель.', 'You work alongside someone with a similar goal.'),
    },
    {
      title: 'Check-in',
      text: t('Har kuni nima qilganingizni belgilaysiz, sherigingiz buni ko‘radi.', 'Каждый день вы отмечаете, что сделали, и партнёр это видит.', 'Every day you mark what you did, and your partner sees it.'),
    },
    {
      title: t('AI murabbiy', 'AI-коуч', 'AI coach'),
      text: t('Maqsadingizni haftalik rejaga bo‘lib beradi.', 'Разбивает цель на недельный план.', 'Turns your goal into a weekly plan.'),
    },
  ];
  return (
    <div className="pt-1 pb-2">
      <div className="flex items-center gap-4">
        <img src="/logo.png" alt="" className="w-16 h-16 rounded-[20px] object-cover shrink-0" />
        <div>
          <p className="text-[20px] font-extrabold">Grow Mate</p>
          <p className="text-[15px] text-muted tabular">
            {t('Versiya', 'Версия', 'Version')} {__APP_VERSION__}
          </p>
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        {points.map((p) => (
          <div key={p.title} className="p-4 rounded-[20px] bg-surface-2">
            <p className="text-[16px] font-bold">{p.title}</p>
            <p className="mt-1 text-[15px] leading-snug text-muted">{p.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-[13px] text-dim">© 2026 Grow Mate · growmate.website</p>
    </div>
  );
};
