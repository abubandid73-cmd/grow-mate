// Nightly Firestore backup: every collection and subcollection, written as one gzipped JSON file.
// Runs on the server from a systemd timer (see scripts/README-server.md); keeps the newest KEEP_DAYS files.
//
//   node scripts/backup-firestore.mjs [outDir]
//
// Credentials come from GOOGLE_APPLICATION_CREDENTIALS (a path) or FIREBASE_SERVICE_ACCOUNT (the JSON).
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp, DocumentReference, GeoPoint } from 'firebase-admin/firestore';

const OUT_DIR = process.argv[2] || '/var/backups/growmate';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 14);

const inline = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
const file = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
const json = inline || (file ? fs.readFileSync(file, 'utf8') : '');
if (!json) {
  console.error('No Firebase credentials: set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT');
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(json)) });
const db = getFirestore();

// Firestore types become plain, restorable JSON markers.
function encode(value) {
  if (value instanceof Timestamp) return { __timestamp: value.toDate().toISOString() };
  if (value instanceof DocumentReference) return { __ref: value.path };
  if (value instanceof GeoPoint) return { __geo: [value.latitude, value.longitude] };
  if (Buffer.isBuffer(value)) return { __bytes: value.toString('base64') };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]));
  }
  return value;
}

let docCount = 0;
async function dumpCollection(col) {
  const out = {};
  const snap = await col.get();
  for (const doc of snap.docs) {
    docCount++;
    const entry = { data: encode(doc.data()) };
    const subs = await doc.ref.listCollections();
    if (subs.length) {
      entry.collections = {};
      for (const sub of subs) entry.collections[sub.id] = await dumpCollection(sub);
    }
    out[doc.id] = entry;
  }
  // Documents that only hold subcollections have no data of their own and are missed by get().
  for (const ref of await col.listDocuments()) {
    if (out[ref.id]) continue;
    const subs = await ref.listCollections();
    if (!subs.length) continue;
    const entry = { data: null, collections: {} };
    for (const sub of subs) entry.collections[sub.id] = await dumpCollection(sub);
    out[ref.id] = entry;
  }
  return out;
}

const backup = { createdAt: new Date().toISOString(), collections: {} };
for (const col of await db.listCollections()) backup.collections[col.id] = await dumpCollection(col);

fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
const stamp = backup.createdAt.slice(0, 19).replace(/[:T]/g, '-');
const target = path.join(OUT_DIR, `firestore-${stamp}.json.gz`);
fs.writeFileSync(target + '.part', zlib.gzipSync(JSON.stringify(backup)), { mode: 0o600 });
fs.renameSync(target + '.part', target);

// Keep the newest KEEP_DAYS backups.
const old = fs
  .readdirSync(OUT_DIR)
  .filter((f) => /^firestore-.*\.json\.gz$/.test(f))
  .sort()
  .reverse()
  .slice(KEEP_DAYS);
for (const f of old) fs.unlinkSync(path.join(OUT_DIR, f));

console.log(`Backed up ${docCount} documents to ${target} (${fs.statSync(target).size} bytes); removed ${old.length} old file(s).`);
