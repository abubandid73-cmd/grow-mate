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

The APK is not in git. After a new release, upload it and update the version line in `site/index.html`
(`version` in the Uzbek text and in the `ru`/`en` translations), then rsync the site again:

```bash
rsync -a GrowMate-X.Y.apk admin@startup.vps.webdock.cloud:/var/www/growmate/GrowMate.apk
```

## Telegram bot

The bot uses long polling: run it on one server only. Two servers with the same `TELEGRAM_BOT_TOKEN` fight over updates (HTTP 409).

## Backups

Run one now: `sudo systemctl start growmate-backup`. Each file is gzipped JSON of every collection and subcollection;
timestamps are stored as `{"__timestamp": "<ISO>"}` and references as `{"__ref": "<path>"}`.
Copy one off the server now and then: `scp 'admin@startup.vps.webdock.cloud:/var/backups/growmate/*.gz' ~/growmate-backups/`
