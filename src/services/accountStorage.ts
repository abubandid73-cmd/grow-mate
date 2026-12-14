import { Task } from '../types';
import { TaskStore, openTaskStore } from './tasks';

/**
 * What the app keeps on the phone. Settings of the phone itself (language, theme) are shared;
 * everything else belongs to one account and has its uid in the key.
 */
export const STORAGE_KEY = 'growmate_clean_zero_v2';

export const accountKey = (uid: string, name: string): string => `${STORAGE_KEY}@${uid || 'guest'}_${name}`;

function read(key: string): any {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function loadPhone<T>(name: string, fallback: T): T {
  return read(`${STORAGE_KEY}_${name}`) ?? fallback;
}

export function loadAccount<T>(uid: string, name: string, fallback: T): T {
  return read(accountKey(uid, name)) ?? fallback;
}

export function saveAccount(uid: string, name: string, value: unknown): void {
  try {
    localStorage.setItem(accountKey(uid, name), JSON.stringify(value));
  } catch {
    // Storage is full: the copy in memory and on the server still hold it.
  }
}

/** Removes one account from this phone; other accounts and the phone's settings stay. */
export function forgetAccount(uid: string): void {
  if (!uid) return;
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(`${STORAGE_KEY}@${uid}_`)) localStorage.removeItem(key);
  }
  for (const name of [`growth_setup_${uid}`, `lastRead_${uid}`, `seenRequestEvents_${uid}`]) localStorage.removeItem(`${STORAGE_KEY}_${name}`);
}

const OLD_KEYS = [
  'people', 'activePartnerId', 'connectionStates', 'incomingRequests', 'blockedUserIds', 'matchPreferences',
  'sharingPermissions', 'notificationSettings', 'subscription', 'goalPosts', 'savedPosts', 'teams', 'joinedTeams', 'threads',
  'mutedThreads', 'interests', 'activeAIPlan', 'projects', 'goals', 'events', 'communities', 'badges', 'weeklyAnalytics', 'chat',
  'notifications', 'customCategories', 'customSubcategories', 'customLocations', 'streakFreezes', 'aiBonusCredits',
];

/**
 * Up to 1.23 all accounts on a phone shared one set of keys (only tasks were apart). They go to
 * the account that used the app last. Safe to stop halfway: `user` names the owner and goes last.
 */
export function moveOldData(): void {
  const old = (name: string) => `${STORAGE_KEY}_${name}`;
  try {
    const user = read(old('user'));
    if (!user) return;
    const owner: string = user.uid || '';
    const move = (from: string, name: string) => {
      const raw = localStorage.getItem(from);
      if (raw === null) return;
      // Removed first: a full phone has no room for two copies.
      localStorage.removeItem(from);
      const to = accountKey(owner, name);
      if (owner && localStorage.getItem(to) === null) localStorage.setItem(to, raw);
    };
    const tasks = openTaskStore(read(old('tasksByUser')) as TaskStore | null ?? null, (read(old('tasks')) || []) as Task[], owner);
    for (const [uid, list] of Object.entries(tasks)) {
      if (localStorage.getItem(accountKey(uid, 'tasks')) === null) saveAccount(uid, 'tasks', list);
    }
    localStorage.removeItem(old('tasksByUser'));
    localStorage.removeItem(old('tasks'));
    for (const name of OLD_KEYS) move(old(name), name);
    move('aiCoachChat', 'aiCoachChat');
    move(old('user'), 'user');
  } catch (err) {
    console.warn('[storage] could not move old data', err);
  }
}
