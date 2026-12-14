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
        <path d="M7.1 4h9.8a1 1 0 0 1 .8.4l3.5 4.7a1 1 0 0 1 0 1.2l-8.4 9.5a1 1 0 0 1-1.6 0L2.8 10.3a1 1 0 0 1 0-1.2l3.5-4.7a1 1 0 0 1 .8-.4Zm1.6 5.9 3.3 6.6 3.3-6.6H8.700Z" fillRule="evenodd" />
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
