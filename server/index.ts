import express, { Request, Response } from 'express';
import cors from 'cors';
import { registerTelegramAuthRoutes } from './telegramBot';
import { registerAccountRoutes } from './account';
import { registerLegalPages } from './legalPages';
import { registerPushRoutes } from './push';
import { registerReferralRoutes } from './referrals';
import { registerAuthRoutes } from './auth';
import { attachLive } from './live';
import { geminiConfigured, registerAiRoutes } from './aiPlan';
import { registerAnalyticsRoutes, startAnalyticsBot } from './analytics';
import fs from 'fs';

// Load .env (TELEGRAM_BOT_TOKEN, STORE_FILE, ...) when present.
if (fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

const app = express();
// Render (and most hosts) put one proxy in front; trust it so req.ip is the client, for rate limits.
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;

// Comma-separated list, e.g. ALLOWED_ORIGINS=https://growmate.app,capacitor://localhost
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:4173,capacitor://localhost,https://localhost,https://appassets.growmate.local')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Grow Mate API',
    aiConfigured: geminiConfigured(),
    paymentConfigured: Boolean(process.env.STRIPE_SECRET_KEY || process.env.PAYME_MERCHANT_ID),
    timestamp: new Date().toISOString(),
  });
});

registerAuthRoutes(app);
registerTelegramAuthRoutes(app);
registerAccountRoutes(app);
registerLegalPages(app);
registerPushRoutes(app);
registerReferralRoutes(app);
registerAiRoutes(app);
registerAnalyticsRoutes(app);
startAnalyticsBot();

// HOST=127.0.0.1 on a VPS keeps the API behind the reverse proxy (Caddy); unset listens everywhere.
const HOST = process.env.HOST;
const onListening = () => {
  console.log(`Grow Mate backend API running on http://${HOST || 'localhost'}:${PORT}`);
};
const server = HOST ? app.listen(Number(PORT), HOST, onListening) : app.listen(PORT, onListening);
// The app's live database connection (WebSocket at /api/live) shares the port.
attachLive(server);
