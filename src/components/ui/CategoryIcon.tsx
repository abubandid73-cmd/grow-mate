import React from 'react';
import { BookOpen, Briefcase, Dumbbell, GraduationCap, LucideIcon, Sprout, Tag } from 'lucide-react';

/** A direction's picture: a plain line icon on its own colour (the same family as the avatars). */
const LOOK: Record<string, { Icon: LucideIcon; color: string }> = {
  education: { Icon: GraduationCap, color: '#93c5fd' },
  reading: { Icon: BookOpen, color: '#fcd34d' },
  business: { Icon: Briefcase, color: '#c4b5fd' },
  sport: { Icon: Dumbbell, color: '#fdba74' },
  growth: { Icon: Sprout, color: '#86efac' },
};
const OWN = { Icon: Tag, color: '#f9a8d4' };

export const CategoryIcon: React.FC<{ id?: string; size?: number; className?: string }> = ({ id = '', size = 40, className = '' }) => {
  const { Icon, color } = LOOK[id] || OWN;
  return (
    <span
      aria-hidden
      className={`shrink-0 flex items-center justify-center text-[#10151c] ${className}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.32), background: color }}
    >
      <Icon size={Math.round(size * 0.54)} strokeWidth={2.1} />
    </span>
  );
};
