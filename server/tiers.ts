import { Firestore } from 'firebase-admin/firestore';

/**
 * Free, PRO and ULTRA. Neither is sold: they open for good when enough invited friends have come
 * (server/referrals.ts). What they change on the server is how much a person may ask the AI coach.
 */
export type Tier = 'free' | 'pro' | 'ultra';

export const FRIENDS_FOR_PRO = 3;
export const FRIENDS_FOR_ULTRA = 10;

/** Messages to the AI coach a day. */
export const AI_PER_DAY: Record<Tier, number> = { free: 10, pro: 50, ultra: 150 };

export const tierForFriends = (count: number): Tier =>
  count >= FRIENDS_FOR_ULTRA ? 'ultra' : count >= FRIENDS_FOR_PRO ? 'pro' : 'free';

export async function tierOf(db: Firestore, uid: string): Promise<Tier> {
  const status = await db.doc(`referral_status/${uid}`).get();
  const byFriends = tierForFriends(Number(status.get('count') || 0));
  if (byFriends !== 'free') return byFriends;
  // PRO from before it was tied to invites stays PRO.
  return status.get('pro') === true || (await db.doc(`users/${uid}`).get()).get('isPro') === true ? 'pro' : 'free';
}

/** The day in Tashkent: limits start over at local midnight. */
export const usageDay = (now = Date.now()): string => new Date(now + 5 * 3_600_000).toISOString().slice(0, 10);

export interface AiUsage {
  tier: Tier;
  limit: number;
  left: number;
}

const usageRef = (db: Firestore, uid: string) => db.doc(`ai_usage/${uid}`);
const usedToday = (snap: FirebaseFirestore.DocumentSnapshot, day: string) =>
  snap.get('day') === day ? Math.max(0, Number(snap.get('count') || 0)) : 0;

export async function aiUsage(db: Firestore, uid: string, now = Date.now()): Promise<AiUsage> {
  const [tier, snap] = await Promise.all([tierOf(db, uid), usageRef(db, uid).get()]);
  const limit = AI_PER_DAY[tier];
  return { tier, limit, left: Math.max(0, limit - usedToday(snap, usageDay(now))) };
}

/** Takes one message from today's share before the AI is asked; `ok` is false when none is left. */
export async function takeAiMessage(db: Firestore, uid: string, now = Date.now()): Promise<AiUsage & { ok: boolean }> {
  const tier = await tierOf(db, uid);
  const limit = AI_PER_DAY[tier];
  const day = usageDay(now);
  return db.runTransaction(async (tx) => {
    const used = usedToday(await tx.get(usageRef(db, uid)), day);
    if (used >= limit) return { ok: false, tier, limit, left: 0 };
    tx.set(usageRef(db, uid), { day, count: used + 1 });
    return { ok: true, tier, limit, left: limit - used - 1 };
  });
}

/** Gives the message back when the AI did not answer. */
export async function returnAiMessage(db: Firestore, uid: string, now = Date.now()): Promise<void> {
  const day = usageDay(now);
  await db.runTransaction(async (tx) => {
    const used = usedToday(await tx.get(usageRef(db, uid)), day);
    if (used > 0) tx.set(usageRef(db, uid), { day, count: used - 1 });
  });
}
