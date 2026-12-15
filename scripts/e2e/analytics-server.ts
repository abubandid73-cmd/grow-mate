// The server's analytics against the local Firestore emulator (see README.md): events saved,
// numbers read back from real-looking data, the Telegram text, account deletion.
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/e2e/analytics-server.ts
import { initializeApp } from 'firebase-admin/app';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { cleanEvents, computeStats, deleteAnalytics, loadStatsInput, recordEvents, statsMessage } from '../../server/analytics';
import { usageDay } from '../../server/tiers';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('only against the emulator');
const db = getFirestore(initializeApp({ projectId: 'demo-analytics' }));
let failures = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`}`);
  if (!ok) failures++;
};
const now = Date.now();
const DAY = 86_400_000;
const today = usageDay(now);
const daysAgo = (n: number) => usageDay(now - n * DAY);

(async () => {
  for (const c of ['users', 'connection_requests', 'analytics_events', 'analytics_users']) await db.recursiveDelete(db.collection(c));

  // Aziz (10 days) and Bek (3 days) are partners and both checked in this week; Cho came today.
  // createdAt is a Timestamp as the app writes it, Cho's an old-style string.
  await db.doc('users/aziz').set({ name: 'Aziz', createdAt: Timestamp.fromMillis(now - 10 * DAY) });
  await db.doc('users/bek').set({ name: 'Bek', createdAt: Timestamp.fromMillis(now - 3 * DAY) });
  await db.doc('users/cho').set({ name: 'Cho', createdAt: new Date(now - 60_000).toISOString() });
  await db.doc('users/aziz/checkins/' + daysAgo(1)).set({ uid: 'aziz', date: daysAgo(1), proofType: 'photo', verifiedBy: 'bek', items: [] });
  await db.doc('users/aziz/checkins/' + daysAgo(2)).set({ uid: 'aziz', date: daysAgo(2), proofType: 'none', items: [] });
  await db.doc('users/bek/checkins/' + today).set({ uid: 'bek', date: today, proofType: 'audio', items: [] });
  await db.doc('users/aziz/devices/tok1').set({ token: 'tok1', updatedAt: new Date(now - 60_000).toISOString() });
  const iso = (ms: number) => new Date(ms).toISOString();
  await db.doc('connection_requests/req__aziz__bek').set({ fromUid: 'aziz', toUid: 'bek', status: 'accepted', createdAt: iso(now - 3 * DAY) });
  await db.doc('connection_requests/req__bek__cho').set({ fromUid: 'cho', toUid: 'bek', status: 'pending', createdAt: iso(now - 3_600_000) });

  // Cho's app sends what happened, one event with a title that must not be kept.
  const events = cleanEvents(
    [
      { name: 'app_open', at: iso(now - 50_000) },
      { name: 'request_sent', at: iso(now - 40_000), props: { source: 'person', title: 'IELTS 7.0' } },
      { name: 'not_an_event' },
    ],
    now
  );
  await recordEvents(db, 'cho', events, { v: '1.30', lang: 'uz', platform: 'android' }, now);
  await recordEvents(db, 'cho', cleanEvents([{ name: 'app_open', at: iso(now - 10_000) }], now), { v: 'evil<script>' }, now);
  const saved = await db.collection('analytics_events').where('uid', '==', 'cho').get();
  check('events are saved, unknown ones dropped', saved.docs.map((d) => d.get('name')).sort(), ['app_open', 'app_open', 'request_sent']);
  check('no title kept', saved.docs.some((d) => JSON.stringify(d.data()).includes('IELTS')), false);
  const cho = (await db.doc('analytics_users/cho').get()).data()!;
  check('the active day is kept once', cho.days, [today]);
  check('a bad version is not kept', cho.v, '1.30');

  const s = computeStats(await loadStatsInput(db, now));
  check('users', s.users.total, 3);
  check('active today (Bek checked in, Cho opened, Aziz phone)', s.active.today, 3);
  check('check-ins this week', [s.checkins.week, s.checkins.weekPeople], [3, 2]);
  check('with proof / verified', [s.checkins.withProof, s.checkins.verified], [{ n: 2, of: 3 }, { n: 1, of: 3 }]);
  check('pairs and live pairs', [s.partners.pairs, s.partners.livePairs, s.partners.pending], [1, 1, 1]);
  check('funnel', s.funnel, { signedUp: 3, looked: 3, partnered: 2, checkedIn: 2, habit: 0 });
  check('events this week', s.events, { app_open: 2, request_sent: 1 });
  const text = statsMessage(s);
  check('Telegram text fits', text.length < 4096, true);
  console.log('\n' + text.replace(/<\/?(b|pre)>/g, '') + '\n');

  await deleteAnalytics(db, 'cho');
  check('deleting the account removes its events', (await db.collection('analytics_events').where('uid', '==', 'cho').get()).size, 0);
  check('and its days', (await db.doc('analytics_users/cho').get()).exists, false);

  console.log(failures ? `\n${failures} failed` : '\nall passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
