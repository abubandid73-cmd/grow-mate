import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Express, Request, Response } from 'express';
import { createTelegramCustomToken } from './firebaseAdmin';
import { rateLimit } from './rateLimit';
import { defaultSessionFile, loadSessions, saveSessions } from './sessionStore';

export interface TelegramUserInfo {
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
}

interface TelegramAuthSession {
  sessionId: string;
  code: string;
  status: 'waiting_bot' | 'code_sent' | 'approved';
  attempts: number;
  expiresAt: number;
  chatId?: number;
  messageId?: number;
  telegramUser?: TelegramUserInfo;
  /** Created by a plain /start in the bot (no app session); only these can be found by code alone. */
  standalone?: boolean;
}

// The 6-digit code is the only secret in the plain-/start flow, so guessing must stay slow.
const startLimiter = rateLimit({ name: 'telegram_start', windowMs: 10 * 60 * 1000, max: 10 });
const verifyLimiter = rateLimit({ name: 'telegram_verify', windowMs: 10 * 60 * 1000, max: 15 });

interface GoogleRelaySession {
  idToken?: string;
  accessToken?: string;
  expiresAt: number;
}

const sessions = new Map<string, TelegramAuthSession>();
const googleRelaySessions = new Map<string, GoogleRelaySession>();
let botToken = '';
let botUsername = '';
let pollingStarted = false;
let pollOffset = 0;

// Login sessions live in a file too, so restarting the server does not cut off a login in progress.
const sessionFile = defaultSessionFile();

function restoreSessions() {
  const saved = loadSessions<TelegramAuthSession, GoogleRelaySession>(sessionFile);
  for (const [id, sess] of saved.sessions) sessions.set(id, sess);
  for (const [id, entry] of saved.google) googleRelaySessions.set(id, entry);
  pollOffset = Math.max(pollOffset, saved.pollOffset);
  if (saved.sessions.length || saved.google.length) {
    console.log(`[auth] Restored ${saved.sessions.length} Telegram and ${saved.google.length} Google login session(s).`);
  }
}

function persistSessions() {
  saveSessions(sessionFile, {
    sessions: [...sessions.entries()],
    google: [...googleRelaySessions.entries()],
    pollOffset,
  });
}

function loadEnvTokenIfNeeded(): string {
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_TOKEN.trim()) {
    return process.env.TELEGRAM_BOT_TOKEN.trim();
  }
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (key === 'TELEGRAM_BOT_TOKEN' && val) {
          process.env.TELEGRAM_BOT_TOKEN = val;
          return val;
        }
      }
    }
  } catch {
    // ignore .env read errors
  }
  return '';
}

async function tgCall(
  method: string,
  body?: Record<string, any>,
  timeoutMs = 8000
): Promise<any> {
  if (!botToken) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function buildDisplayName(u?: TelegramUserInfo): string {
  if (!u) return 'Telegram Member';
  const full = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
  return full || (u.username ? `@${u.username}` : `User ${u.id}`);
}

function cleanupExpiredSessions() {
  const now = Date.now();
  let removed = false;
  for (const [id, sess] of sessions.entries()) {
    if (now > sess.expiresAt + 60_000) {
      sessions.delete(id);
      removed = true;
    }
  }
  if (removed) persistSessions();
}

export interface BotCommand {
  chatId: number;
  fromId: number;
  text: string;
}
/** Other bot commands (/stats, /admin: server/analytics.ts); /start stays the login flow below. */
let commandHandler: ((cmd: BotCommand) => Promise<void>) | null = null;
export function setBotCommandHandler(handler: (cmd: BotCommand) => Promise<void>) {
  commandHandler = handler;
}
/** A button under a message; `data` comes back to the callback handler (at most 64 bytes). */
export interface BotButton {
  text: string;
  data: string;
}
export interface BotCallback {
  id: string;
  chatId: number;
  fromId: number;
  data: string;
}
/** Button presses other than the login approval (server/adminAgent.ts). */
let callbackHandler: ((cb: BotCallback) => Promise<void>) | null = null;
export function setBotCallbackHandler(handler: (cb: BotCallback) => Promise<void>) {
  callbackHandler = handler;
}

/** True where this server runs the bot (only one server may poll it). */
export const botRunning = () => Boolean(botToken);

/** Telegram allows 4096 characters a message: longer text is cut at a line break. */
const MAX_TEXT = 4000;
export async function sendBotMessage(chatId: number, html: string, buttons?: BotButton[][]): Promise<boolean> {
  let text = html;
  if (text.length > MAX_TEXT) {
    const cut = text.lastIndexOf('\n', MAX_TEXT);
    text = `${text.slice(0, cut > 0 ? cut : MAX_TEXT)}\n…`;
  }
  const res = await tgCall(
    'sendMessage',
    {
      chat_id: chatId,
      parse_mode: 'HTML',
      text,
      disable_web_page_preview: true,
      ...(buttons?.length
        ? { reply_markup: { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.data.slice(0, 64) }))) } }
        : {}),
    },
    15000
  ).catch(() => null);
  if (!res?.ok) console.warn('[bot] message not sent', res?.description || '');
  return Boolean(res?.ok);
}

