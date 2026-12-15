import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { TRUST_MAX } from '../../services/growth';
import { Tier } from '../../types';
import { Avatar } from '../ui';
import { TierIcon } from './TierBadge';

/** Something worth a moment of the whole screen. They are shown one after another. */
export type CelebrationEvent =
  | { kind: 'partner'; id: string; name: string }
  | { kind: 'trust'; from: number; to: number }
  | { kind: 'friend'; from: number; to: number; needed: number; goal: 'PRO' | 'ULTRA' | null }
  | { kind: 'tier'; tier: Exclude<Tier, 'free'>; perDay: number };

/** These close by themselves; the others wait for a tap. */
const SHORT_MS = 3400;

/** Quick at first, then a long soft stop. No bounce. */
const SOFT = [0.16, 1, 0.3, 1] as const;

/** A flash of light with streaks shooting out of it, and slow light that stays behind. */
const Light: React.FC<{ delay?: number; colors: [string, string, string] }> = ({ delay = 0, colors: [c1, c2, c3] }) => (
  <span className="cel-light" aria-hidden style={{ '--c1': c1, '--c2': c2, '--c3': c3, '--d': `${delay}s` } as React.CSSProperties}>
    <i className="cel-veil" />
    <i className="cel-veil" />
    <i className="cel-bloom" />
    {Array.from({ length: 22 }, (_, i) => (
      <i
        key={i}
        className="cel-streak"
        style={
          {
            '--angle': `${i * 16.4 + ((i * 53) % 11)}deg`,
            '--len': `${46 + ((i * 41) % 90)}px`,
            '--far': `${170 + ((i * 67) % 170)}px`,
            '--at': `${delay + ((i * 29) % 13) * 0.014}s`,
          } as React.CSSProperties
        }
      />
    ))}
  </span>
);
const GREEN: [string, string, string] = ['var(--accent)', '#10b981', 'var(--blue)'];
const BLUE: [string, string, string] = ['var(--blue)', '#3b82f6', 'var(--accent)'];

