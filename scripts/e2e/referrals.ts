// The server's counting of invited friends, against the local Firestore emulator (see README.md).
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/e2e/referrals.ts
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { claimReferral, referralStatus } from '../../server/referrals';
import { deleteUserData } from '../../server/account';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('only against the emulator');
const db = getFirestore(initializeApp({ projectId: 'demo-referrals' }));
let failures = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(got)}`}`);
  if (!ok) failures++;
};
const CODE = 'ABCDEFGH';
const now = Date.now();
const hourAgo = now - 3_600_000;

(async () => {
  for (const c of ['invites', 'users', 'referrals', 'referral_status']) await db.recursiveDelete(db.collection(c));
  await db.doc(`invites/${CODE}`).set({ uid: 'owner' });
  await db.doc('users/owner').set({ name: 'Aziz' });
  for (const f of ['f1', 'f2', 'f3', 'f4', 'old']) await db.doc(`users/${f}`).set({ name: f });
  const claim = (uid: string, code = CODE, created = hourAgo) => claimReferral(db, uid, code, created, now);

  check('unknown code', await claim('f1', 'ZZZZZZZZ'), { counted: false, reason: 'NOT_FOUND' });
  check('broken code', await claim('f1', '../users'), { counted: false, reason: 'NOT_FOUND' });
  check('own code', await claim('owner'), { counted: false, reason: 'OWN_CODE' });
  check('an old account does not count', await claim('old', CODE, now - 8 * 86_400_000), { counted: false, reason: 'NOT_NEW' });
  check('an account of unknown age does not count', await claim('old', CODE, NaN), { counted: false, reason: 'NOT_NEW' });
  check('nothing counted yet', await referralStatus(db, 'owner'), { count: 0, needed: 3, pro: false });
  check('first friend', await claim('f1'), { counted: true, ownerUid: 'owner', count: 1, justUnlocked: false });
  check('the same friend again', await claim('f1'), { counted: false, reason: 'ALREADY_COUNTED' });
  // Two friends at the same moment must not be lost or unlock PRO twice.
  const both = await Promise.all([claim('f2'), claim('f3')]);
  check('two at once: counted 2 and 3', both.map((r) => r.counted && r.count).sort(), [2, 3]);
  check('PRO unlocked exactly once', both.filter((r) => r.counted && r.justUnlocked).length, 1);
  check('PRO at three', await referralStatus(db, 'owner'), { count: 3, needed: 3, pro: true });
  check('a fourth changes nothing', await claim('f4'), { counted: true, ownerUid: 'owner', count: 4, justUnlocked: false });

  // deleteUserData ends by removing the sign-in account, which the emulator does not have.
  await deleteUserData(db, 'f1').catch((err) => console.log('      (auth step skipped:', String(err).slice(0, 60) + ')'));
  check('a deleted friend leaves no record', (await db.doc('referrals/f1').get()).exists, false);
  check('PRO stays', (await referralStatus(db, 'owner')).pro, true);
  await deleteUserData(db, 'owner').catch(() => {});
  check('a deleted inviter leaves none either', [(await db.doc('referral_status/owner').get()).exists, (await db.collection('referrals').get()).size], [false, 0]);
  console.log(failures ? `\n${failures} failed` : '\nall ok');
  process.exit(failures ? 1 : 0);
})();