export async function answerBotCallback(id: string, text?: string): Promise<void> {
  await tgCall('answerCallbackQuery', { callback_query_id: id, ...(text ? { text } : {}) }).catch(() => null);
}

/** A photo, voice note or file, uploaded from memory. */
export async function sendBotFile(
  chatId: number,
  kind: 'photo' | 'voice' | 'document',
  data: Buffer,
  filename: string,
  mime: string,
  caption?: string
): Promise<boolean> {
  if (!botToken) return false;
  const method = { photo: 'sendPhoto', voice: 'sendVoice', document: 'sendDocument' }[kind];
  const form = new FormData();
  form.append('chat_id', String(chatId));
  if (caption) {
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
  }
  form.append(kind, new Blob([new Uint8Array(data)], { type: mime }), filename);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, { method: 'POST', body: form, signal: controller.signal });
    const json = (await res.json()) as { ok?: boolean; description?: string };
    if (!json.ok) console.warn(`[bot] ${method} failed`, json.description || '');
    return Boolean(json.ok);
  } catch (err) {
    console.warn(`[bot] ${method} failed`, (err as Error).message);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function handleTelegramUpdate(update: any) {
  // 1. Handle /start command
  if (update.message && typeof update.message.text === 'string') {
    const msg = update.message;
    const text = msg.text.trim();
    const chatId: number = msg.chat?.id;
    const from = msg.from;
    if (!chatId || !from) return;

    if (text.startsWith('/') && !text.startsWith('/start') && commandHandler) {
      await commandHandler({ chatId, fromId: Number(from.id), text }).catch((err) => console.error('[bot] command failed', err));
      return;
    }

    if (text.startsWith('/start')) {
      const arg = text.slice('/start'.length).trim();
      const sessionIdArg = arg.startsWith('login_') ? arg.slice('login_'.length).trim() : '';

      const tgUser: TelegramUserInfo = {
        id: String(from.id),
        firstName: String(from.first_name || 'Grow Mate'),
        lastName: from.last_name ? String(from.last_name) : undefined,
        username: from.username ? String(from.username) : undefined,
      };

      const otpCode = String(crypto.randomInt(100000, 1000000));
      let session = sessionIdArg ? sessions.get(sessionIdArg) : undefined;

      if (session && Date.now() <= session.expiresAt) {
        session.code = otpCode;
        session.status = 'code_sent';
        session.chatId = chatId;
        session.telegramUser = tgUser;
      } else {
        // Standalone /start fallback session
        const fallbackId = `tg_${crypto.randomBytes(8).toString('hex')}`;
        session = {
          sessionId: fallbackId,
          code: otpCode,
          status: 'code_sent',
          attempts: 0,
          expiresAt: Date.now() + 5 * 60 * 1000,
          chatId,
          telegramUser: tgUser,
          standalone: true,
        };
        sessions.set(fallbackId, session);
      }

      const sentRes = await tgCall('sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text:
          `🔐 <b>Grow Mate</b> tasdiqlash kodi: <b>${otpCode}</b>\n\n` +
          `Kodni ilovaga kiriting yoki pastdagi tugmani bosing (5 daqiqa amal qiladi).\n\n` +
          `⚠️ Faqat hozir o'zingiz Grow Mate ilovasida kirishni boshlagan bo'lsangiz tasdiqlang. ` +
          `Kodni hech kimga bermang: kim uni kiritsa, hisobingizga kiradi.`,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '✅ Kirishni tasdiqlash',
                callback_data: `approve_${session.sessionId}`,
              },
            ],
          ],
        },
      });

      if (sentRes?.ok && sentRes.result?.message_id) {
        session.messageId = sentRes.result.message_id;
      }
      persistSessions();
    }
    return;
  }

  // 2. Handle 1-tap inline button confirmation
  if (update.callback_query) {
    const cq = update.callback_query;
    const data = String(cq.data || '');
    const fromId = String(cq.from?.id || '');
    if (!data.startsWith('approve_')) {
      const chatId = Number(cq.message?.chat?.id);
      if (callbackHandler && chatId) {
        await callbackHandler({ id: String(cq.id), chatId, fromId: Number(fromId), data }).catch((err) =>
          console.error('[bot] button failed', err)
        );
      }
      return;
    }

    const sessionId = data.slice('approve_'.length);
    const session = sessions.get(sessionId);

    if (!session || Date.now() > session.expiresAt) {
      await tgCall('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: "Kod muddati tugagan. Ilovadan qaytadan urinib ko'ring.",
        show_alert: true,
      });
      return;
    }

    if (!session.telegramUser || session.telegramUser.id !== fromId) {
      await tgCall('answerCallbackQuery', {
        callback_query_id: cq.id,
        text: "Bu so'rov boshqa foydalanuvchiga tegishli.",
        show_alert: true,
      });
      return;
    }

    session.status = 'approved';
    persistSessions();
    await tgCall('answerCallbackQuery', {
      callback_query_id: cq.id,
      text: 'Tasdiqlandi! Ilovaga qayting ✅',
    });

    if (cq.message?.chat?.id && cq.message?.message_id) {
      await tgCall('editMessageText', {
        chat_id: cq.message.chat.id,
        message_id: cq.message.message_id,
        parse_mode: 'HTML',
        text: `✅ <b>Grow Mate</b> ilovasiga kirish tasdiqlandi!\nEndi ilovaga qaytishingiz mumkin.`,
      });
    }
  }
}

