import { Express, Response } from 'express';
import { getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
import { AuthedRequest, getAdminApp, requireAuth } from './firebaseAdmin';
import { EventContent, pushToUser } from './push';
import { rateLimit } from './rateLimit';
import { AI_PER_DAY, FRIENDS_FOR_PRO, FRIENDS_FOR_ULTRA, Tier, tierForFriends, tierOf } from './tiers';

/**
 * PRO and ULTRA are not sold: they are given for good to whoever brings enough new people
 * (server/tiers.ts). A friend counts once, when their account is new and they used the invite code (src/services/referral.ts).
 * Only the server writes here; the rules give apps no access to these collections:
 *   referrals/{friendUid}        who invited this person
 *   referral_status/{ownerUid}   how many came, and what that opened
 */
/** Someone who has used the app for longer is not brought by the invite. */
const NEW_ACCOUNT_DAYS = 7;

const claimLimiter = rateLimit({ name: 'referral_claim', windowMs: 60 * 60 * 1000, max: 20 });
const statusLimiter = rateLimit({ name: 'referral_status', windowMs: 10 * 60 * 1000, max: 120 });

export type ClaimResult =
  | { counted: true; ownerUid: string; count: number; unlocked?: Exclude<Tier, 'free'> }
  | { counted: false; reason: 'NOT_FOUND' | 'OWN_CODE' | 'NOT_NEW' | 'ALREADY_COUNTED' };

export async function claimReferral(
  db: Firestore,
  friendUid: string,
  code: string,
  accountCreatedAt: number,
  now = Date.now()
): Promise<ClaimResult> {
  if (!/^[A-HJKMNP-Z2-9]{8}$/.test(code)) return { counted: false, reason: 'NOT_FOUND' };
  const ownerUid = String((await db.doc(`invites/${code}`).get()).get('uid') || '');
  if (!ownerUid || !(await db.doc(`users/${ownerUid}`).get()).exists) return { counted: false, reason: 'NOT_FOUND' };
  if (ownerUid === friendUid) return { counted: false, reason: 'OWN_CODE' };
  if (!(now - accountCreatedAt < NEW_ACCOUNT_DAYS * 86_400_000)) return { counted: false, reason: 'NOT_NEW' };

  const mine = db.doc(`referrals/${friendUid}`);
  const status = db.doc(`referral_status/${ownerUid}`);
  return db.runTransaction(async (tx): Promise<ClaimResult> => {
    const [seen, before] = await Promise.all([tx.get(mine), tx.get(status)]);
    if (seen.exists) return { counted: false, reason: 'ALREADY_COUNTED' };
    const at = new Date(now).toISOString();
    const count = Number(before.get('count') || 0) + 1;
    const tier = tierForFriends(count);
    const unlocked = tier !== 'free' && before.get(tier) !== true ? tier : undefined;
    tx.create(mine, { inviterUid: ownerUid, createdAt: at });
    tx.set(status, { count, updatedAt: at, ...(unlocked ? { [unlocked]: true, [`${unlocked}Since`]: at } : {}) }, { merge: true });
    return { counted: true, ownerUid, count, ...(unlocked ? { unlocked } : {}) };
  });
}

export interface ReferralStatus {
  count: number;
  /** Friends for PRO, and whether it is open: the two fields app 1.26 knows. */
  needed: number;
  pro: boolean;
  tier: Tier;
  ultraNeeded: number;
  aiPerDay: Record<Tier, number>;
}

export async function referralStatus(db: Firestore, uid: string): Promise<ReferralStatus> {
  const [snap, tier] = await Promise.all([db.doc(`referral_status/${uid}`).get(), tierOf(db, uid)]);
  return {
    count: Number(snap.get('count') || 0),
    needed: FRIENDS_FOR_PRO,
    pro: tier !== 'free',
    tier,
    ultraNeeded: FRIENDS_FOR_ULTRA,
    aiPerDay: AI_PER_DAY,
  };
}

export function referralText(friend: string, count: number, unlocked?: 'pro' | 'ultra'): EventContent['text'] {
  if (unlocked) {
    const [icon, name, friends] = unlocked === 'ultra' ? ['💎', 'ULTRA', FRIENDS_FOR_ULTRA] : ['👑', 'PRO', FRIENDS_FOR_PRO];
    return {
      uz: { title: `${icon} ${name} ochildi!`, body: `${friend} ham qo‘shildi. ${friends} ta do‘st taklif qildingiz, ${name} endi sizniki.` },
      ru: { title: `${icon} ${name} открыт!`, body: `${friend} теперь в Grow Mate. Приглашено друзей: ${friends}, ${name} теперь ваш.` },
      en: { title: `${icon} ${name} unlocked!`, body: `${friend} joined too. You invited ${friends} friends, so ${name} is yours.` },
    };
  }
  const next = count < FRIENDS_FOR_PRO ? ['PRO', FRIENDS_FOR_PRO] : count < FRIENDS_FOR_ULTRA ? ['ULTRA', FRIENDS_FOR_ULTRA] : null;
  const left = (words: string) => (next ? ` ${words.replace('%', String(next[0]))} ${count}/${next[1]}` : '');
  return {
    uz: { title: '🎉 Do‘stingiz qo‘shildi', body: `${friend} taklifingiz bilan Grow Mate’ga kirdi.${left('% uchun:')}` },
    ru: { title: '🎉 Ваш друг в Grow Mate', body: `Новый участник по вашему приглашению: ${friend}.${left('До %:')}` },
    en: { title: '🎉 Your friend joined', body: `${friend} came to Grow Mate with your invite.${left('Towards %:')}` },
  };
}

export function registerReferralRoutes(app: Express) {
  app.post('/api/referral/claim', claimLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    const me = req.firebaseUser!.uid;
    const db = getFirestore(getAdminApp()!);
    try {
      // The account's age comes from Firebase Auth: the app cannot change it.
      const account = await getAuth(getAdminApp()!).getUser(me);
      const result = await claimReferral(db, me, String(req.body?.code || ''), Date.parse(account.metadata.creationTime));
      if (!result.counted) return res.json(result);
      const name = String((await db.doc(`users/${me}`).get()).get('name') || 'Grow Mate').split(' ')[0];
      pushToUser(db, result.ownerUid, { text: referralText(name, result.count, result.unlocked), screen: 'home' }).catch((err) =>
        console.warn('[referral] push failed:', err)
      );
      return res.json({ counted: true });
    } catch (err) {
      console.error('[referral] claim failed:', err);
      return res.status(500).json({ error: 'REFERRAL_FAILED' });
    }
  });

  app.post('/api/referral/status', statusLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      return res.json(await referralStatus(getFirestore(getAdminApp()!), req.firebaseUser!.uid));
    } catch (err) {
      console.error('[referral] status failed:', err);
      return res.status(500).json({ error: 'REFERRAL_FAILED' });
    }
  });
}
