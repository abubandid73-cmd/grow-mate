// Nightly backup of our database (server/store.ts): a consistent copy of the SQLite file, gzipped.
// Runs on the server from a systemd timer (see scripts/README-server.md); keeps the newest KEEP_DAYS files.
//
//   STORE_FILE=/srv/growmate-data/growmate.db node scripts/backup-store.mjs [outDir]
//
// Restore: stop growmate-api, gunzip the file over STORE_FILE, start growmate-api.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import Database from 'better-sqlite3';

const OUT_DIR = process.argv[2] || '/var/backups/growmate';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 14);
const STORE_FILE = process.env.STORE_FILE?.trim();
if (!STORE_FILE || !fs.existsSync(STORE_FILE)) {
  console.error(`No database at STORE_FILE (${STORE_FILE || 'not set'})`);
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
const createdAt = new Date().toISOString();
const stamp = createdAt.slice(0, 19).replace(/[:T]/g, '-');
const target = path.join(OUT_DIR, `growmate-${stamp}.db.gz`);
const copy = target + '.part.db';

// SQLite's own backup: a consistent copy even while the server writes.
const live = new Database(STORE_FILE, { readonly: true, fileMustExist: true });
await live.backup(copy);
const docCount = live.prepare('SELECT COUNT(*) AS n FROM docs').get().n;
const adminDoc = live.prepare("SELECT data FROM docs WHERE path = 'admin/telegram'").get();
live.close();

fs.writeFileSync(target + '.part', zlib.gzipSync(fs.readFileSync(copy)), { mode: 0o600 });
fs.unlinkSync(copy);
fs.renameSync(target + '.part', target);

// Keep the newest KEEP_DAYS backups (Firestore-era files are left alone).
const old = fs
  .readdirSync(OUT_DIR)
  .filter((f) => /^growmate-.*\.db\.gz$/.test(f))
  .sort()
  .reverse()
  .slice(KEEP_DAYS);
for (const f of old) fs.unlinkSync(path.join(OUT_DIR, f));

console.log(`Backed up ${docCount} documents to ${target} (${fs.statSync(target).size} bytes); removed ${old.length} old file(s).`);

// --- A copy off the server ---
// With BACKUP_PASSWORD and TELEGRAM_BOT_TOKEN set, the file is encrypted with openssl and the Telegram bot sends it to
// every admin chat (admin/telegram chatIds, muted ones included: a report mute is not a backup mute).
// Restore on any computer:
//   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in growmate-….db.gz.enc -out growmate.db.gz
const password = process.env.BACKUP_PASSWORD?.trim();
const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!password || !botToken) {
  console.log('Off-server copy skipped: BACKUP_PASSWORD or TELEGRAM_BOT_TOKEN not set.');
} else {
  const { execFileSync } = await import('child_process');
  const api = (method) => `https://api.telegram.org/bot${botToken}/${method}`;
  const admins = ((adminDoc ? JSON.parse(adminDoc.data).chatIds : null) || []).map(Number).filter(Boolean);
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
      'Ochish: openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in FAYL -out growmate.db.gz';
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