async function startTelegramPollingLoop() {
  if (pollingStarted || !botToken) return;
  pollingStarted = true;

  try {
    const me = await tgCall('getMe', undefined, 8000);
    if (me?.ok && me.result?.username) {
      botUsername = String(me.result.username);
      console.log(`Telegram Auth Bot connected: @${botUsername}`);
    } else {
      console.warn('Telegram getMe failed — check TELEGRAM_BOT_TOKEN');
      pollingStarted = false;
      setTimeout(() => {
        void startTelegramPollingLoop();
      }, 10000);
      return;
    }
  } catch (err) {
    console.warn('Telegram API unreachable (will auto-retry in 10s):', (err as Error)?.message || err);
    pollingStarted = false;
    setTimeout(() => {
      void startTelegramPollingLoop();
    }, 10000);
    return;
  }

  const loop = async () => {
    while (botToken) {
      try {
        cleanupExpiredSessions();
        const res = await tgCall(
          `getUpdates?timeout=20&offset=${pollOffset}&allowed_updates=${encodeURIComponent(
            JSON.stringify(['message', 'callback_query'])
          )}`,
          undefined,
          25000
        );
        if (res?.ok && Array.isArray(res.result) && res.result.length) {
          for (const upd of res.result) {
            if (typeof upd.update_id === 'number' && upd.update_id >= pollOffset) {
              pollOffset = upd.update_id + 1;
            }
            await handleTelegramUpdate(upd);
          }
          persistSessions();
        }
      } catch {
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  };

  void loop();
}

export function registerTelegramAuthRoutes(app: Express) {
  restoreSessions();
  botToken = loadEnvTokenIfNeeded();
  if (botToken) {
    void startTelegramPollingLoop();
  }

  app.get('/api/auth/telegram/config', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(botToken && botUsername),
      botUsername: botUsername || null,
    });
  });

  // One-time @BotFather token setup (only when botToken is currently unset)
  // Google OAuth System-Browser Relay (allows Android WebView users to sign in via real Chrome)
  app.post('/api/auth/google/start', (_req: Request, res: Response) => {
    const now = Date.now();
    for (const [k, v] of googleRelaySessions.entries()) {
      if (now > v.expiresAt) googleRelaySessions.delete(k);
    }
    const stateId = `gg_${crypto.randomBytes(8).toString('hex')}`;
    googleRelaySessions.set(stateId, { expiresAt: now + 5 * 60 * 1000 });
    persistSessions();
    return res.json({ stateId });
  });

  app.post('/api/auth/google/complete', (req: Request, res: Response) => {
    const stateId = String(req.body?.stateId || '').trim();
    const idToken = String(req.body?.idToken || '').trim();
    const accessToken = String(req.body?.accessToken || '').trim();
    const entry = googleRelaySessions.get(stateId);
    if (!entry || Date.now() > entry.expiresAt) {
      return res.status(410).json({ error: 'GOOGLE_SESSION_EXPIRED' });
    }
    if (!idToken && !accessToken) {
      return res.status(400).json({ error: 'MISSING_GOOGLE_CREDENTIAL' });
    }
    entry.idToken = idToken || undefined;
    entry.accessToken = accessToken || undefined;
    persistSessions();
    return res.json({ ok: true });
  });

  app.get('/api/auth/google/status/:stateId', (req: Request, res: Response) => {
    const stateId = String(req.params.stateId || '').trim();
    const entry = googleRelaySessions.get(stateId);
    if (!entry) {
      return res.status(404).json({ error: 'GOOGLE_SESSION_NOT_FOUND' });
    }
    if (Date.now() > entry.expiresAt) {
      googleRelaySessions.delete(stateId);
      persistSessions();
      return res.status(410).json({ error: 'GOOGLE_SESSION_EXPIRED' });
    }
    if (entry.idToken || entry.accessToken) {
      const idToken = entry.idToken || null;
      const accessToken = entry.accessToken || null;
      googleRelaySessions.delete(stateId);
      persistSessions();
      return res.json({ status: 'completed', idToken, accessToken });
    }
    return res.json({ status: 'pending', idToken: null, accessToken: null });
  });

  app.post('/api/auth/telegram/start', startLimiter, (_req: Request, res: Response) => {
    if (!botToken) {
      return res.status(503).json({
        error: 'BOT_NOT_CONFIGURED',
        message:
          "Telegram bot token hali ulanmagan (.env fayliga TELEGRAM_BOT_TOKEN qo'shing).",
      });
    }
    if (!botUsername) {
      return res.status(503).json({
        error: 'TELEGRAM_API_UNREACHABLE',
        message:
          "Telegram API (api.telegram.org) ga ulanib bo'lmadi — kompyuterda VPN yoki mobil Hotspot yoqing (yoki serverni bulutga joylang).",
      });
    }

    cleanupExpiredSessions();
    const sessionId = `tg_${crypto.randomBytes(8).toString('hex')}`;
    sessions.set(sessionId, {
      sessionId,
      code: '',
      status: 'waiting_bot',
      attempts: 0,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    persistSessions();

    res.json({
      sessionId,
      botUsername,
      deepLink: `https://t.me/${botUsername}?start=login_${sessionId}`,
      tgAppLink: `tg://resolve?domain=${botUsername}&start=login_${sessionId}`,
    });
  });

  app.get('/api/auth/telegram/status/:sessionId', async (req: Request, res: Response) => {
    const sessionId = String(req.params.sessionId);
    const session = sessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'SESSION_NOT_FOUND' });
    }
    if (Date.now() > session.expiresAt) {
      sessions.delete(sessionId);
      persistSessions();
      return res.status(410).json({ error: 'SESSION_EXPIRED' });
    }

    const telegramName = session.telegramUser
      ? buildDisplayName(session.telegramUser)
      : undefined;

    if (session.status === 'approved' && session.telegramUser) {
      const userPayload = {
        uid: `tg_${session.telegramUser.id}`,
        name: telegramName || 'Telegram Member',
        username: session.telegramUser.username || null,
      };
      let customToken: string;
      try {
        customToken = await createTelegramCustomToken(userPayload.uid, userPayload.username);
      } catch {
        return res.status(503).json({ error: 'AUTH_NOT_CONFIGURED' });
      }
      // The token is handed out once; the session cannot be replayed.
      sessions.delete(session.sessionId);
      persistSessions();
      return res.json({
        status: session.status,
        telegramName,
        approvedUser: userPayload,
        customToken,
      });
    }

    return res.json({
      status: session.status,
      telegramName,
      approvedUser: null,
    });
  });

  app.post('/api/auth/telegram/verify', verifyLimiter, async (req: Request, res: Response) => {
    const { sessionId, code } = req.body || {};
    const cleanCode = String(code || '').replace(/[^0-9]/g, '');
    if (cleanCode.length !== 6) {
      return res.status(400).json({
        error: 'INVALID_CODE_FORMAT',
        message: '6 xonali tasdiqlash kodini kiriting.',
      });
    }

    let session = sessionId ? sessions.get(String(sessionId)) : undefined;
    // The user typed plain /start in the bot, so their code belongs to a standalone session.
    // Only those are searched: a session started from another app (deep link) is bound to
    // that app, and handing it out by code alone would let a guess take over its login.
    if (session && !session.code) {
      for (const s of sessions.values()) {
        if (s.standalone && s.status === 'code_sent' && s.code === cleanCode && Date.now() <= s.expiresAt) {
          session = s;
          break;
        }
      }
    }

    if (!session || Date.now() > session.expiresAt) {
      return res.status(410).json({
        error: 'SESSION_EXPIRED',
        message: "Tasdiqlash kodi muddati tugagan. Qaytadan kod so'rang.",
      });
    }

    if (session.attempts >= 5) {
      sessions.delete(session.sessionId);
      persistSessions();
      return res.status(429).json({
        error: 'TOO_MANY_ATTEMPTS',
        message: "Urinishlar soni oshib ketdi. Qaytadan kirishni boshlang.",
      });
    }

    session.attempts += 1;
    persistSessions();
    if (!session.code || cleanCode !== session.code) {
      return res.status(401).json({
        error: 'INCORRECT_CODE',
        message: "Kod noto'g'ri. Telegram bot yuborgan 6 xonali kodni tekshiring.",
      });
    }

    const tgUser = session.telegramUser;
    if (!tgUser) {
      return res.status(409).json({
        error: 'TELEGRAM_USER_UNKNOWN',
        message: "Telegram foydalanuvchisi aniqlanmadi. Qaytadan kirishni boshlang.",
      });
    }
    const resolvedName = buildDisplayName(tgUser);
    const uid = `tg_${tgUser.id}`;

    let customToken: string;
    try {
      customToken = await createTelegramCustomToken(uid, tgUser.username || null);
    } catch {
      return res.status(503).json({
        error: 'AUTH_NOT_CONFIGURED',
        message: "Server Firebase bilan ulanmagan (FIREBASE_SERVICE_ACCOUNT).",
      });
    }
    sessions.delete(session.sessionId);
    persistSessions();

    return res.json({
      verified: true,
      user: {
        uid,
        name: resolvedName,
        username: tgUser.username || null,
      },
      customToken,
    });
  });
}
