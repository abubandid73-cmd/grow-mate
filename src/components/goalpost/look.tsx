import React from 'react';
import { BookOpen, Briefcase, Code2, Dumbbell, GraduationCap, LucideIcon, Sprout, Target } from 'lucide-react';
import { GoalPost, Person, UserProfile } from '../../types';
import { goalCategories } from '../../services/initialData';
import { Avatar } from '../ui';

type Lang = 'uz' | 'ru' | 'en';

/** Each field has its own colour. White text on them, the same in the light and the dark theme. */
const LOOKS: Record<string, { icon: LucideIcon; bg: string }> = {
  ielts: { icon: GraduationCap, bg: 'linear-gradient(155deg, #3b6ef5 0%, #2149c4 48%, #142a7d 100%)' },
  education: { icon: GraduationCap, bg: 'linear-gradient(155deg, #3b6ef5 0%, #2149c4 48%, #142a7d 100%)' },
  coding: { icon: Code2, bg: 'linear-gradient(155deg, #0e8fa8 0%, #0b6480 48%, #093a55 100%)' },
  sport: { icon: Dumbbell, bg: 'linear-gradient(155deg, #e2532b 0%, #b8341b 48%, #701a12 100%)' },
  reading: { icon: BookOpen, bg: 'linear-gradient(155deg, #b8681a 0%, #8f4a10 48%, #55290a 100%)' },
  business: { icon: Briefcase, bg: 'linear-gradient(155deg, #b93a68 0%, #8c2450 48%, #551333 100%)' },
  growth: { icon: Sprout, bg: 'linear-gradient(155deg, #128a5e 0%, #0b6a48 48%, #07402d 100%)' },
};
const OTHER = { icon: Target, bg: LOOKS.growth.bg };

/** Programming sits under education, but looks like itself. */
export const postLook = (post: GoalPost) =>
  (post.categoryId === 'education' && LOOKS[post.subcategoryId || '']) || LOOKS[post.categoryId] || OTHER;

export function postTopic(post: GoalPost, lang: Lang): string {
  const category = goalCategories.find((c) => c.id === post.categoryId);
  const sub = category?.subcategories.find((s) => s.id === post.subcategoryId);
  return sub?.label[lang] || category?.label[lang] || post.categoryId;
}

export interface PostMember {
  id: string;
  name: string;
  avatar?: string;
  mine: boolean;
  owner: boolean;
}

/** Everyone in the group, the author first. */
export function postMembers(post: GoalPost, user: UserProfile, people: Person[]): PostMember[] {
  return Array.from(new Set([post.authorId, ...(post.memberIds || [])])).map((id) => {
    const mine = Boolean(id && (id === user.id || id === user.uid));
    const owner = id === post.authorId;
    const meta = post.members?.find((m) => m.id === id);
    const peer = people.find((p) => p.id === id);
    return {
      id,
      mine,
      owner,
      name: (mine ? user.name : meta?.name || (owner && post.authorName) || peer?.name) || 'Grow Mate User',
      avatar: mine ? user.avatar : meta?.avatar || (owner ? post.authorAvatar : undefined) || peer?.avatar,
    };
  });
}

/** The person's own photo, or their letter: the stock photo saved for people without one is skipped. */
export const Photo: React.FC<{ name: string; seed: string; src?: string; size: number; className?: string }> = ({
  name,
  seed,
  src,
  size,
  className = '',
}) =>
  src && !src.includes('unsplash') ? (
    <img src={src} alt="" className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }} />
  ) : (
    <Avatar name={name} seed={seed} size={size} className={className} />
  );
