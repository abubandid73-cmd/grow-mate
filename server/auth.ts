/**
 * Sign-in without Firebase: Google and Telegram prove who someone is, and our server then gives the app
 * its own session token (kept on the phone, sent as `Authorization: Bearer <token>`).
 *
 * - Google: the app gets a Google ID token (on the phone or through the browser bridge) and sends it to
 *   POST /api/auth/google; we check it with Google's public keys.
 * - Telegram: server/telegramBot.ts verifies the person and calls createSession(`tg_<telegramId>`).
 *
 * Kept in the store, in collections the app can never read (server/rules.ts allows none of them):
 *   _sessions/{sha256(token)}         { uid, provider, createdAt, lastSeenAt }
 *   _identities/{provider}:{subject}  { uid, email?, createdAt }   e.g. google:1093..., the Google account id
 */
import crypto from 'crypto';
import { NextFunction, Request, Response, Express } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { autoId, decode, encode, type Data } from '../src/shared/docstore';
import { getStore } from './store';
import { rateLimit } from './rateLimit';

/** The Google OAuth client ids whose tokens we accept (the Android app asks with the web client id). */
const DEFAULT_GOOGLE_CLIENT_IDS = ['987019749815-r8kjmr40j9ca6q52i6t3ddn2615bch2d.apps.googleusercontent.com'];
const googleClientIds = () =>
  (process.env.GOOGLE_CLIENT_IDS || '').split(',').map((s) => s.trim()).filter(Boolean).concat(DEFAULT_GOOGLE_CLIENT_IDS);

/** A session lasts this long without being used; every use extends it. */
const SESSION_IDLE_MS = 180 * 24 * 3600_000;
/** lastSeenAt is written at most this often, not on every request. */
const SEEN_EVERY_MS = 3600_000;

export interface SessionUser {
  uid: string;
  provider: string;
}

export interface AuthedRequest extends Request {
  user?: SessionUser;
}

const hash = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export async function createSession(uid: string, provider: 'google' | 'telegram' | 'test'): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  await getStore().doc(`_sessions/${hash(token)}`).set({ uid, provider, createdAt: now, lastSeenAt: now });
  return token;
}

/** The person a session token belongs to, or null if it is unknown or expired. */
export async function userForToken(token: string): Promise<SessionUser | null> {
  if (!token || token.length > 200) return null;
  const ref = getStore().doc(`_sessions/${hash(token)}`);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const lastSeen = Date.parse(String(snap.get('lastSeenAt') || ''));
  if (!Number.isFinite(lastSeen) || Date.now() - lastSeen > SESSION_IDLE_MS) {
    await ref.delete();
    return null;
  }
  if (Date.now() - lastSeen > SEEN_EVERY_MS) await ref.update({ lastSeenAt: new Date().toISOString() });
  return { uid: String(snap.get('uid')), provider: String(snap.get('provider') || '') };
}

export async function endSession(token: string): Promise<void> {
  await getStore().doc(`_sessions/${hash(token)}`).delete();
}

/** Signs every phone of this person out (account deleted). */
export async function endAllSessions(uid: string): Promise<void> {
  const snap = await getStore().collection('_sessions').where('uid', '==', uid).get();
  const batch = getStore().batch();
  snap.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

/** Forgets how this person signs in (account deleted): signing in again makes a new account. */
export async function forgetIdentities(uid: string): Promise<void> {
  const snap = await getStore().collection('_identities').where('uid', '==', uid).get();
  const batch = getStore().batch();
  snap.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

/** When this account first signed in (ms), from its oldest sign-in method; NaN if unknown. */
export async function accountCreatedAt(uid: string): Promise<number> {
  const snap = await getStore().collection('_identities').where('uid', '==', uid).get();
  const times = snap.docs.map((d) => Date.parse(String(d.get('createdAt') || ''))).filter(Number.isFinite);
  return times.length ? Math.min(...times) : NaN;
}

const bearer = (req: Request) => (req.headers.authorization || '').match(/^Bearer (.+)$/)?.[1] || '';

/** Express middleware: requires `Authorization: Bearer <session token>`. */
export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = bearer(req);
  if (!token) return res.status(401).json({ error: 'UNAUTHENTICATED' });
  try {
    const user = await userForToken(token);
    if (!user) return res.status(401).json({ error: 'INVALID_TOKEN' });
    req.user = user;
    return next();
  } catch (err) {
    console.error('[auth] session check failed', err);
    return res.status(500).json({ error: 'AUTH_FAILED' });
  }
}

/** The uid for this sign-in, making a new account id the first time. */
export async function uidForIdentity(provider: 'google' | 'telegram', subject: string, email?: string | null): Promise<string> {
  const store = getStore();
  const ref = store.doc(`_identities/${provider}:${subject}`);
  return store.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) return String(snap.get('uid'));
    // Telegram accounts always had `tg_<id>` as their uid; Google accounts get a new random one.
    const uid = provider === 'telegram' ? `tg_${subject}` : autoId() + autoId().slice(0, 8);
    tx.set(ref, { uid, ...(email ? { email } : {}), createdAt: new Date().toISOString() });
    return uid;
  });
}

