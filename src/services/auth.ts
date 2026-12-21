/**
 * Signing in, without Firebase: Google or Telegram prove who someone is, our server answers with a session
 * token (server/auth.ts). The token is kept on the phone and opens the database connection (./db.ts) and
 * every API call. The Android background check for notifications gets a copy too (./notifier.ts).
 */
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { say, serverError } from './lang';
import { configureDb, db, deleteDoc, doc, getDoc, onSessionRejected, setDbSession, setDoc, Timestamp } from './db';
import { GoogleSignIn, GOOGLE_WEB_CLIENT_ID } from './googleSignIn';
import { notifierSignedIn, notifierSignedOut } from './notifier';

/**
 * Local test mode, only in the Vite dev server (never in a build): open the app with
 * `?testUid=<uid>&testName=<name>` and it signs in as that user on a local test server
 * (ALLOW_TEST_SIGN_IN=1). With `&testLate` the app starts signed out and signs in a moment later,
 * as after the Google or Telegram page. See scripts/e2e/README.md.
 */
export const TEST_USER: { uid: string; name: string; late: boolean } | null = (() => {
  if (!(import.meta as any).env?.DEV || typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const uid = q.get('testUid');
  return uid ? { uid, name: q.get('testName') || uid, late: q.has('testLate') } : null;
})();

/** The API server: VITE_API_URL in builds; in the dev server, the same origin (Vite passes /api on). */
export function apiBase(): string {
  const configured = ((import.meta as any).env?.VITE_API_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && !Capacitor.isNativePlatform()) return window.location.origin;
  // Dev on a USB-connected phone: `adb reverse tcp:4000 tcp:4000` maps this to the Mac.
  return 'http://localhost:4000';
}
configureDb(apiBase());

const SESSION_KEY = 'growmate_session_v3';
/** Before 1.33 the signed-in user was kept here (Firebase). Such phones sign in once more. */
const OLD_SESSION_KEY = 'growmate_firebase_auth_session_v2';

export interface SessionUser {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoUrl: string | null;
  createdAt: string;
  authProvider: 'google' | 'telegram' | 'phone';
  telegramUsername?: string | null;
}

interface Saved {
  token: string;
  user: SessionUser;
}

function readSaved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    return s && typeof s.token === 'string' && s.user?.uid ? s : null;
  } catch {
    return null;
  }
}

let session: Saved | null = TEST_USER ? null : readSaved();
if (session) {
  setDbSession(session.token);
  // The phone's background check needs it too (its copy may be gone: data cleared, an older app before).
  notifierSignedIn(session.token, apiBase());
}
try {
  localStorage.removeItem(OLD_SESSION_KEY);
} catch {}

const authListeners = new Set<(user: SessionUser | null) => void>();
function notifyAuthListeners(user: SessionUser | null) {
  authListeners.forEach((cb) => {
    try {
      cb(user);
    } catch {}
  });
}

function saveSession(next: Saved | null) {
  session = next;
  try {
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
  setDbSession(next?.token || null);
  if (next) notifierSignedIn(next.token, apiBase());
  else notifierSignedOut();
  notifyAuthListeners(next?.user || null);
}

// The server no longer knows this session (account deleted, signed out everywhere): back to sign-in.
onSessionRejected(() => {
  if (session) saveSession(null);
});

/** The signed-in uid, or '' . */
export function currentUid(): string {
  return session?.user.uid || '';
}

/** Authorization header for our API. */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}

const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400';

/**
 * After the server accepted a sign-in: keeps the session and makes sure `users/{uid}` exists,
 * reading back what an existing account already has.
 */
async function startSession(token: string, params: Omit<SessionUser, 'createdAt'>): Promise<SessionUser> {
  setDbSession(token);
  const ref = doc(db, 'users', params.uid);
  let user: SessionUser;
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const f = snap.data() || {};
    const created = f.createdAt instanceof Timestamp ? f.createdAt.toDate().toISOString() : String(f.createdAt || new Date().toISOString());
    user = {
      uid: params.uid,
      name: f.name || params.name,
      email: f.email || params.email || null,
      phoneNumber: f.phoneNumber || params.phoneNumber || null,
      photoUrl: f.photoUrl || params.photoUrl || DEFAULT_PHOTO,
      createdAt: created,
      authProvider: f.authProvider || params.authProvider,
      telegramUsername: f.telegramUsername || params.telegramUsername || null,
    };
  } else {
    user = { ...params, photoUrl: params.photoUrl || DEFAULT_PHOTO, telegramUsername: params.telegramUsername || null, createdAt: new Date().toISOString() };
    await setDoc(ref, {
      uid: user.uid,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      telegramUsername: user.telegramUsername,
      photoUrl: user.photoUrl,
      authProvider: user.authProvider,
      createdAt: Timestamp.fromDate(new Date(user.createdAt)),
    });
  }
  saveSession({ token, user });
  return user;
}

