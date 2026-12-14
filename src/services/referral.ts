import { accountKey, loadAccount, saveAccount } from './accountStorage';
import { callApi } from './firebase';
import { Tier } from '../types';

/** How many friends came with this account's invite. The server counts them (server/referrals.ts). */
export interface ReferralStatus {
  count: number;
  needed: number;
  ultraNeeded: number;
  tier: Tier;
  /** Messages a day to the AI coach. */
  aiPerDay: Record<Tier, number>;
}

const PENDING = 'referralCode';

/** The code this person came with; kept until the server has seen it. */
export function rememberReferral(uid: string, code: string): void {
  saveAccount(uid, PENDING, code);
}

/** Tells the server who invited this person. Without internet it stays for the next start. */
export async function sendReferral(uid: string): Promise<void> {
  const code = loadAccount<string>(uid, PENDING, '');
  if (!code) return;
  await callApi('/api/referral/claim', { code });
  localStorage.removeItem(accountKey(uid, PENDING));
}

const RANK: Record<Tier, number> = { free: 0, pro: 1, ultra: 2 };
export const isHigher = (a: Tier, b: Tier): boolean => RANK[a] > RANK[b];
/** Someone's tier from what their profile says; profiles from before 1.27 only know PRO. */
export const tierFrom = (p?: { tier?: Tier; isPro?: boolean } | null): Tier =>
  p?.tier === 'ultra' || p?.tier === 'pro' ? p.tier : p?.isPro ? 'pro' : 'free';

export async function loadReferralStatus(): Promise<ReferralStatus> {
  const s = await callApi('/api/referral/status', {});
  return {
    count: Number(s?.count || 0),
    needed: Number(s?.needed || 3),
    ultraNeeded: Number(s?.ultraNeeded || 10),
    tier: s?.tier === 'ultra' || s?.tier === 'pro' ? s.tier : s?.pro === true ? 'pro' : 'free',
    aiPerDay: { free: 10, pro: 50, ultra: 150, ...s?.aiPerDay },
  };
}
