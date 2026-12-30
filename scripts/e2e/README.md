# Local end-to-end check (partners and chat)

Runs the real app against a local test server (its own empty SQLite file), with several test users at once.
Nothing touches the real server.

1. Test server on 127.0.0.1:4000, started from a folder without `.env` (so the real Telegram bot stays off):
   ```bash
   mkdir -p /tmp/gm-srv && cd /tmp/gm-srv && STORE_FILE=/tmp/gm-srv/test.db ALLOW_TEST_SIGN_IN=1 PORT=4000 \
     ~/Desktop/growmate/node_modules/.bin/tsx ~/Desktop/growmate/server/index.ts
   ```
   `ALLOW_TEST_SIGN_IN=1` turns on `/api/auth/test` and `/api/test/store` (setup past the rules, `store.mjs`). Never on the real server.
2. Dev server (sends /api and the live connection to the test server): `npx vite --host 127.0.0.1 --port 5174 --strictPort`
3. Rules: `npx vitest run server/live.test.ts` (the server's rules, `server/rules.ts`, and the app's live connection)
4. App: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/run.mjs /tmp/gm-shots`
5. Startup (slow CPU, frame by frame): `node --experimental-websocket scripts/e2e/startup.mjs`
6. Goal post window: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/goalPost.mjs /tmp/gm-shots`
7. Region pickers and the toast: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/regions.mjs /tmp/gm-shots`
8. Tasks window: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/tasks.mjs /tmp/gm-shots`
9. Account data on the server (reinstall, two phones, no internet, two accounts): `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/account.mjs /tmp/gm-shots`
10. Messages in three languages: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/language.mjs /tmp/gm-shots`
11. Counting invited friends and AI messages on the server: `npx tsx scripts/e2e/referrals.ts` (its own store in memory)
12. PRO and ULTRA for invites, AI limit, age filter, help and about: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/pro.mjs /tmp/gm-shots`
13. Moments on the whole screen (start, partner, trust, friend, PRO): `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/celebrate.mjs /tmp/gm-shots`
14. Check-in twice a day, without internet, closed before it went out: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/checkin.mjs`
15. Usage events from the app (one start a day, check-in, nothing people wrote, kept while offline): `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/analytics.mjs`
16. The server's numbers and Telegram report: `npx tsx scripts/e2e/analytics-server.ts`
17. Design: Home, chat and profile in both themes on three phone heights, and that the AI button leaves the check-in card readable: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/design.mjs /tmp/gm-shots`
18. The admins' agent in Telegram (/odamlar, cards, proofs, new people and check-ins as they happen), with a pretend Telegram:
    `npx tsx scripts/e2e/agent.ts`
19. A preview video of the animations (slowed down while filming, so it plays smoothly):
    ```bash
    node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/video/film.mjs /tmp/gm-film
    swiftc -O scripts/e2e/video/movie.swift -o /tmp/gm-movie && /tmp/gm-movie /tmp/gm-film/list.json ~/Desktop/animations.mp4 412 914
    ```
20. Home's week row, the navigation and moving between pages: `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/week.mjs /tmp/gm-shots`
21. Everything between people, live on three phones (partner request, tasks, photo and voice proofs, confirming, chat, clubs): `node scripts/e2e/seed.mjs && node --experimental-websocket scripts/e2e/together.mjs /tmp/gm-shots`

Test sign-in: in the dev server only, `?testUid=<uid>&testName=<name>` signs in as that user on the
test server (`TEST_USER` in `src/services/auth.ts`). Production builds drop this code.
