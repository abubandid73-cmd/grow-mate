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

// --- A copy off the server ---
// With BACKUP_PASSWORD and TELEGRAM_BOT_TOKEN set, the file is encrypted with openssl and the Telegram bot sends it to
// every admin chat (admin/telegram chatIds, muted ones included: a report mute is not a backup mute).
// Restore on any computer:
//   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in firestore-….json.gz.enc -out firestore-….json.gz
const password = process.env.BACKUP_PASSWORD?.trim();
const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!password || !botToken) {
  console.log('Off-server copy skipped: BACKUP_PASSWORD or TELEGRAM_BOT_TOKEN not set.');
} else {
  const { execFileSync } = await import('child_process');
  const api = (method) => `https://api.telegram.org/bot${botToken}/${method}`;
  const admins = ((await db.doc('admin/telegram').get()).get('chatIds') || []).map(Number).filter(Boolean);
  let sent = 0;
  try {
    if (!admins.length) throw new Error('no admin chats in admin/telegram');
    const encrypted = execFileSync(
      'openssl',
      ['enc', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-salt', '-pass', 'env:BACKUP_PASSWORD', '-in', target],
      { env: { ...process.env, BACKUP_PASSWORD: password }, maxBuffer: 1 << 30 },
    );
    const name = path.basename(target) + '.enc';
    const caption =
      `🗄 Zaxira nusxa: ${docCount} ta hujjat, ${Math.round(encrypted.length / 1024)} KB, shifrlangan.\n` +
      'Ochish: openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in FAYL -out backup.json.gz';
    for (const chatId of admins) {
      const form = new FormData();
      form.append('chat_id', String(chatId));
      form.append('caption', caption);
      form.append('disable_notification', 'true');
      form.append('document', new Blob([encrypted]), name);
      const res = await fetch(api('sendDocument'), { method: 'POST', body: form, signal: AbortSignal.timeout(120_000) });
      const body = await res.json().catch(() => ({}));
      if (body.ok) sent++;
      else console.error(`Telegram sendDocument to ${chatId} failed: ${res.status} ${body.description || ''}`);
    }
    if (!sent) throw new Error('Telegram accepted the file in no admin chat');
    console.log(`Off-server copy sent to ${sent}/${admins.length} admin chat(s).`);
  } catch (err) {
    console.error('Off-server copy failed:', err.message || err);
    for (const chatId of admins) {
      await fetch(api('sendMessage'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: `⚠️ Zaxira nusxa serverdan tashqariga yuborilmadi: ${err.message || err}` }),
        signal: AbortSignal.timeout(30_000),
      }).catch(() => {});
    }
    process.exitCode = 1;
  }
}
