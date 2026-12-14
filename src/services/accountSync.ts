import { doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { TEST_USER, firebaseAuth, firestoreDb } from './firebase';
import { fetchUserProfile } from './firestoreSync';
import { AccountData, mergeAccount, same } from './accountMerge';

/**
 * The account's own data (tasks, goals, XP, plan, settings) in `users/{uid}/private/state`, which
 * only its owner can read. Each section is JSON text: Firestore has no nested lists.
 */
const stateDoc = (uid: string) => doc(firestoreDb, 'users', uid, 'private', 'state');
/** A Firestore document holds 1 MiB. */
const MAX_CHARS = 900_000;

function parseSections(data: Record<string, any> | undefined): AccountData | null {
  if (!data?.sections) return null;
  const out: AccountData = {};
  for (const [name, text] of Object.entries(data.sections)) out[name] = JSON.parse(String(text));
  return out;
}

/** An account that has never saved here (reinstalled before 1.24) gets back what its public profile holds. */
async function fromPublicProfile(uid: string, local: AccountData): Promise<AccountData> {
  const mine = local.profile as Record<string, unknown>;
  if (mine?.growth) return local;
  const p = await fetchUserProfile(uid);
  if (!p?.growth) return local;
  return {
    ...local,
    profile: {
      ...mine, growth: p.growth, xp: p.xp, level: p.level, nextLevelXp: p.level * 100, bio: p.bio, location: p.location,
      availability: p.availability, isPro: Boolean(p.isPro), tier: p.tier, ...(p.age ? { age: p.age } : {}),
    },
  };
}

/** Merges this phone's copy with the server's, saves the result there and returns it. */
export async function syncAccount(uid: string, base: AccountData | null, local: AccountData): Promise<AccountData> {
  if (!TEST_USER) {
    await firebaseAuth.authStateReady();
    if (firebaseAuth.currentUser?.uid !== uid) throw new Error('not signed in as this account');
  }
  let seeded: AccountData | null = null;
  return runTransaction(firestoreDb, async (tx) => {
    const snap = await tx.get(stateDoc(uid));
    const remote = parseSections(snap.data());
    if (!remote && !base) seeded = seeded || (await fromPublicProfile(uid, local));
    const merged = mergeAccount(base, seeded || local, remote);
    if (!remote || !same(merged, remote)) {
      const sections = Object.fromEntries(Object.entries(merged).map(([k, v]) => [k, JSON.stringify(v)]));
      const size = Object.values(sections).reduce((n, s) => n + s.length, 0);
      if (size > MAX_CHARS) throw new Error(`account data is too large: ${size}`);
      tx.set(stateDoc(uid), { sections, updatedAt: new Date().toISOString() });
    }
    // As the server holds it: without `undefined` fields.
    return JSON.parse(JSON.stringify(merged));
  });
}

/** Calls back when the server copy changes, for example from another phone. */
export function watchAccount(uid: string, onChange: (remote: AccountData) => void): () => void {
  return onSnapshot(
    stateDoc(uid),
    (snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const remote = parseSections(snap.data());
      if (remote) onChange(remote);
    },
    (err) => console.warn('[account] watch failed', err)
  );
}
