// One-time move from Firebase to our own database (server/store.ts): every Firestore document as it is,
// and how each person signs in (Firebase Auth → _identities), so everyone keeps their account and data.
//
// On the server, with the Firebase service account (the last thing it is used for):
//   GOOGLE_APPLICATION_CREDENTIALS=firebase-service-account.json STORE_FILE=/srv/growmate-data/growmate.db \
//     npx tsx scripts/migrate-from-firebase.ts
// From a nightly backup instead (no sign-ins; for trying it out):
//   STORE_FILE=/tmp/try.db npx tsx scripts/migrate-from-firebase.ts --from-backup firestore-….json.gz
//
// Refuses to write into a database that already has documents, unless --force.
import fs from 'fs';
import zlib from 'zlib';
import { Store, Timestamp } from '../server/store';
import type { Data, Write } from '../src/shared/docstore';

const args = process.argv.slice(2);
const force = args.includes('--force');
const backupFile = args.includes('--from-backup') ? args[args.indexOf('--from-backup') + 1] : '';
const target = process.env.STORE_FILE?.trim();
if (!target) throw new Error('Set STORE_FILE to the new database file');

const store = new Store(target);
const existing = store.query({ collection: 'users', where: [], orderBy: [] }).length;
if (existing && !force) throw new Error(`${target} already has ${existing} users; pass --force to write anyway`);

/** A flat list of documents: path and data, with Firestore types turned into ours. */
const docs: { path: string; data: Data }[] = [];
const counts = new Map<string, number>();
const count = (path: string) => {
  const parts = path.split('/');
  const coll = parts.filter((_, i) => i % 2 === 0).join('/*/');
  counts.set(coll, (counts.get(coll) || 0) + 1);
};

async function fromFirestore() {
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, Timestamp: FsTimestamp, DocumentReference, GeoPoint } = await import('firebase-admin/firestore');
  const { getAuth } = await import('firebase-admin/auth');
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!file) throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to the Firebase service account file');
  const app = initializeApp({ credential: cert(JSON.parse(fs.readFileSync(file, 'utf8'))) });
  const fsdb = getFirestore(app);

  const convert = (v: unknown): unknown => {
    if (v instanceof FsTimestamp) return Timestamp.fromMillis(v.toMillis());
    if (v instanceof DocumentReference) return v.path;
    if (v instanceof GeoPoint) return { latitude: v.latitude, longitude: v.longitude };
    if (Buffer.isBuffer(v)) return v.toString('base64');
    if (Array.isArray(v)) return v.map(convert);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, convert(x)]));
    return v;
  };

  async function walk(col: FirebaseFirestore.CollectionReference) {
    const snap = await col.get();
    const seen = new Set<string>();
    for (const d of snap.docs) {
      seen.add(d.id);
      docs.push({ path: d.ref.path, data: convert(d.data()) as Data });
      count(d.ref.path);
      for (const sub of await d.ref.listCollections()) await walk(sub);
    }
    // Documents that only hold subcollections.
    for (const ref of await col.listDocuments()) {
      if (seen.has(ref.id)) continue;
      for (const sub of await ref.listCollections()) await walk(sub);
    }
  }
  for (const col of await fsdb.listCollections()) await walk(col);

  // Sign-ins: Google accounts by their Google id, Telegram accounts by their Telegram id (uid tg_<id>).
  let pageToken: string | undefined;
  let google = 0;
  let telegram = 0;
  let other = 0;
  do {
    const page = await getAuth(app).listUsers(1000, pageToken);
    for (const u of page.users) {
      const createdAt = new Date(u.metadata.creationTime).toISOString();
      const g = u.providerData.find((p) => p.providerId === 'google.com');
      if (g) {
        docs.push({ path: `_identities/google:${g.uid}`, data: { uid: u.uid, ...(g.email || u.email ? { email: g.email || u.email } : {}), createdAt } });
        google++;
      } else if (u.uid.startsWith('tg_')) {
        docs.push({ path: `_identities/telegram:${u.uid.slice(3)}`, data: { uid: u.uid, createdAt } });
        telegram++;
      } else {
        other++;
        console.warn(`  ! ${u.uid}: no Google or Telegram sign-in (${u.providerData.map((p) => p.providerId).join(',') || 'none'}); not moved`);
      }
    }
    pageToken = page.pageToken;
  } while (pageToken);
  console.log(`Sign-ins: ${google} Google, ${telegram} Telegram, ${other} other (skipped)`);
}

function fromBackup(file: string) {
  const backup = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
  const convert = (v: any): unknown => {
    if (Array.isArray(v)) return v.map(convert);
    if (v && typeof v === 'object') {
      if (typeof v.__timestamp === 'string' && Object.keys(v).length === 1) return Timestamp.fromMillis(Date.parse(v.__timestamp));
      if (typeof v.__ref === 'string' && Object.keys(v).length === 1) return v.__ref;
      if (Array.isArray(v.__geo)) return { latitude: v.__geo[0], longitude: v.__geo[1] };
      if (typeof v.__bytes === 'string') return v.__bytes;
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, convert(x)]));
    }
    return v;
  };
  const walk = (prefix: string, collections: Record<string, Record<string, { data: any; collections?: any }>>) => {
    for (const [colId, entries] of Object.entries(collections)) {
      for (const [docId, entry] of Object.entries(entries)) {
        const path = `${prefix}${colId}/${docId}`;
        if (entry.data) {
          docs.push({ path, data: convert(entry.data) as Data });
          count(path);
        }
        if (entry.collections) walk(`${path}/`, entry.collections);
      }
    }
  };
  walk('', backup.collections);
  console.log(`Backup from ${backup.createdAt}; no sign-ins in a backup.`);
}

(async () => {
  if (backupFile) fromBackup(backupFile);
  else await fromFirestore();

  for (let i = 0; i < docs.length; i += 200) {
    const writes: Write[] = docs.slice(i, i + 200).map((d) => ({ kind: 'set', path: d.path, data: d.data }));
    store.commit(writes);
  }

  // Read everything back and compare.
  let mismatches = 0;
  for (const d of docs) {
    const got = store.read(d.path);
    if (!got || JSON.stringify(got.data) !== JSON.stringify(d.data)) {
      mismatches++;
      if (mismatches < 10) console.error(`  ! ${d.path} did not come back the same`);
    }
  }
  console.log('Documents by collection:');
  for (const [c, n] of [...counts].sort()) console.log(`  ${c}: ${n}`);
  console.log(`${docs.length} documents written to ${target}; ${mismatches} differ when read back.`);
  store.close();
  process.exit(mismatches ? 1 : 0);
})();
