# Grow Mate server (Webdock VPS)

The API runs on a Webdock VPS (`admin@startup.vps.webdock.cloud`, Ubuntu 24.04) that it shares with Mission Mars.
Public address: `https://api.growmate.website` (see `VITE_API_URL` in `.env.production`). The old `https://193-182-134-124.sslip.io` still answers for apps up to 1.9; remove it from `growmate.caddy` once nobody uses them. DNS: Namecheap, A record `api` → `193.182.134.124`.

| What | Where |
|---|---|
| Code | `/srv/growmate` (git-tracked files, copied with rsync) |
| Secrets | `/srv/growmate/.env`, `/srv/growmate/firebase-service-account.json` (mode 600) |
| API service | systemd `growmate-api`, listens on `127.0.0.1:4000` (`HOST=127.0.0.1`) |
| HTTPS | Caddy, `/etc/caddy/sites/growmate.caddy` (Mission Mars has its own file there: leave it alone) |
| Backups | systemd `growmate-backup.timer`, 03:00 UTC, `/var/backups/growmate`, newest 14 kept |
| Firewall | ufw: only 22/tcp, 80/tcp, 443/tcp, 443/udp open |
| Uptime | `.github/workflows/uptime.yml`, every 15 minutes |

## Deploy a change

```bash
git ls-files > /tmp/growmate-files.txt
rsync -az --files-from=/tmp/growmate-files.txt ./ admin@startup.vps.webdock.cloud:/srv/growmate/
ssh admin@startup.vps.webdock.cloud 'cd /srv/growmate && npm ci --legacy-peer-deps && sudo systemctl restart growmate-api'
```

Logs: `ssh admin@startup.vps.webdock.cloud 'sudo journalctl -u growmate-api -n 50'`

## Website (growmate.website)

The site is the `site/` folder, served by Caddy from `/var/www/growmate` (same `growmate.caddy` file;
`www.` redirects to the bare domain). `/privacy` and `/delete-account` on the site are passed to the API.
DNS at Namecheap: A `@` → `193.182.134.124`, CNAME `www` → `growmate.website.`.

```bash
rsync -a --delete --exclude GrowMate.apk site/ admin@startup.vps.webdock.cloud:/var/www/growmate/
```

The APK is not in git. A release bumps `versionCode`/`versionName` in `android/app/build.gradle`, `site/version.json`
(with a line on what is new) and the version line in `site/index.html` in three languages; `npx vitest run src server`
fails when they differ. Upload the APK first and the site after it: once `version.json` is live, every app from 1.17 on
offers the update. Raise `minBuild` only when older apps would really break: their notice cannot be put off.
From 1.18 the app downloads and opens the update itself (`AppUpdaterPlugin.java`). A Google Play build must have none of
this: `VITE_STORE=play npm run build && npx cap sync android`, then `./gradlew bundleRelease -Pstore=play`. Check that the
result does not ask for `REQUEST_INSTALL_PACKAGES`.

```bash
rsync -a GrowMate-X.Y.apk admin@startup.vps.webdock.cloud:/var/www/growmate/GrowMate.apk
```

## Invite links

`growmate.website/i/?c=CODE` is `site/i/index.html`. `site/.well-known/assetlinks.json` lets Android open such links
straight in the app; it lists the signing key of our APK. On Google Play, also add the key shown under
Play Console, App signing, or links stop opening the Play version directly. `invites` needs `firestore.rules` deployed
before app 1.15.

## PRO and ULTRA for invited friends

Neither is sold. `server/referrals.ts` counts a friend once, when their sign-in account is under 7 days old and they came
with an invite code; 3 friends open PRO and 10 open ULTRA, for good. `server/tiers.ts` has these numbers and the AI coach
messages a day (free 10, PRO 50, ULTRA 150; a day ends at midnight in Tashkent). The app shows what the server says, so
changing them needs no new app. ULTRA asks `GEMINI_MODEL_ULTRA` first (default `gemini-3.5-flash`). All users share the
daily quota of the one Gemini key: when it is used up, nobody gets answers, whatever their tier.
`referrals`, `referral_status` and `ai_usage` are written by the server only (the rules give apps no access).

## Evening reminder

`server/reminders.ts` runs inside the API and checks every minute who has not checked in. It is on only with
`REMINDERS_ENABLED=1` in `/srv/growmate/.env` (keep it off everywhere else). The log says `[reminders] on` at start.

Release order for app 1.14: `firestore.rules` first, then the server, then the APK. With the old rules the new app
cannot save its phone token, and that phone would get no notifications at all.

Release order for app 1.24: `firestore.rules` first (`users/{uid}/private/state`), then the server (privacy policy), the
APK and the site. With the old rules the app works, but nothing is saved to the account.

## Telegram bot

The bot uses long polling: run it on one server only. Two servers with the same `TELEGRAM_BOT_TOKEN` fight over updates (HTTP 409).

Admins (`/admin <ADMIN_CLAIM_CODE>` once) also get the agent of `server/adminAgent.ts`: a message for every new person
and every check-in, `/odamlar` (everyone, a card per person), `/qidir`, `/tahlil` and the analysis after the 09:00 report.
`ADMIN_CONTENT=1` in `.env` (on since 2026-12-16) adds task titles and proofs; `/privacy` then says the team sees them,
so never turn it on without that page. ffmpeg (installed 2026-12-16, `apt-get install --no-install-recommends ffmpeg`) turns voice proofs (WebM) into Telegram voice notes; without it they arrive as files.

## Backups

Run one now: `sudo systemctl start growmate-backup`. Each file is gzipped JSON of every collection and subcollection;
timestamps are stored as `{"__timestamp": "<ISO>"}` and references as `{"__ref": "<path>"}`.
Off the server: with `BACKUP_PASSWORD` in `.env` (the unit loads it with `EnvironmentFile=/srv/growmate/.env`), each
night's file is encrypted with openssl and the Telegram bot sends it to every admin chat as `firestore-….json.gz.enc`.
If that fails, the admins get a ⚠️ message instead. On the server the password is only in `.env`: keep your own copy
elsewhere, because if the server is lost, the Telegram files cannot be opened without it. Open one on any computer:
`openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in firestore-….json.gz.enc -out backup.json.gz`
Manual copy still works: `scp 'admin@startup.vps.webdock.cloud:/var/backups/growmate/*.gz' ~/growmate-backups/`

## Analytics (server/analytics.ts)

The app sends usage events to `POST /api/events` (`analytics_events`, `analytics_users`; apps have no Firestore access
to them). The numbers are computed from those and from the real data (users, check-ins, partner requests, the phones'
last opening), so they also cover the time before app 1.30.

- Telegram: in the bot, `/admin <ADMIN_CLAIM_CODE>` makes that chat an admin (kept in `admin/telegram`). Then `/stats`
  any time, a report every day at 09:00 Tashkent, `/report_off` / `/report_on`. Only the server that runs the bot does this.
- JSON: `curl -H "Authorization: Bearer $ADMIN_STATS_TOKEN" https://api.growmate.website/api/admin/stats`
- `.env`: `ADMIN_CLAIM_CODE` (8+ characters) and `ADMIN_STATS_TOKEN` (16+ characters). Without them neither works.
