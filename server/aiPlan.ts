import { Express, Request, Response } from 'express';
import { getFirestore } from 'firebase-admin/firestore';
import { getAdminApp, requireAuth } from './firebaseAdmin';
import { AiUsage, aiUsage, returnAiMessage, takeAiMessage } from './tiers';

/**
 * AI coach chat, answered by Google Gemini. The user explains in their own words what they want;
 * the coach asks a few short questions and, once it knows enough, writes a week-by-week plan.
 * Sent to Gemini: the chat itself and the goal profile (area, levels, pace, days, weak spot).
 * Never names, ids, partner chats or check-ins. Without GEMINI_API_KEY the route answers 503.
 */

const LANGUAGES = { uz: "o'zbek (lotin yozuvida)", ru: 'русский', en: 'English' } as const;
type Lang = keyof typeof LANGUAGES;

export interface ChatTurn {
  role: 'user' | 'ai';
  text: string;
}

export interface CoachProfile {
  areaLabel: string;
  levelFrom?: string;
  levelTo?: string;
  minutesPerDay?: number;
  daysPerWeek?: number;
  weakArea?: string;
}

export interface ChatRequest {
  messages: ChatTurn[];
  language: Lang;
  profile?: CoachProfile;
}

export interface PlanWeek {
  title: string;
  items: string[];
}

export interface CoachPlan {
  title: string;
  dailyMinutes: number;
  weeks: PlanWeek[];
}

export interface CoachAnswer {
  reply: string;
  plan?: CoachPlan;
}

const MAX_TURNS = 24;
const MAX_TURN_CHARS = 1200;
const MAX_WEEKS = 26;

const clip = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ')
    .trim()
    .slice(0, max);

const inRange = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};

/** Checks and trims what the app sent; null when it is not a usable chat. */
export function parseChatRequest(body: any): ChatRequest | null {
  const raw: unknown[] = Array.isArray(body?.messages) ? body.messages : [];
  const messages: ChatTurn[] = raw
    .slice(-MAX_TURNS)
    .map((m: any) => ({ role: m?.role === 'ai' ? 'ai' : 'user', text: clip(m?.text, MAX_TURN_CHARS) }) as ChatTurn)
    .filter((m) => m.text);
  // Gemini wants the chat to open with the user; the app's own greeting is dropped.
  while (messages.length && messages[0].role === 'ai') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') return null;
  const language: Lang = body?.language === 'ru' || body?.language === 'en' ? body.language : 'uz';
  const p = body?.profile;
  const profile: CoachProfile | undefined =
    p && typeof p === 'object' && clip(p.areaLabel, 40)
      ? {
          areaLabel: clip(p.areaLabel, 40),
          levelFrom: clip(p.levelFrom, 20) || undefined,
          levelTo: clip(p.levelTo, 20) || undefined,
          minutesPerDay: inRange(p.minutesPerDay, 10, 300),
          daysPerWeek: inRange(p.daysPerWeek, 1, 7),
          weakArea: clip(p.weakArea, 80) || undefined,
        }
      : undefined;
  return { messages, language, profile };
}