const Title: React.FC<{ children: React.ReactNode; text?: string; delay?: number }> = ({ children, text, delay = 0.35 }) => (
  <motion.div initial={{ opacity: 0, y: 34, filter: 'blur(12px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay, duration: 0.8, ease: SOFT }} className="relative">
    <p className="mt-10 text-[30px] leading-tight font-extrabold tracking-tight">{children}</p>
    {text && <p className="mt-2 text-[17px] leading-snug text-muted">{text}</p>}
  </motion.div>
);

/** A number that runs from one value to another. */
const Count: React.FC<{ from: number; to: number; delay: number }> = ({ from, to, delay }) => {
  const still = useReducedMotion();
  const [value, setValue] = useState(still ? to : from);
  useEffect(() => {
    if (still) return;
    const run = animate(from, to, { delay, duration: 0.8, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) });
    return () => run.stop();
  }, [from, to, delay, still]);
  return <>{value}</>;
};

const PartnerScene: React.FC<{ id: string; name: string }> = ({ id, name }) => {
  const { t, user } = useApp();
  const first = name.split(' ')[0];
  return (
    <>
      <div className="relative h-[130px] flex items-center justify-center [perspective:900px]">
        <Light delay={0.5} colors={GREEN} />
        {/* They come out of the depth from both sides and settle next to each other. */}
        <motion.span className="relative z-10 rounded-full ring-4 ring-bg shadow-[0_24px_50px_rgba(0,0,0,0.55)]" initial={{ x: -260, scale: 2.1, rotateY: 70, opacity: 0, filter: 'blur(10px)' }} animate={{ x: 14, scale: 1, rotateY: 0, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 1.05, ease: SOFT }}>
          <Avatar name={user.name || 'A'} seed={user.uid || user.id} size={116} />
        </motion.span>
        <motion.span className="relative rounded-full ring-4 ring-bg shadow-[0_24px_50px_rgba(0,0,0,0.55)]" initial={{ x: 260, scale: 0.35, rotateY: -70, opacity: 0, filter: 'blur(10px)' }} animate={{ x: -14, scale: 1, rotateY: 0, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 1.05, ease: SOFT, delay: 0.06 }}>
          <Avatar name={name} seed={id} size={116} />
        </motion.span>
      </div>
      <Title text={t('Endi bir-biringizning check-in’laringizni ko‘rasiz', 'Теперь вы видите чек-ины друг друга', 'You now see each other’s check-ins')} delay={0.55}>
        {t(`Siz va ${first} endi sheriksiz`, `Вы и ${first} теперь партнёры`, `You and ${first} are partners`)}
      </Title>
    </>
  );
};

const TrustScene: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const { t } = useApp();
  const r = 84;
  const part = (score: number) => Math.max(0, Math.min(1, score / TRUST_MAX));
  return (
    <>
      <div className="relative w-[200px] h-[200px] mx-auto">
        <Light delay={0.75} colors={BLUE} />
        <motion.svg viewBox="0 0 200 200" className="relative -rotate-90" initial={{ scale: 1.5, opacity: 0, filter: 'blur(14px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.9, ease: SOFT }} aria-hidden>
          <circle cx="100" cy="100" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="16" />
          <motion.circle
            cx="100" cy="100" r={r} fill="none" stroke="var(--blue)" strokeWidth="16" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: part(to) }} transition={{ delay: 0.15, duration: 1, ease: [0.3, 0, 0.2, 1] }}
          />
        </motion.svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[58px] leading-none font-extrabold tabular"><Count from={from} to={to} delay={0.35} /></span>
          <span className="mt-1 text-[16px] text-muted">/ {TRUST_MAX}</span>
        </div>
        <motion.span
          className="absolute -right-3 top-2 h-12 px-4 rounded-full bg-accent text-accent-ink text-[20px] font-extrabold flex items-center tabular"
          initial={{ scale: 2.2, opacity: 0, filter: 'blur(10px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.6, ease: SOFT, delay: 0.85 }}
        >
          +{to - from}
        </motion.span>
      </div>
      <Title text={t('Isbotli check-in uchun', 'За check-in с подтверждением', 'For a check-in with proof')}>
        {t('Ishonch balingiz oshdi', 'Доверие выросло', 'Your trust went up')}
      </Title>
    </>
  );
};

const FriendScene: React.FC<{ from: number; to: number; needed: number; goal: 'PRO' | 'ULTRA' | null }> = ({ from, to, needed, goal }) => {
  const { t } = useApp();
  const left = needed - to;
  return (
    <>
      <div className="relative flex justify-center">
        <Light delay={0.45} colors={GREEN} />
        <motion.p className="relative text-[84px] leading-none font-extrabold tabular" initial={{ scale: 1.9, opacity: 0, filter: 'blur(16px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.8, ease: SOFT }}>
          <Count from={from} to={to} delay={0.4} />
          {goal && <span className="text-[40px] text-muted">/{needed}</span>}
        </motion.p>
      </div>
      {goal && (
        <div className="relative mt-8 flex gap-2" aria-hidden>
          {Array.from({ length: needed }, (_, i) => (
            <span key={i} className="h-3 flex-1 rounded-full bg-surface-3 overflow-hidden">
              {i < to && (
                <motion.span
                  className="block h-full rounded-full bg-accent origin-left"
                  initial={{ scaleX: i < from ? 1 : 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.45 + Math.max(0, i - from) * 0.2, duration: 0.45, ease: 'easeOut' }}
                />
              )}
            </span>
          ))}
        </div>
      )}
      <Title
        text={
          !goal
            ? undefined
            : left > 0
            ? t(`${goal} uchun yana ${left} ta do‘st kerak`, `До ${goal} осталось друзей: ${left}`, `${left} more for ${goal}`)
            : t(`${goal} uchun yetarli!`, `Для ${goal} достаточно!`, `Enough for ${goal}!`)
        }
      >
        {t('Do‘stingiz qo‘shildi', 'Ваш друг присоединился', 'Your friend joined')}
      </Title>
    </>
  );
};

const TierScene: React.FC<{ tier: Exclude<Tier, 'free'>; perDay: number }> = ({ tier, perDay }) => {
  const { t } = useApp();
  const name = tier.toUpperCase();
  const colors: [string, string, string] = tier === 'ultra' ? ['#a5f3fc', '#818cf8', '#34d399'] : ['#fde68a', '#f59e0b', '#f97316'];
  return (
    <>
      <div className="relative h-[150px] flex items-center justify-center">
        <Light delay={0.55} colors={colors} />
        <div className="relative [perspective:800px]">
          {/* Comes from far away, turning, and stops face to face. */}
          <motion.div className={`cel-medal tier-${tier}`} initial={{ rotateY: -560, rotateX: 24, scale: 0.15, opacity: 0 }} animate={{ rotateY: 0, rotateX: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.5, ease: SOFT }}>
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} style={{ transform: `translateZ(${-14 + i * 1.6}px)` }} />
            ))}
            <TierIcon tier={tier} size={150} />
          </motion.div>
        </div>
      </div>
      <Title text={t(`AI murabbiyga endi kuniga ${perDay} ta xabar yozasiz. ${name} doim sizniki.`, `Теперь ${perDay} сообщений AI-коучу в день. ${name} ваш навсегда.`, `You now have ${perDay} AI coach messages a day. ${name} is yours for good.`)} delay={0.75}>
        {t(`${name} ochildi!`, `${name} открыт!`, `${name} unlocked!`)}
      </Title>
    </>
  );
};

