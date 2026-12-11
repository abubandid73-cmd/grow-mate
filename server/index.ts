import express, { Request, Response } from 'express';
import cors from 'cors';
import { registerTelegramAuthRoutes } from './telegramBot';
import { requireAuth } from './firebaseAdmin';
import { registerAccountRoutes } from './account';
import { registerLegalPages } from './legalPages';
import { registerPushRoutes } from './push';
import fs from 'fs';

// Load .env (FIREBASE_SERVICE_ACCOUNT, TELEGRAM_BOT_TOKEN, ...) when present.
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
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    paymentConfigured: Boolean(process.env.STRIPE_SECRET_KEY || process.env.PAYME_MERCHANT_ID),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ai/plan', requireAuth, (req: Request, res: Response) => {
  const { prompt, scheduleSlot = 'Morning' } = req.body || {};
  const text = String(prompt || '').trim();
  if (!text) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  const slotTimes =
    scheduleSlot === 'Evening'
      ? ['07:00 PM', '08:00 PM', '09:00 PM']
      : scheduleSlot === 'Flexible'
      ? ['10:00 AM', '03:00 PM', '08:30 PM']
      : ['08:00 AM', '09:30 AM', '07:30 PM'];

  const lower = text.toLowerCase();
  let plan = {
    id: `plan-${Date.now()}`,
    goalTitle: text.length > 52 ? `${text.slice(0, 52)}...` : text,
    summary: `AI "${text}" maqsadini tahlil qilib, ${scheduleSlot === 'Evening' ? 'kechki' : scheduleSlot === 'Flexible' ? 'moslashuvchan' : 'ertalabki'} rejimda 3 ta kunlik qadamga ajratdi.`,
    durationWeeks: 8,
    dailyMinutes: 70,
    paused: false,
    scheduleSlot,
    routines: [
      {
        id: `r-${Date.now()}-1`,
        title: `${text.slice(0, 28)} — Chuqur fokus mashg'uloti`,
        duration: '30 min',
        time: slotTimes[0],
        frequency: 'Daily',
        category: 'study',
        completed: false,
      },
      {
        id: `r-${Date.now()}-2`,
        title: 'Growth Partner bilan kunlik hisobot va muhokama',
        duration: '20 min',
        time: slotTimes[1],
        frequency: 'Daily',
        category: 'growth',
        completed: false,
      },
      {
        id: `r-${Date.now()}-3`,
        title: 'Amaliy mashq va konspekt qayd etish',
        duration: '20 min',
        time: slotTimes[2],
        frequency: 'Mon-Fri',
        category: 'work',
        completed: false,
      },
    ],
  };

  if (lower.includes('data') || lower.includes('sql') || lower.includes('python')) {
    plan = {
      id: `plan-${Date.now()}`,
      goalTitle: '90 kunda Data Analytics & Python Portfolio',
      summary: 'Anvarbek Xolboyev (96% mos sherik) bilan birgalikda har kuni SQL, Python va Dashboard amaliyoti.',
      durationWeeks: 12,
      dailyMinutes: 75,
      paused: false,
      scheduleSlot,
      routines: [
        {
          id: `r-${Date.now()}-1`,
          title: 'SQL Queries & LeetCode Database (3 ta masala)',
          duration: '30 min',
          time: slotTimes[0],
          frequency: 'Daily',
          category: 'study',
          completed: false,
        },
        {
          id: `r-${Date.now()}-2`,
          title: 'Python Pandas / Exploratory Data Analysis',
          duration: '25 min',
          time: slotTimes[1],
          frequency: 'Mon-Fri',
          category: 'work',
          completed: false,
        },
        {
          id: `r-${Date.now()}-3`,
          title: 'Sherik bilan kod va natija tahlili',
          duration: '20 min',
          time: slotTimes[2],
          frequency: 'Daily',
          category: 'growth',
          completed: false,
        },
      ],
    };
  } else if (lower.includes('ielts') || lower.includes('english') || lower.includes('speaking')) {
    plan = {
      id: `plan-${Date.now()}`,
      goalTitle: '60 kunda IELTS 7.5+ Speaking & Writing tizimi',
      summary: 'Madina Karimova va IELTS Sprint jamoasi bilan har kuni Speaking Part 2-3 va Academic Reading amaliyoti.',
      durationWeeks: 8,
      dailyMinutes: 75,
      paused: false,
      scheduleSlot,
      routines: [
        {
          id: `r-${Date.now()}-1`,
          title: 'IELTS Speaking Part 2–3 (Partner bilan ovozli mock)',
          duration: '25 min',
          time: slotTimes[0],
          frequency: 'Daily',
          category: 'study',
          completed: false,
        },
        {
          id: `r-${Date.now()}-2`,
          title: 'Academic Reading Passage + 30 ta C1 Vocabulary',
          duration: '30 min',
          time: slotTimes[1],
          frequency: 'Daily',
          category: 'study',
          completed: false,
        },
        {
          id: `r-${Date.now()}-3`,
          title: 'Writing Task 2 Essay Plan & Peer Review',
          duration: '20 min',
          time: slotTimes[2],
          frequency: 'Mon-Fri',
          category: 'growth',
          completed: false,
        },
      ],
    };
  }

  res.json({
    plan,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
  });
});

registerTelegramAuthRoutes(app);
registerAccountRoutes(app);
registerLegalPages(app);
registerPushRoutes(app);

// HOST=127.0.0.1 on a VPS keeps the API behind the reverse proxy (Caddy); unset listens everywhere.
const HOST = process.env.HOST;
const onListening = () => {
  console.log(`Grow Mate backend API running on http://${HOST || 'localhost'}:${PORT}`);
};
if (HOST) app.listen(Number(PORT), HOST, onListening);
else app.listen(PORT, onListening);