export function openExternalUrl(url: string): void {
  if (Capacitor.isNativePlatform()) {
    void Browser.open({ url });
    return;
  }
  window.open(url, '_blank');
}

async function fetchApi(pathSuffix: string, options?: RequestInit, timeoutMs = 30_000): Promise<Response> {
  try {
    return await fetch(`${apiBase()}${pathSuffix}`, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    console.warn('[auth] server unreachable', err);
    throw new Error(say("Serverga ulanib bo'lmadi. Internetni tekshiring.", 'Нет связи с сервером. Проверьте интернет.', 'Could not reach the server. Check your connection.'));
  }
}

const googleFailed = () =>
  new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));

/** Google: the phone's account picker (or Google's window on the web), then our server checks the token. */
export async function signInWithGoogle(): Promise<SessionUser> {
  let idToken: string;
  try {
    idToken = await GoogleSignIn.signIn();
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (/cancel/i.test(msg)) throw new Error(say('Google orqali kirish bekor qilindi.', 'Вход через Google отменён.', 'Google sign-in was cancelled.'));
    if (/no credential|no google account/i.test(msg)) {
      throw new Error(say('Telefonda Google akkaunt topilmadi. Telegram orqali kiring.', 'На телефоне нет аккаунта Google. Войдите через Telegram.', 'No Google account on this phone. Please use Telegram.'));
    }
    console.warn('[auth] google', err);
    throw googleFailed();
  }
  const res = await fetchApi('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) throw googleFailed();
  return startSession(data.token, {
    uid: data.uid,
    name: data.name || 'Grow Mate Member',
    email: data.email || null,
    phoneNumber: null,
    photoUrl: data.photoUrl || null,
    authProvider: 'google',
  });
}

export { GOOGLE_WEB_CLIENT_ID };

// --- Telegram (the Grow Mate bot sends a code, or approves in the chat) ---

export async function startTelegramAuth(): Promise<{ sessionId: string; botUsername: string; deepLink: string; tgAppLink: string }> {
  const res = await fetchApi('/api/auth/telegram/start', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(serverError(data?.error) || serverError('BOT_NOT_CONFIGURED'));
    err.code = data?.error || 'TELEGRAM_START_FAILED';
    throw err;
  }
  return data;
}

export async function openTelegramDeepLink(deepLink: string, tgAppLink?: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      if (tgAppLink) {
        const w = window.open(tgAppLink, '_system');
        if (w) return;
      }
    } catch {}
    try {
      await Browser.open({ url: deepLink });
      return;
    } catch {}
  }
  window.open(deepLink, '_blank');
}

export async function checkTelegramAuthStatus(sessionId: string): Promise<{
  status: 'waiting_bot' | 'code_sent' | 'approved';
  telegramName?: string;
  sessionUser?: SessionUser;
}> {
  const res = await fetchApi(`/api/auth/telegram/status/${encodeURIComponent(sessionId)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'SESSION_CHECK_FAILED');
  if (data.status === 'approved' && data.approvedUser) {
    if (!data.token) throw new Error(serverError('AUTH_NOT_CONFIGURED'));
    const sessionUser = await startSession(data.token, {
      uid: data.approvedUser.uid,
      name: data.approvedUser.name || 'Telegram Member',
      email: null,
      phoneNumber: null,
      photoUrl: null,
      authProvider: 'telegram',
      telegramUsername: data.approvedUser.username || null,
    });
    return { status: 'approved', telegramName: data.telegramName, sessionUser };
  }
  return { status: data.status, telegramName: data.telegramName };
}

export async function verifyTelegramOtp(sessionId: string, code: string): Promise<SessionUser> {
  const res = await fetchApi('/api/auth/telegram/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.verified || !data?.user || !data?.token) {
    throw new Error(
      serverError(data?.error) ||
        say("Kod noto'g'ri yoki muddati tugagan. Qaytadan urinib ko'ring.", 'Неверный или просроченный код. Попробуйте снова.', 'Wrong or expired code. Please try again.')
    );
  }
  return startSession(data.token, {
    uid: data.user.uid,
    name: data.user.name || 'Telegram Member',
    email: null,
    phoneNumber: null,
    photoUrl: null,
    authProvider: 'telegram',
    telegramUsername: data.user.username || null,
  });
}

// --- Session state ---

/**
 * The signed-in session as saved on this phone, read synchronously. The app starts from it so
 * the first frame is already the right screen (Home), not the sign-in page while auth loads.
 */
export function savedSessionUid(): string {
  if (TEST_USER) return TEST_USER.late ? '' : TEST_USER.uid;
  return session?.user.uid || '';
}

async function testSignIn(user: NonNullable<typeof TEST_USER>): Promise<void> {
  const res = await fetch(`${apiBase()}/api/auth/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: user.uid }),
  });
  const { token } = await res.json();
  session = {
    token,
    user: { uid: user.uid, name: user.name, email: null, phoneNumber: null, photoUrl: null, createdAt: new Date().toISOString(), authProvider: 'google' },
  };
  setDbSession(token);
  notifyAuthListeners(session.user);
}

