import React from 'react';
import { Avatar } from '../ui';
import { Tier } from '../../types';

/** The crown (PRO) or gem (ULTRA), with a light that passes over it now and then. */
export const TierIcon: React.FC<{ tier: Exclude<Tier, 'free'>; size: number; className?: string }> = ({ tier, size, className = '' }) => (
  <span className={`tier-icon tier-${tier} ${className}`} style={{ width: size, height: size }} aria-hidden>
    <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="currentColor">
      {tier === 'pro' ? (
        <path d="M3.2 7.6a1 1 0 0 1 1.6-.9l3.5 2.6 2.8-4.8a1 1 0 0 1 1.8 0l2.8 4.8 3.5-2.6a1 1 0 0 1 1.6.9l-1.5 8.6a1 1 0 0 1-1 .8H5.7a1 1 0 0 1-1-.8L3.2 7.6ZM5.6 18.6h12.8a.9.9 0 0 1 0 1.8H5.6a.9.9 0 0 1 0-1.8Z" />
      ) : (
        <path d="M7 4h3.1L8 9H3.1L7 4Zm4.4 0h1.2l2.2 5H9.2l2.2-5Zm2.5 0H17l3.9 5H16l-2.1-5ZM3.3 10.3H8l2.9 8.7-7.6-8.7Zm5.9 0h5.6L12 19.4l-2.800-9.100Zm6.8 0h4.7L13.100 19 16 10.3Z" />
      )}
    </svg>
  </span>
);

/** A person's avatar; with PRO or ULTRA it has a turning ring and the icon at its corner. */
export const TierAvatar: React.FC<{ tier: Tier; name: string; seed: string; size: number }> = ({ tier, name, seed, size }) => {
  if (tier === 'free') return <Avatar name={name} seed={seed} size={size} />;
  return (
    <span
      role="img"
      aria-label={`${name}, ${tier.toUpperCase()}`}
      className={`tier-avatar tier-${tier}`}
      style={{ width: size + 8, height: size + 8 }}
    >
      <span className="tier-ring" />
      <span className="relative rounded-full ring-[3px] ring-[var(--surface)]">
        <Avatar name={name} seed={seed} size={size - 4} />
      </span>
      <TierIcon tier={tier} size={Math.max(20, Math.round(size * 0.4))} className="!absolute -right-1 -bottom-1 ring-[3px] ring-[var(--surface)]" />
    </span>
  );
};

/** "PRO" or "ULTRA" next to a name. */
export const TierLabel: React.FC<{ tier: Tier; className?: string }> = ({ tier, className = '' }) =>
  tier === 'free' ? null : <span className={`tier-label tier-${tier} ${className}`}>{tier.toUpperCase()}</span>;
