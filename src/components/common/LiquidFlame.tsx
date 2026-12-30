import React from 'react';

const FLAME = 'M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4';
/** Two periods of a 12-unit wave, so sliding by one period loops without a jump. */
const WAVE = 'M-12 0q3 -1.6 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0V26H-12Z';

/** The streak flame is a vessel: every day checked in this week pours in one seventh. */
export const LiquidFlame: React.FC<{ level: number; size?: number; label: string }> = ({ level, size = 72, label }) => {
  // From the bottom of the flame (22) to its tip (3); a little is always there, so it never looks broken.
  const y = 21 - Math.max(0.1, Math.min(1, level)) * 18.5;
  return (
    <svg width={size} height={size} viewBox="2 2 20 21" role="img" aria-label={label} className="shrink-0">
      <defs>
        <clipPath id="gm-flame">
          <path d={FLAME} />
        </clipPath>
      </defs>
      <path d={FLAME} fill="var(--surface-2)" />
      <g clipPath="url(#gm-flame)">
        <g className="gm-pour" style={{ transform: `translateY(${y}px)` }}>
          <path d={WAVE} className="gm-wave gm-wave-back" fill="var(--accent)" opacity="0.4" />
          <path d={WAVE} className="gm-wave" fill="var(--accent)" />
        </g>
      </g>
      <path d={FLAME} fill="none" stroke="var(--accent)" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M7.2 15.2q.3 2.6 2.4 3.8" fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
};