export const Celebration: React.FC = () => {
  const { t, celebration, endCelebration, setCurrentScreen, setActiveThreadId } = useApp();
  const short = celebration?.kind === 'trust' || celebration?.kind === 'friend';
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!celebration) return;
    try {
      navigator.vibrate?.(celebration.kind === 'tier' ? [20, 60, 30] : 20);
    } catch {}
    button.current?.focus({ preventScroll: true });
    if (!short) return;
    const id = window.setTimeout(endCelebration, SHORT_MS);
    return () => window.clearTimeout(id);
  }, [celebration]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {celebration && (
          <motion.div
            key={JSON.stringify(celebration)}
            data-celebration={celebration.kind}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex justify-center overflow-hidden bg-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={short ? endCelebration : undefined}
          >
            <div className="w-full max-w-[480px] px-8 flex flex-col text-center">
              <div className="flex-1 flex flex-col justify-center">
                {celebration.kind === 'partner' && <PartnerScene id={celebration.id} name={celebration.name} />}
                {celebration.kind === 'trust' && <TrustScene from={celebration.from} to={celebration.to} />}
                {celebration.kind === 'friend' && <FriendScene {...celebration} />}
                {celebration.kind === 'tier' && <TierScene tier={celebration.tier} perDay={celebration.perDay} />}
              </div>
              <div className="pb-[max(28px,env(safe-area-inset-bottom))] min-h-[150px] flex flex-col justify-end gap-2.5">
                {!short && (
                  <motion.button
                    ref={button}
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8, duration: 0.3 }}
                    onClick={() => {
                      if (celebration.kind === 'partner') {
                        setActiveThreadId(celebration.id);
                        setCurrentScreen('chat');
                      }
                      endCelebration();
                    }}
                    className="w-full h-14 rounded-full gm-btn-primary text-[16px] focus:outline-none"
                  >
                    {celebration.kind === 'partner' ? t('Salom yozish', 'Написать привет', 'Say hello') : t('Ajoyib', 'Отлично', 'Great')}
                  </motion.button>
                )}
                {celebration.kind === 'partner' && (
                  <button type="button" onClick={endCelebration} className="w-full h-12 rounded-full text-[16px] font-bold text-muted">
                    {t('Keyinroq', 'Позже', 'Later')}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
