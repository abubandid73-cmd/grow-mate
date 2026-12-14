import { accountKey, loadAccount, saveAccount } from './accountStorage';
import { callApi } from './firebase';

/** How many friends came with this account's invite. The server counts them (server/referrals.ts). */
export interface ReferralStatus {
  count: number;
  needed: number;
  pro: boolean;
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

export async function loadReferralStatus(): Promise<ReferralStatus> {
  const s = await callApi('/api/referral/status', {});
  return { count: Number(s?.count || 0), needed: Number(s?.needed || 3), pro: s?.pro === true };
}
