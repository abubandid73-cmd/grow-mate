import fs from 'fs';
import { NextFunction, Request, Response } from 'express';
import { cert, getApps, initializeApp, App } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';

/**
 * Firebase Admin is configured from one of:
 *  - FIREBASE_SERVICE_ACCOUNT: the service account JSON itself (one line), or
 *  - GOOGLE_APPLICATION_CREDENTIALS: a path to the service account JSON file.
 * Firebase Console -> Project settings -> Service accounts -> Generate new private key.
 */
let adminApp: App | null | undefined;

export function getAdminApp(): App | null {
  if (adminApp !== undefined) return adminApp;
  try {
    if (getApps().length) {
      adminApp = getApps()[0];
      return adminApp;
    }
    const inline = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
    const filePath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
    const json = inline || (filePath && fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : '');
    if (!json) {
      console.warn('[auth] FIREBASE_SERVICE_ACCOUNT is not set: Telegram login and authenticated API routes are disabled.');
      adminApp = null;
      return adminApp;
    }
    adminApp = initializeApp({ credential: cert(JSON.parse(json)) });
  } catch (err) {
    console.error('[auth] Could not initialise Firebase Admin:', err);
    adminApp = null;
  }
  return adminApp;
}

export function isFirebaseAdminConfigured(): boolean {
  return getAdminApp() !== null;
}

/** Mint a Firebase custom token so a Telegram-verified user is a real Firebase Auth user. */
export async function createTelegramCustomToken(uid: string, telegramUsername?: string | null): Promise<string> {
  const app = getAdminApp();
  if (!app) throw new Error('FIREBASE_ADMIN_NOT_CONFIGURED');
  return getAuth(app).createCustomToken(uid, {
    provider: 'telegram',
    ...(telegramUsername ? { telegramUsername } : {}),
  });
}

export interface AuthedRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

/** Express middleware: requires `Authorization: Bearer <Firebase ID token>`. */
export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const app = getAdminApp();
  if (!app) {
    return res.status(503).json({ error: 'AUTH_NOT_CONFIGURED' });
  }
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer (.+)$/);
  if (!match) {
    return res.status(401).json({ error: 'UNAUTHENTICATED' });
  }
  try {
    req.firebaseUser = await getAuth(app).verifyIdToken(match[1]);
    return next();
  } catch {
    return res.status(401).json({ error: 'INVALID_TOKEN' });
  }
}
