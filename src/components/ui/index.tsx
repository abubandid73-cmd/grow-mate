import { say } from '../../services/lang';
import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, Loader2 } from 'lucide-react';

export type GlowTone = 'green' | 'blue' | 'amber' | 'wine';

const GLOW_A: Record<GlowTone, string> = {
  green: 'var(--glow-green)',
  blue: 'var(--glow-blue)',
  amber: 'var(--glow-amber)',
  wine: 'var(--glow-wine)',
};

/** Soft colored light at the top of a screen, as in the reference design. */
export const Glow: React.FC<{ tone?: GlowTone }> = ({ tone = 'green' }) => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-x-0 top-0 h-[420px] -z-0"
    style={{
      background: `radial-gradient(70% 60% at 12% 0%, ${GLOW_A[tone]} 0%, transparent 70%), radial-gradient(45% 45% at 100% 22%, var(--glow-blue) 0%, transparent 72%)`,
    }}
  />
);

export const Screen: React.FC<{
  children: React.ReactNode;
  tone?: GlowTone;
  withNav?: boolean;
  className?: string;
}> = ({ children, tone = 'green', withNav = true, className = '' }) => (
  <div className={`relative min-h-full ${withNav ? 'pb-32' : 'pb-8'}`}>
    <Glow tone={tone} />
    <div
      className={`relative px-5 pt-[max(16px,env(safe-area-inset-top))] ${className}`}
    >
      {children}
    </div>
  </div>
);

export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
> = ({ label, children, className = '', ...rest }) => (
  <button
    type="button"
    aria-label={label}
    className={`w-14 h-14 shrink-0 rounded-full bg-surface-2 border border-line text-ink flex items-center justify-center backdrop-blur-xl active:scale-95 transition-transform ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const BackButton: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label }) => (
  <IconButton label={label || say('Orqaga', 'Назад', 'Back')} onClick={onClick}>
    <ChevronLeft size={24} strokeWidth={2.2} />
  </IconButton>
);

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }
> = ({ children, className = '', loading, disabled, ...rest }) => (
  <motion.button
    whileTap={{ scale: 0.98 }}
    type="button"
    disabled={disabled || loading}
    className={`w-full h-16 rounded-full gm-pill-accent text-[18px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none ${className}`}
    {...(rest as any)}
  >
    {loading ? <Loader2 size={20} className="animate-spin" /> : children}
  </motion.button>
);

/** High-contrast pill: white in dark mode, near-black in light mode. */
export const InvertButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <button
    type="button"
    className={`h-14 px-6 rounded-full bg-invert text-invert-ink text-[16px] font-bold active:scale-[0.98] transition-transform disabled:opacity-50 ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const Chip: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span
    className={`inline-flex items-center h-10 px-4 rounded-full bg-surface-2 text-ink text-[14px] font-semibold ${className}`}
  >
    {children}
  </span>
);

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={`flex p-1.5 rounded-full bg-surface border border-line backdrop-blur-xl ${className}`}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`flex-1 h-12 px-4 rounded-full text-[16px] font-bold transition-colors ${
              active ? 'bg-surface-3 text-ink' : 'text-muted'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export const AVATAR_COLORS = ['#34d399', '#93c5fd', '#fcd34d', '#f9a8d4', '#c4b5fd', '#fdba74'];

export function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export const Avatar: React.FC<{
  name: string;
  seed?: string;
  size?: number;
  className?: string;
  color?: string;
}> = ({ name, seed, size = 56, className = '', color }) => (
  <div
    className={`shrink-0 rounded-full flex items-center justify-center font-extrabold text-[#06140e] ${className}`}
    style={{
      width: size,
      height: size,
      fontSize: Math.round(size * 0.38),
      background: color || avatarColor(seed || name),
    }}
  >
    {(name.trim()[0] || '?').toUpperCase()}
  </div>
);

export const StatTile: React.FC<{
  value: React.ReactNode;
  label: string;
  tone?: 'default' | 'accent' | 'amber';
  className?: string;
}> = ({ value, label, tone = 'default', className = '' }) => (
  <div
    className={`flex-1 min-w-0 py-4 px-2 flex flex-col items-center justify-center text-center ${
      tone === 'accent' ? 'gm-pill-accent rounded-[18px] !shadow-none' : 'gm-hero-tile'
    } ${className}`}
  >
    <span
      className={`text-[30px] leading-none font-extrabold tabular ${
        tone === 'amber' ? 'text-amber' : tone === 'accent' ? 'text-accent-ink' : 'text-hero-ink'
      }`}
    >
      {value}
    </span>
    <span
      className={`mt-2 text-[13px] font-medium truncate max-w-full ${
        tone === 'accent' ? 'text-accent-ink opacity-75' : 'text-hero-muted'
      }`}
    >
      {label}
    </span>
  </div>
);

export const StepDots: React.FC<{ total: number; current: number }> = ({ total, current }) => (
  <div className="flex items-center gap-2" aria-label={`${current}/${total}`}>
    {Array.from({ length: total }, (_, i) => (
      <span
        key={i}
        className={`h-2 rounded-full transition-all ${
          i < current ? 'w-10 bg-accent' : 'w-10 bg-surface-3'
        }`}
      />
    ))}
  </div>
);

export const SectionTitle: React.FC<{ children: React.ReactNode; action?: React.ReactNode }> = ({
  children,
  action,
}) => (
  <div className="flex items-center justify-between mb-4">
    <h2 className="text-[24px] font-extrabold tracking-tight text-ink">{children}</h2>
    {action}
  </div>
);