let googleClient: OAuth2Client | null = null;

export interface GoogleProfile {
  sub: string;
  email: string | null;
  name: string | null;
  picture: string | null;
}

/** Checks a Google ID token (signature, expiry, our client id) and returns who it is. */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile> {
  googleClient = googleClient || new OAuth2Client();
  const ticket = await googleClient.verifyIdToken({ idToken, audience: googleClientIds() });
  const p = ticket.getPayload();
  if (!p?.sub) throw new Error('GOOGLE_TOKEN_WITHOUT_SUBJECT');
  return { sub: p.sub, email: p.email || null, name: p.name || null, picture: p.picture || null };
}

/** Test builds only: lets scripts/e2e sign in as anyone. Never set on the real server. */
const testSignIn = () => process.env.ALLOW_TEST_SIGN_IN === '1';

export function registerAuthRoutes(app: Express) {
  app.post('/api/auth/google', rateLimit({ windowMs: 60_000, max: 20, name: 'google-sign-in' }), async (req: Request, res: Response) => {
    const idToken = String(req.body?.idToken || '').trim();
    if (!idToken) return res.status(400).json({ error: 'MISSING_ID_TOKEN' });
    let profile: GoogleProfile;
    try {
      profile = await verifyGoogleIdToken(idToken);
    } catch (err) {
      console.warn('[auth] Google token refused:', (err as Error).message);
      return res.status(401).json({ error: 'INVALID_GOOGLE_TOKEN' });
    }
    const uid = await uidForIdentity('google', profile.sub, profile.email);
    const token = await createSession(uid, 'google');
    return res.json({ token, uid, name: profile.name, email: profile.email, photoUrl: profile.picture, provider: 'google' });
  });

  app.post('/api/auth/sign-out', async (req: Request, res: Response) => {
    const token = bearer(req);
    if (token) await endSession(token).catch(() => {});
    return res.json({ ok: true });
  });

  /** Who this session is: the app asks on start to know the saved token still works. */
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => res.json(req.user));

  if (testSignIn()) {
    console.warn('[auth] ALLOW_TEST_SIGN_IN=1: anyone can sign in as anyone. Test servers only.');
    app.post('/api/auth/test', async (req: Request, res: Response) => {
      const uid = String(req.body?.uid || '').trim();
      if (!/^[\w-]{1,64}$/.test(uid)) return res.status(400).json({ error: 'BAD_UID' });
      return res.json({ token: await createSession(uid, 'test'), uid });
    });

    /**
     * The end-to-end scripts set up and look at the data directly, past the rules (scripts/e2e/store.mjs):
     * {op: 'reset'} empties the store; 'set' (merge optional), 'get', 'delete' take a document path.
     */
    app.post('/api/test/store', (req: Request, res: Response) => {
      const store = getStore();
      const { op, path: p, data, merge } = req.body || {};
      try {
        if (op === 'reset') {
          store.commit(store.allPaths().map((path) => ({ kind: 'delete' as const, path })));
          return res.json({ ok: true });
        }
        if (typeof p !== 'string') return res.status(400).json({ error: 'BAD_PATH' });
        if (op === 'get') return res.json({ data: store.read(p) ? encode(store.read(p)!.data) : null });
        if (op === 'delete') store.commit([{ kind: 'delete', path: p }]);
        else if (op === 'set') store.commit([{ kind: 'set', path: p, data: decode(data) as Data, merge: !!merge }]);
        else return res.status(400).json({ error: 'BAD_OP' });
        return res.json({ ok: true });
      } catch (err) {
        return res.status(400).json({ error: (err as Error).message });
      }
    });
  }
}
