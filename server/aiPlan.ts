import { Express, Request, Response } from 'express';
import { requireAuth } from './firebaseAdmin';

/**
 * Week-by-week plan written by Google Gemini from the user's goal profile.
 * Only the goal profile is sent (area, levels, pace, days, weak spot, language): never names,
 * ids, messages or check-ins. Without GEMINI_API_KEY the route answers 503 and the app keeps
 * its built-in template plan.
 */

const AREAS = ['ielts', 'coding', 'sport', 'reading', 'language', 'business'] as const;
const LANGUAGES = { uz: "o'zbek (lotin yozuvida)", ru: 'русский', en: 'English' } as const;
type Lang = keyof typeof LANGUAGES;

export interface PlanRequest {
  area: (typeof AREAS)[number];
  areaLabel: string;
  levelFrom?: string;
  levelTo?: string;
  pace: string;
  minutesPerDay: number;
  daysPerWeek: number;
  weakArea?: string;
  durationWeeks: number;
  language: Lang;
}

export interface PlanWeek {
  title: string;
  items: string[];
}

const clip = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f]/g, ' ')
    .trim()
    .slice(0, max);

/** Checks and trims what the app sent; returns null when it is not a usable request. */
export function parsePlanRequest(body: any): PlanRequest | null {
  const area = AREAS.find((a) => a === body?.area);
  const language: Lang = body?.language === 'ru' || body?.language === 'en' ? body.language : 'uz';
  const minutesPerDay = Math.round(Number(body?.minutesPerDay));
  const daysPerWeek = Math.round(Number(body?.daysPerWeek));
  const durationWeeks = Math.round(Number(body?.durationWeeks));
  if (!area) return null;
  if (!(minutesPerDay >= 10 && minutesPerDay <= 300)) return null;
  if (!(daysPerWeek >= 1 && daysPerWeek <= 7)) return null;
  if (!(durationWeeks >= 1 && durationWeeks <= 26)) return null;
  return {
    area,
    areaLabel: clip(body?.areaLabel, 40) || area,
    levelFrom: clip(body?.levelFrom, 20) || undefined,
    levelTo: clip(body?.levelTo, 20) || undefined,
    pace: clip(body?.pace, 20) || 'medium',
    minutesPerDay,
    daysPerWeek,
    weakArea: clip(body?.weakArea, 80) || undefined,
    durationWeeks,
    language,
  };
}

export function buildPrompt(p: PlanRequest): string {
  const level = p.levelFrom && p.levelTo ? `${p.levelFrom} → ${p.levelTo}` : 'not given';
  return [
    `You write a realistic week-by-week study/practice plan for a user of Grow Mate, an app where two partners keep each other accountable with daily check-ins.`,
    ``,
    `Goal area: ${p.areaLabel} (${p.area})`,
    `Level: ${level}`,
    `Time: ${p.minutesPerDay} minutes a day, ${p.daysPerWeek} days a week (pace: ${p.pace})`,
    `Weak spot: ${p.weakArea || 'not given'}`,
    `Plan length: exactly ${p.durationWeeks} weeks`,
    ``,
    `Rules:`,
    `- Return exactly ${p.durationWeeks} weeks, in order. Week 1 starts with a diagnosis of the current level; the last week measures the result.`,
    `- Each week: a short title (max 6 words) and 3 to 5 concrete tasks that fit the time above. Tasks are specific and countable (e.g. "3 Reading passages, timed"), max 12 words each.`,
    `- Each week has exactly one task done together with the partner (a call, a review, a mock test, swapping work).`,
    `- If a weak spot is given, give it extra practice in most weeks.`,
    `- Do not invent people, apps you cannot name for sure, prices or promises of a guaranteed score.`,
    `- Write everything in ${LANGUAGES[p.language]}.`,
  ].join('\n');
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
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
  required: ['weeks'],
};

/** Keeps only a well-formed answer of the asked length; anything else counts as a failed generation. */
export function parsePlanAnswer(text: string, durationWeeks: number): PlanWeek[] | null {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data?.weeks) || data.weeks.length < durationWeeks) return null;
  const weeks: PlanWeek[] = data.weeks.slice(0, durationWeeks).map((w: any) => ({
    title: clip(w?.title, 60),
    items: (Array.isArray(w?.items) ? w.items : [])
      .map((i: unknown) => clip(i, 120))
      .filter(Boolean)
      .slice(0, 5),
  }));
  return weeks.every((w) => w.title && w.items.length >= 2) ? weeks : null;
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

class GeminiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// The app waits 60 s for an answer, so all models together get a bit less than that.
const TOTAL_BUDGET_MS = 52_000;
const MIN_TRY_MS = 10_000;

async function askGemini(model: string, prompt: string, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY!.trim() },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.7,
          // A plan needs no long reasoning; thinking made answers 2-3 times slower.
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

// Per-user limit: the free Gemini tier allows only so many requests a day, so one user cannot use them up.
const PER_USER = { windowMs: 60 * 60 * 1000, max: 6 };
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
  app.post('/api/ai/weekly-plan', requireAuth, async (req: Request, res: Response) => {
    if (!geminiConfigured()) return res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
    const plan = parsePlanRequest(req.body);
    if (!plan) return res.status(400).json({ error: 'BAD_PLAN_REQUEST' });

    const uid = (req as any).firebaseUser?.uid || req.ip || 'unknown';
    const retryAfter = overUserLimit(uid);
    if (retryAfter) {
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'RATE_LIMITED' });
    }

    const prompt = buildPrompt(plan);
    const deadline = Date.now() + TOTAL_BUDGET_MS;
    for (const model of geminiModels()) {
      const left = deadline - Date.now();
      if (left < MIN_TRY_MS) break;
      try {
        const weeks = parsePlanAnswer(await askGemini(model, prompt, left), plan.durationWeeks);
        if (weeks) return res.json({ weeks, model });
        console.warn(`[ai] ${model} answer did not fit the plan shape`);
      } catch (err) {
        console.warn('[ai] Gemini request failed:', (err as Error)?.message || err);
        // A bad or blocked key fails the same way on every model: stop there.
        if (err instanceof GeminiError && [400, 401, 403].includes(err.status)) break;
      }
    }
    return res.status(502).json({ error: 'AI_UNAVAILABLE' });
  });
}