export function buildSystemPrompt(req: ChatRequest): string {
  const p = req.profile;
  const known = p
    ? [
        `- Goal area picked in the app: ${p.areaLabel}`,
        p.levelFrom && p.levelTo ? `- Level: ${p.levelFrom} → ${p.levelTo}` : '',
        p.minutesPerDay ? `- Time: about ${p.minutesPerDay} min a day${p.daysPerWeek ? `, ${p.daysPerWeek} days a week` : ''}` : '',
        p.weakArea ? `- Weak spot: ${p.weakArea}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '- Nothing yet.';
  return [
    `You are the coach inside Grow Mate, an app where two partners keep each other accountable with daily check-ins.`,
    `Your job: understand what this person really wants, then write them a realistic week-by-week plan.`,
    ``,
    `What the app already knows (the person may change any of it in the chat):`,
    known,
    ``,
    `How to talk:`,
    `- Write in ${LANGUAGES[req.language]}, or in the language the person writes in if it differs. Short and warm: at most 60 words, no lists in "reply".`,
    `- Ask at most 2 questions per message. Find out: the concrete goal and why, current level, target and deadline, minutes a day and days a week, what is hardest for them.`,
    `- Do not ask what the person already told you or what the app already knows; confirm it in passing instead.`,
    `- When you know enough (usually after 2-4 of their answers), or when they ask for the plan, put the plan in "plan" and use "reply" to say in 1-2 sentences what the plan focuses on.`,
    `- If they want changes to a plan, send the whole changed plan again.`,
    `- Only goals about learning, work, sport, reading, languages or business. Politely bring other topics back to their goal. No medical, legal or financial advice beyond general study habits.`,
    ``,
    `Plan rules:`,
    `- 1 to ${MAX_WEEKS} weeks, in order. Week 1 starts by checking the current level; the last week measures the result.`,
    `- Each week: a title (max 6 words) and 3 to 5 concrete, countable tasks (max 12 words each) that fit their time.`,
    `- Each week has exactly one task done together with the partner.`,
    `- "dailyMinutes" is the minutes a day the plan needs.`,
    `- Do not invent people, promise a guaranteed score, or name apps and books you are not sure exist.`,
  ].join('\n');
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    plan: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        dailyMinutes: { type: 'INTEGER' },
        weeks: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              items: { type: 'ARRAY', items: { type: 'STRING' } },
            },
            required: ['title', 'items'],
          },
        },
      },
      required: ['title', 'dailyMinutes', 'weeks'],
    },
  },
  required: ['reply'],
};

/** Keeps a reply, and a plan only when it is well formed; anything unusable counts as a failed answer. */
export function parseCoachAnswer(text: string): CoachAnswer | null {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const reply = clip(data?.reply, 1500);
  if (!reply) return null;
  const p = data?.plan;
  if (!p || !Array.isArray(p.weeks) || p.weeks.length === 0) return { reply };
  const weeks: PlanWeek[] = p.weeks.slice(0, MAX_WEEKS).map((w: any) => ({
    title: clip(w?.title, 60),
    items: (Array.isArray(w?.items) ? w.items : [])
      .map((i: unknown) => clip(i, 120))
      .filter(Boolean)
      .slice(0, 5),
  }));
  if (!weeks.every((w) => w.title && w.items.length >= 2)) return { reply };
  return {
    reply,
    plan: { title: clip(p.title, 80) || weeks[0].title, dailyMinutes: inRange(p.dailyMinutes, 10, 300) ?? 60, weeks },
  };
}

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

// Tried in order: on the free tier a model is often busy (503/429) or retired (404), so the next one is asked.
// Measured 2026-12-11 for a 14-week plan: flash-lite ~8 s (busy answers come back in 1-3 s),
// flash ~18 s, 3.6-flash ~20-50 s.
const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.6-flash'];

/** GEMINI_MODEL may list several models, comma-separated, best first. */
export function geminiModels(env = process.env.GEMINI_MODEL): string[] {
  const list = (env || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return list.length ? list : DEFAULT_MODELS;
}

/** ULTRA asks the stronger model first (GEMINI_MODEL_ULTRA); it is slower, so the quick ones stay behind it. */
export function ultraModels(env = process.env.GEMINI_MODEL_ULTRA): string[] {
  const best = env?.trim() || 'gemini-3.5-flash';
  return [best, ...geminiModels().filter((m) => m !== best)];
}

class GeminiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// The app waits 60 s for an answer, so all models together get a bit less than that.
const TOTAL_BUDGET_MS = 52_000;
const MIN_TRY_MS = 10_000;
/** The strong model may not use up the time of the ones behind it. */
const ULTRA_FIRST_TRY_MS = 34_000;

async function askGemini(model: string, req: ChatRequest, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY!.trim() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(req) }] },
        contents: req.messages.map((m) => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] })),
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.7,
          // Chat and plans need no long reasoning; thinking made answers 2-3 times slower.
          thinkingConfig: { thinkingLevel: 'minimal' },
        },
      }),
      signal: controller.signal,
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new GeminiError(res.status, `${model} ${res.status}: ${data?.error?.status || ''} ${String(data?.error?.message || '').slice(0, 160)}`);
    }
    return (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || '').join('');
  } finally {
    clearTimeout(timer);
  }
}

// The daily share is in tiers.ts. This one stops a runaway app: failed answers are given back there, but count here.
const PER_USER = { windowMs: 60 * 60 * 1000, max: 60 };
const userHits = new Map<string, { count: number; resetAt: number }>();
function overUserLimit(uid: string): number {
  const now = Date.now();
  for (const [k, v] of userHits) if (now > v.resetAt) userHits.delete(k);
  const entry = userHits.get(uid) || { count: 0, resetAt: now + PER_USER.windowMs };
  entry.count += 1;
  userHits.set(uid, entry);
  return entry.count > PER_USER.max ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

export function registerAiRoutes(app: Express) {
  app.post('/api/ai/chat', requireAuth, async (req: Request, res: Response) => {
    if (!geminiConfigured()) return res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
    const chat = parseChatRequest(req.body);
    if (!chat) return res.status(400).json({ error: 'BAD_CHAT_REQUEST' });

    const uid = (req as any).firebaseUser?.uid || req.ip || 'unknown';
    const retryAfter = overUserLimit(uid);
    if (retryAfter) {
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'RATE_LIMITED' });
    }

    const db = getFirestore(getAdminApp()!);
    let usage: (AiUsage & { ok: boolean }) | null = null;
    try {
      usage = await takeAiMessage(db, uid);
    } catch (err) {
      // Better an uncounted answer than none because of our own bookkeeping.
      console.warn('[ai] could not count the message:', (err as Error)?.message || err);
    }
    // Apps up to 1.26 know only this code; newer ones then ask /api/ai/usage.
    if (usage && !usage.ok) return res.status(429).json({ error: 'RATE_LIMITED', daily: true });

    const deadline = Date.now() + TOTAL_BUDGET_MS;
    const ultra = usage?.tier === 'ultra';
    for (const [i, model] of (ultra ? ultraModels() : geminiModels()).entries()) {
      const left = ultra && i === 0 ? ULTRA_FIRST_TRY_MS : deadline - Date.now();
      if (left < MIN_TRY_MS) break;
      try {
        const answer = parseCoachAnswer(await askGemini(model, chat, left));
        if (answer) return res.json({ ...answer, model, ...(usage ? { usage: { tier: usage.tier, limit: usage.limit, left: usage.left } } : {}) });
        console.warn(`[ai] ${model} answer did not fit the chat shape`);
      } catch (err) {
        console.warn('[ai] Gemini request failed:', (err as Error)?.message || err);
        // A bad or blocked key fails the same way on every model: stop there.
        if (err instanceof GeminiError && [400, 401, 403].includes(err.status)) break;
      }
    }
    if (usage) await returnAiMessage(db, uid).catch((err) => console.warn('[ai] could not return the message:', err?.message || err));
    return res.status(502).json({ error: 'AI_UNAVAILABLE' });
  });

  app.post('/api/ai/usage', requireAuth, async (req: Request, res: Response) => {
    try {
      return res.json(await aiUsage(getFirestore(getAdminApp()!), (req as any).firebaseUser.uid));
    } catch (err) {
      console.error('[ai] usage failed:', err);
      return res.status(500).json({ error: 'AI_USAGE_FAILED' });
    }
  });
}