export function subscribeToAuthChanges(callback: (user: SessionUser | null) => void): () => void {
  authListeners.add(callback);
  if (TEST_USER) {
    if (session) callback(session.user);
    else if (TEST_USER.late) setTimeout(() => void testSignIn(TEST_USER), 1500);
    else void testSignIn(TEST_USER);
  } else {
    callback(session?.user || null);
  }
  return () => {
    authListeners.delete(callback);
  };
}

/** Signs out on this phone (the session ends on the server too). */
export async function signOut(): Promise<void> {
  const token = session?.token;
  saveSession(null);
  if (token) {
    await fetchApi('/api/auth/sign-out', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }, 10_000).catch(() => {});
  }
  if (Capacitor.isNativePlatform()) await GoogleSignIn.signOut().catch(() => {});
}

/** Public pages on the API host (Google Play needs these as URLs). */
export function apiPageUrl(path: '/privacy' | '/delete-account'): string {
  return `${apiBase()}${path}`;
}

export async function openExternalPage(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) await Browser.open({ url });
  else window.open(url, '_blank', 'noopener');
}

/** Authenticated JSON POST to the Grow Mate API. */
export async function callApi(path: string, body: unknown): Promise<any> {
  // A check may bring its own answers instead of a server.
  const answer = TEST_USER && (window as any).gmTestApi;
  if (answer) return answer(path, body);
  const headers = await getAuthHeaders();
  if (!headers.Authorization) throw new Error('NOT_SIGNED_IN');
  const res = await fetchApi(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }, 60_000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `HTTP_${res.status}`);
  return data;
}

/**
 * Deletes the signed-in user's account and data on the server, then signs out locally.
 * Throws with a user-facing message when the server refuses.
 */
export async function deleteAccountOnServer(): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) throw new Error(serverError('UNAUTHENTICATED'));
  const res = await fetchApi('/api/account', { method: 'DELETE', headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(serverError(body?.error) || serverError('DELETE_FAILED'));
  }
  saveSession(null);
}

// --- Plain saves used by the app (these went through Firestore's HTTP API before) ---
// The profile save changed only these fields (merge); posts, teams and threads were written whole.

export async function syncUserProfileToFirestore(user: {
  id: string;
  uid?: string;
  name: string;
  avatar?: string;
  location?: string;
  bio?: string;
  age?: number;
  streak: number;
  xp: number;
  level: number;
  availability?: string;
}): Promise<void> {
  const uid = user.uid || user.id;
  if (!uid || uid !== currentUid()) return;
  await setDoc(
    doc(db, 'users', uid),
    {
      name: user.name || 'Grow Mate Member',
      location: user.location || 'Toshkent',
      bio: user.bio || '',
      age: user.age || 20,
      streak: user.streak || 0,
      xp: user.xp || 0,
      level: user.level || 1,
      availability: user.availability || '60 daqiqa / kun',
      photoUrl: user.avatar || DEFAULT_PHOTO,
    },
    { merge: true }
  ).catch(() => {});
}

/** True when the server has the post (within 10 s). */
export async function deleteGoalPostFromFirestore(postId: string): Promise<void> {
  await deleteDoc(doc(db, 'goal_posts', postId)).catch(() => {});
}

export async function syncTeamToFirestore(team: any): Promise<void> {
  if (!team?.id) return;
  await setDoc(
    doc(db, 'teams', String(team.id)),
    { id: String(team.id), name: String(team.name || ''), ownerId: String(team.ownerId || ''), payload: JSON.stringify(team), updatedAt: Timestamp.now() }
  ).catch(() => {});
}

export async function deleteTeamFromFirestore(teamId: string): Promise<void> {
  await deleteDoc(doc(db, 'teams', teamId)).catch(() => {});
}

export async function syncThreadMessagesToFirestore(threadId: string, messages: any[]): Promise<void> {
  if (!threadId) return;
  await setDoc(doc(db, 'threads', threadId), { payload: JSON.stringify(messages.slice(-50)), updatedAt: Timestamp.now() }).catch(() => {});
}
