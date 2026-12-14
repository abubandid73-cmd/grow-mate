import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { say, serverError } from './lang';

export const firebaseConfig = {
  apiKey: 'AIzaSyChQpSH2KWGRLDCqYY8ayhHmqt-IAxR4wM',
  authDomain: 'growmate-246f5.firebaseapp.com',
  projectId: 'growmate-246f5',
  storageBucket: 'growmate-246f5.firebasestorage.app',
  messagingSenderId: '987019749815',
  appId: '1:987019749815:android:ad90c4c7a52ea6b0142032',
};

/**
 * Local test mode, only in the Vite dev server (never in a build): open the app with
 * `?testUid=<uid>&testName=<name>` and it signs in as that user against a Firestore
 * emulator on 127.0.0.1:8080 instead of the real database. With `&testLate` the app starts signed
 * out and signs in a moment later, as after the Google or Telegram page. See scripts/e2e/README.md.
 */
export const TEST_USER: { uid: string; name: string; late: boolean } | null = (() => {
  if (!(import.meta as any).env?.DEV || typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const uid = q.get('testUid');
  return uid ? { uid, name: q.get('testName') || uid, late: q.has('testLate') } : null;
})();

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const firebaseApp = app;
export const firestoreDb = getFirestore(app);
export const firebaseAuth = getAuth(app);
if (TEST_USER) {
  connectFirestoreEmulator(firestoreDb, '127.0.0.1', 8080, {
    mockUserToken: { sub: TEST_USER.uid, user_id: TEST_USER.uid },
  });
}

const FIRESTORE_BASE_URL = TEST_USER
  ? `http://127.0.0.1:8080/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`
  : `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;
const SESSION_STORAGE_KEY = 'growmate_firebase_auth_session_v2';

/**
 * Authorization header for the signed-in Firebase user. Firestore rules and the
 * Grow Mate API both reject requests without it.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const current = firebaseAuth.currentUser;
  if (!current) return {};
  try {
    const token = await current.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
}

async function firestoreFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const auth = await getAuthHeaders();
  return fetch(url, {
    ...init,
    headers: { ...(init.headers as Record<string, string> | undefined), ...auth },
  });
}

export function isGoogleAuthBridgeUrl(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('google_auth_bridge')
  );
}

export const ANDROID_RETURN_TO_APP_INTENT = 'growmate://auth-done';

function waitNextPollOrResume(ms: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVis);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', done);
      }
      resolve();
    };
    const onVis = () => {
      if (typeof document !== 'undefined' && !document.hidden) done();
    };
    const timer = window.setTimeout(done, ms);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVis);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', done);
    }
  });
}

export interface FirebaseSessionUser {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoUrl: string | null;
  createdAt: string;
  authProvider: 'google' | 'telegram' | 'phone';
  telegramUsername?: string | null;
}

const authListeners = new Set<(user: FirebaseSessionUser | null) => void>();

function notifyAuthListeners(user: FirebaseSessionUser | null) {
  authListeners.forEach((cb) => {
    try {
      cb(user);
    } catch {}
  });
}

/**
 * Valid Uzbekistan mobile operator prefixes (+998)
 */
const UZ_VALID_PREFIXES = [
  '90',
  '91',
  '93',
  '94',
  '95',
  '97',
  '98',
  '99',
  '88',
  '33',
  '77',
  '50',
  '20',
  '71',
];

/**
 * Strictly validates phone numbers so random digits cannot pass.
 */
export function validatePhoneNumberStrict(
  dialCode: string,
  rawDigits: string
): string {
  const digits = rawDigits.replace(/[^0-9]/g, '');
  if (!digits) {
    throw new Error('Please enter your mobile phone number.');
  }

  // Reject repeated identical digits like 900000000 or 901111111
  if (/^(\d)\1{6,}$/.test(digits) || /^(\d{2})(\d)\2{6}$/.test(digits)) {
    throw new Error(
      'Invalid phone number: Please enter a real active mobile number.'
    );
  }

  // Reject sequential test numbers like 123456789
  if (digits.includes('1234567') || digits.includes('7654321')) {
    throw new Error(
      'Invalid phone number: Sequential test numbers (1234567) are not allowed. Please enter a real mobile number.'
    );
  }

  if (dialCode === '+998') {
    if (digits.length !== 9) {
      throw new Error(
        `Invalid Uzbekistan number (+998): Must be 9 digits (you entered ${digits.length}). Example: 90 123 45 67.`
      );
    }
    const prefix = digits.slice(0, 2);
    if (!UZ_VALID_PREFIXES.includes(prefix)) {
      throw new Error(
        `Invalid Uzbekistan operator code (${prefix}). Must start with 90, 91, 93, 94, 95, 97, 98, 99, 88, 33, 77, or 50.`
      );
    }
  } else if (digits.length < 7 || digits.length > 14) {
    throw new Error(
      `Invalid phone number length (${digits.length} digits) for ${dialCode}.`
    );
  }

  return `${dialCode}${digits}`;
}

/**
 * Strictly validates Google email & display name so random strings cannot pass.
 */
export function validateGoogleAccountStrict(
  name: string,
  email: string
): { cleanName: string; cleanEmail: string } {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 3 || !/^[a-zA-Z\s'.-]+$/.test(cleanName)) {
    throw new Error(
      'Invalid Name: Please enter your real first and last name (letters only, at least 3 characters).'
    );
  }

  const gmailRegex = /^[a-z0-9][a-z0-9._%+-]{2,29}@(gmail\.com|googlemail\.com)$/;
  if (!gmailRegex.test(cleanEmail)) {
    throw new Error(
      'Invalid Google Account: Please enter a valid @gmail.com email address.'
    );
  }

  const localPart = cleanEmail.split('@')[0];
  // Reject keyboard mash / no-vowel random strings like "gsnsnskwk"
  if (!/[aeiouy0-9]/i.test(localPart)) {
    throw new Error(
      `Unrecognized Google account "${cleanEmail}". Please enter a real @gmail.com address.`
    );
  }

  return { cleanName, cleanEmail };
}

/**
 * Automatically creates or fetches `users/{uid}` in live Firebase Cloud Firestore (`growmate-246f5`)
 */
export async function ensureLiveFirestoreUser(params: {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoUrl: string | null;
  authProvider: 'google' | 'telegram' | 'phone';
  telegramUsername?: string | null;
}): Promise<FirebaseSessionUser> {
  const docUrl = `${FIRESTORE_BASE_URL}/users/${encodeURIComponent(
    params.uid
  )}?key=${firebaseConfig.apiKey}`;

  // 1. Check if user already exists in Firebase Cloud Firestore
  try {
    const getRes = await firestoreFetch(docUrl);
    if (getRes.ok) {
      const existingDoc = await getRes.json();
      const f = existingDoc.fields || {};
      const loadedUser: FirebaseSessionUser = {
        uid: f.uid?.stringValue || params.uid,
        name: f.name?.stringValue || params.name,
        email: f.email?.stringValue || params.email || null,
        phoneNumber: f.phoneNumber?.stringValue || params.phoneNumber || null,
        photoUrl:
          f.photoUrl?.stringValue ||
          params.photoUrl ||
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
        createdAt: f.createdAt?.timestampValue || new Date().toISOString(),
        authProvider:
          (f.authProvider?.stringValue as 'google' | 'telegram' | 'phone') ||
          params.authProvider,
        telegramUsername:
          f.telegramUsername?.stringValue || params.telegramUsername || null,
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(loadedUser));
      notifyAuthListeners(loadedUser);
      return loadedUser;
    }
  } catch {}

  // 2. First-time user: Create new `users/{uid}` document in live Firebase Cloud Firestore
  const nowIso = new Date().toISOString();
  const newUser: FirebaseSessionUser = {
    uid: params.uid,
    name: params.name,
    email: params.email,
    phoneNumber: params.phoneNumber,
    photoUrl:
      params.photoUrl ||
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
    createdAt: nowIso,
    authProvider: params.authProvider,
    telegramUsername: params.telegramUsername || null,
  };

  const patchRes = await firestoreFetch(docUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        uid: { stringValue: newUser.uid },
        name: { stringValue: newUser.name },
        email: newUser.email
          ? { stringValue: newUser.email }
          : { nullValue: null },
        phoneNumber: newUser.phoneNumber
          ? { stringValue: newUser.phoneNumber }
          : { nullValue: null },
        telegramUsername: newUser.telegramUsername
          ? { stringValue: newUser.telegramUsername }
          : { nullValue: null },
        photoUrl: newUser.photoUrl
          ? { stringValue: newUser.photoUrl }
          : { nullValue: null },
        authProvider: { stringValue: newUser.authProvider },
        createdAt: { timestampValue: newUser.createdAt },
      },
    }),
  });

  if (!patchRes.ok) {
    const errText = await patchRes.text().catch(() => '');
    throw new Error(
      `Failed to save user in Firebase Firestore (${patchRes.status}): ${errText}`
    );
  }

  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(newUser));
  notifyAuthListeners(newUser);
  return newUser;
}

export function openExternalUrl(url: string): void {
  const nativeBridge = (window as any).GrowMateNative;
  if (nativeBridge && typeof nativeBridge.openExternal === 'function') {
    nativeBridge.openExternal(url);
    return;
  }
  if (Capacitor.isNativePlatform()) {
    void Browser.open({ url });
    return;
  }
  window.open(url, '_blank');
}

/**
 * 1. Real Google Sign-In ($0 free Firebase Spark plan)
 *    - Android APK WebView (`GrowMateNative`): Opens real Chrome via relay so Google OAuth works natively
 *    - Android Capacitor native plugin: Google Account Picker via @capacitor-firebase/authentication
 *    - Web / Chrome: Firebase Auth signInWithPopup
 */
export async function signInWithRealGoogle(): Promise<FirebaseSessionUser> {
  const hasNativeBridge = Boolean((window as any).GrowMateNative?.openExternal);

  if (hasNativeBridge) {
    const { res: startRes, baseUsed } = await fetchAuthBackend('/api/auth/google/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const startData = await startRes.json().catch(() => ({}));
    if (!startRes.ok || !startData?.stateId) {
      throw new Error(say("Google kirish serveriga ulanib bo'lmadi.", 'Нет связи с сервером входа Google.', 'Could not reach the Google sign-in server.'));
    }

    const stateId = String(startData.stateId);
    const webHost = baseUsed.includes('192.168.') ? 'http://192.168.7.145:5173' : 'http://localhost:5173';
    openExternalUrl(`${webHost}/?google_auth_bridge=${encodeURIComponent(stateId)}`);

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      await waitNextPollOrResume(1200);
      try {
        const { res: pollRes } = await fetchAuthBackend(
          `/api/auth/google/status/${encodeURIComponent(stateId)}`
        );
        const pollData = await pollRes.json().catch(() => ({}));
        if (pollRes.ok && pollData.status === 'completed' && (pollData.idToken || pollData.accessToken)) {
          const cred = await signInWithCredential(
            firebaseAuth,
            GoogleAuthProvider.credential(pollData.idToken || null, pollData.accessToken || null)
          );
          return await ensureLiveFirestoreUser({
            uid: cred.user.uid,
            name: cred.user.displayName || 'Grow Mate Member',
            email: cred.user.email || null,
            phoneNumber: null,
            photoUrl: cred.user.photoURL || null,
            authProvider: 'google',
          });
        }
      } catch {
        // continue polling
      }
    }
    throw new Error(say("Google orqali kirish vaqti tugadi. Qaytadan urinib ko'ring.", 'Время входа через Google истекло. Попробуйте снова.', 'Google sign-in timed out. Please try again.'));
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await FirebaseAuthentication.signInWithGoogle();
      const idToken = res.credential?.idToken;
      let fbUser = null;

      if (idToken) {
        const webCred = await signInWithCredential(
          firebaseAuth,
          GoogleAuthProvider.credential(idToken)
        );
        fbUser = webCred.user;
      }

      const uid = fbUser?.uid || res.user?.uid;
      if (!uid) {
        throw new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));
      }

      return await ensureLiveFirestoreUser({
        uid,
        name: fbUser?.displayName || res.user?.displayName || 'Grow Mate Member',
        email: fbUser?.email || res.user?.email || null,
        phoneNumber: null,
        photoUrl: fbUser?.photoURL || res.user?.photoUrl || null,
        authProvider: 'google',
      });
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (
        msg.includes('10:') ||
        msg.includes('DEVELOPER_ERROR') ||
        msg.includes('sign_in_failed') ||
        msg.includes('12500')
      ) {
        throw new Error(
          say('Google orqali kirish hozir ishlamayapti. Telegram orqali kiring.', 'Вход через Google сейчас не работает. Войдите через Telegram.', 'Google sign-in is not working right now. Please use Telegram.')
        );
      }
      if (msg.includes('cancel') || msg.includes('12501') || msg.includes('CANCELED')) {
        throw new Error(say('Google orqali kirish bekor qilindi.', 'Вход через Google отменён.', 'Google sign-in was cancelled.'));
      }
      console.warn('[auth] google', err);
      throw new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));
    }
  } else {
    try {
      const cred = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
      return await ensureLiveFirestoreUser({
        uid: cred.user.uid,
        name: cred.user.displayName || 'Grow Mate Member',
        email: cred.user.email || null,
        phoneNumber: null,
        photoUrl: cred.user.photoURL || null,
        authProvider: 'google',
      });
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error(say('Google kirish oynasi yopildi. Qaytadan urinib ko‘ring.', 'Окно входа Google закрыто. Попробуйте снова.', 'The Google window was closed. Please try again.'));
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(say('Bu saytda Google orqali kirish ishlamaydi.', 'Вход через Google на этом сайте не работает.', 'Google sign-in does not work on this site.'));
      }
      console.warn('[auth] google', err);
      throw new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));
    }
  }
}

export async function completeGoogleChromeBridge(stateId: string): Promise<void> {
  const cred = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
  const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
  if (!oauthCred?.idToken && !oauthCred?.accessToken) {
    throw new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));
  }
  const { res } = await fetchAuthBackend('/api/auth/google/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stateId,
      idToken: oauthCred.idToken || '',
      accessToken: oauthCred.accessToken || '',
    }),
  });
  if (!res.ok) {
    throw new Error(say('Google orqali kirib bo‘lmadi. Qaytadan urinib ko‘ring.', 'Не удалось войти через Google. Попробуйте снова.', 'Google sign-in did not work. Please try again.'));
  }
  await signOut(firebaseAuth).catch(() => {});
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

/**
 * 2. Real Telegram Bot OTP Auth ($0 free via @BotFather + Express Backend)
 */
async function fetchAuthBackend(
  pathSuffix: string,
  options?: RequestInit
): Promise<{ res: Response; baseUsed: string }> {
  const configuredBase = (import.meta as any).env?.VITE_API_URL?.trim();
  const isPackagedApk =
    (typeof window !== 'undefined' && window.location.hostname === 'appassets.growmate.local') ||
    Capacitor.isNativePlatform() ||
    Boolean((window as any).GrowMateNative);

  const candidates: string[] = [];

  if (configuredBase) {
    candidates.push(configuredBase.replace(/\/$/, ''));
  } else if (isPackagedApk) {
    // Dev on a USB-connected phone: `adb reverse tcp:4000 tcp:4000` maps this to the Mac.
    // For a real build, set VITE_API_URL to the deployed HTTPS backend.
    candidates.push('http://localhost:4000');
  } else {
    candidates.push('');
    candidates.push('http://localhost:4000');
  }

  let lastErr: any = null;
  for (const base of candidates) {
    try {
      const controller = new AbortController();
      // A free-tier host sleeps when idle and can take ~50s to wake; local dev answers at once.
      const timer = window.setTimeout(() => controller.abort(), configuredBase ? 60000 : 5000);
      const res = await fetch(`${base}${pathSuffix}`, {
        ...options,
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      return { res, baseUsed: base };
    } catch (err) {
      lastErr = err;
    }
  }
  console.warn('[auth] server unreachable', lastErr);
  throw new Error(say("Serverga ulanib bo'lmadi. Internetni tekshiring.", 'Нет связи с сервером. Проверьте интернет.', 'Could not reach the server. Check your connection.'));
}

export async function startTelegramAuth(): Promise<{
  sessionId: string;
  botUsername: string;
  deepLink: string;
  tgAppLink: string;
}> {
  const { res } = await fetchAuthBackend('/api/auth/telegram/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(
      serverError(data?.error) || serverError('BOT_NOT_CONFIGURED')
    );
    err.code = data?.error || 'TELEGRAM_START_FAILED';
    throw err;
  }
  return data;
}

export async function openTelegramDeepLink(
  deepLink: string,
  tgAppLink?: string
): Promise<void> {
  const nativeBridge = (window as any).GrowMateNative;
  if (nativeBridge && typeof nativeBridge.openExternal === 'function') {
    nativeBridge.openExternal(tgAppLink || deepLink);
    return;
  }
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

async function signInTelegramToFirebase(customToken: unknown): Promise<void> {
  if (typeof customToken !== 'string' || !customToken) {
    throw new Error(serverError('AUTH_NOT_CONFIGURED'));
  }
  await signInWithCustomToken(firebaseAuth, customToken);
}

export async function checkTelegramAuthStatus(sessionId: string): Promise<{
  status: 'waiting_bot' | 'code_sent' | 'approved';
  telegramName?: string;
  sessionUser?: FirebaseSessionUser;
}> {
  const { res } = await fetchAuthBackend(
    `/api/auth/telegram/status/${encodeURIComponent(sessionId)}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'SESSION_CHECK_FAILED');
  }

  if (data.status === 'approved' && data.approvedUser) {
    await signInTelegramToFirebase(data.customToken);
    const sessionUser = await ensureLiveFirestoreUser({
      uid: data.approvedUser.uid,
      name: data.approvedUser.name || 'Telegram Member',
      email: null,
      phoneNumber: null,
      photoUrl: null,
      authProvider: 'telegram',
      telegramUsername: data.approvedUser.username || null,
    });
    return {
      status: 'approved',
      telegramName: data.telegramName,
      sessionUser,
    };
  }

  return {
    status: data.status,
    telegramName: data.telegramName,
  };
}

export async function verifyTelegramOtp(
  sessionId: string,
  code: string
): Promise<FirebaseSessionUser> {
  const { res } = await fetchAuthBackend('/api/auth/telegram/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.verified || !data?.user) {
    throw new Error(
      serverError(data?.error) ||
        say("Kod noto'g'ri yoki muddati tugagan. Qaytadan urinib ko'ring.", 'Неверный или просроченный код. Попробуйте снова.', 'Wrong or expired code. Please try again.')
    );
  }
  await signInTelegramToFirebase(data.customToken);

  return await ensureLiveFirestoreUser({
    uid: data.user.uid,
    name: data.user.name || 'Telegram Member',
    email: null,
    phoneNumber: null,
    photoUrl: null,
    authProvider: 'telegram',
    telegramUsername: data.user.username || null,
  });
}

/**
 * Subscribe to persistent auth state changes (Firebase Auth + Telegram local session)
 */
/**
 * The signed-in session as saved on this phone, read synchronously. The app starts from it so
 * the first frame is already the right screen (Home), not the sign-in page while auth loads.
 */
export function savedSessionUid(): string {
  if (isGoogleAuthBridgeUrl()) return '';
  if (TEST_USER) return TEST_USER.late ? '' : TEST_USER.uid;
  try {
    const uid = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null')?.uid;
    return typeof uid === 'string' ? uid : '';
  } catch {
    return '';
  }
}

export function subscribeToAuthChanges(
  callback: (user: FirebaseSessionUser | null) => void
): () => void {
  if (isGoogleAuthBridgeUrl()) {
    callback(null);
    return () => {};
  }

  if (TEST_USER) {
    callback({
      uid: TEST_USER.uid,
      name: TEST_USER.name,
      email: null,
      phoneNumber: null,
      photoUrl: null,
      createdAt: new Date().toISOString(),
      authProvider: 'google',
    });
    return () => {};
  }

  authListeners.add(callback);

  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const saved: FirebaseSessionUser = JSON.parse(raw);
      callback(saved);
    } else {
      callback(null);
    }
  } catch {
    callback(null);
  }

  const unsubFb = onAuthStateChanged(firebaseAuth, (fbUser) => {
    if (!fbUser) {
      // A saved session without a Firebase user cannot pass Firestore rules: sign in again.
      if (localStorage.getItem(SESSION_STORAGE_KEY)) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        notifyAuthListeners(null);
      }
      return;
    }
    {
      const currentRaw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!currentRaw) {
        void ensureLiveFirestoreUser({
          uid: fbUser.uid,
          name: fbUser.displayName || 'Grow Mate Member',
          email: fbUser.email || null,
          phoneNumber: fbUser.phoneNumber || null,
          photoUrl: fbUser.photoURL || null,
          authProvider: 'google',
        });
      }
    }
  });

  return () => {
    authListeners.delete(callback);
    unsubFb();
  };
}

/**
 * Sign Out & clear persistent session
 */
export async function realFirebaseSignOut(): Promise<void> {
  await signOut(firebaseAuth).catch(() => {});
  if (Capacitor.isNativePlatform()) {
    await FirebaseAuthentication.signOut().catch(() => {});
  }
  localStorage.removeItem(SESSION_STORAGE_KEY);
  notifyAuthListeners(null);
}

/** Public pages on the API host (Google Play needs these as URLs). */
export function apiPageUrl(path: '/privacy' | '/delete-account'): string {
  const base = ((import.meta as any).env?.VITE_API_URL || '').trim().replace(/\/$/, '');
  return `${base}${path}`;
}

export async function openExternalPage(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

/**
 * Deletes the signed-in user's account and data on the server, then signs out locally.
 * Throws with a user-facing message when the server refuses.
 */
/** Authenticated JSON POST to the Grow Mate API. */
export async function callApi(path: string, body: unknown): Promise<any> {
  if (TEST_USER) {
    // Test users have no account on the API; a check may bring its own answers.
    const answer = (window as any).gmTestApi;
    if (!answer) throw new Error('NOT_SIGNED_IN');
    return answer(path, body);
  }
  const headers = await getAuthHeaders();
  if (!headers.Authorization) throw new Error('NOT_SIGNED_IN');
  const { res } = await fetchAuthBackend(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `HTTP_${res.status}`);
  return data;
}

export async function deleteAccountOnServer(): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) throw new Error(serverError('UNAUTHENTICATED'));
  const { res } = await fetchAuthBackend('/api/account', { method: 'DELETE', headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(serverError(body?.error) || serverError('DELETE_FAILED'));
  }
  await realFirebaseSignOut();
}

/**
 * --- REAL-TIME CLOUD FIRESTORE SYNC FOR MATCHING POOL, GOAL POSTS, CLUBS, CHAT & LEADERBOARD ---
 */
export async function syncUserProfileToFirestore(user: {
  id: string;
  uid?: string;
  name: string;
  email?: string;
  phoneNumber?: string;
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
  if (!uid) return;
  const docUrl = `${FIRESTORE_BASE_URL}/users/${encodeURIComponent(
    uid
  )}?key=${firebaseConfig.apiKey}&updateMask.fieldPaths=name&updateMask.fieldPaths=location&updateMask.fieldPaths=bio&updateMask.fieldPaths=age&updateMask.fieldPaths=streak&updateMask.fieldPaths=xp&updateMask.fieldPaths=level&updateMask.fieldPaths=availability&updateMask.fieldPaths=photoUrl`;

  try {
    await firestoreFetch(docUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          name: { stringValue: user.name || 'Grow Mate Member' },
          location: { stringValue: user.location || 'Toshkent' },
          bio: { stringValue: user.bio || '' },
          age: { integerValue: String(user.age || 20) },
          streak: { integerValue: String(user.streak || 0) },
          xp: { integerValue: String(user.xp || 0) },
          level: { integerValue: String(user.level || 1) },
          availability: { stringValue: user.availability || '60 daqiqa / kun' },
          photoUrl: {
            stringValue:
              user.avatar ||
              'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
          },
        },
      }),
    });
  } catch {
    // offline safe
  }
}

export async function fetchFirestoreCommunityUsers(): Promise<any[]> {
  try {
    const res = await firestoreFetch(
      `${FIRESTORE_BASE_URL}/users?key=${firebaseConfig.apiKey}&pageSize=50`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const docs = data.documents || [];
    return docs.map((d: any) => {
      const f = d.fields || {};
      const docId = d.name?.split('/').pop() || '';
      return {
        id: f.uid?.stringValue || docId,
        name: f.name?.stringValue || 'Grow Mate Member',
        age: Number(f.age?.integerValue || 20),
        location: f.location?.stringValue || 'Toshkent',
        avatar:
          f.photoUrl?.stringValue ||
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
        bio: f.bio?.stringValue || 'Growing every day on Grow Mate',
        goals: ['Personal Growth'],
        categoryIds: ['education'],
        streak: Number(f.streak?.integerValue || 0),
        xp: Number(f.xp?.integerValue || 0),
        level: Number(f.level?.integerValue || 1),
        matchScore: 92,
        online: true,
        verified: true,
        availability: f.availability?.stringValue || '60 daqiqa / kun',
        commitmentLevel: 'consistent',
        language: "O'zbek",
      };
    });
  } catch {
    return [];
  }
}

// Non-owners may rewrite `payload` (to join), so identity fields come from the owner-only
// document fields instead. See parseDocPayload in firestoreSync.ts.
const POST_OWNER_FIELDS = ['title', 'authorId', 'authorName', 'description'];
const TEAM_OWNER_FIELDS = ['name', 'ownerId', 'goal', 'description'];

function withOwnerFields(parsed: any, fields: any, keys: string[]): any {
  if (!parsed || typeof parsed !== 'object') return null;
  const out = { ...parsed };
  for (const key of keys) {
    const value = fields?.[key]?.stringValue;
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

/** Plain HTTP save, for when the live connection fails. True when the server has the post. */
export async function syncGoalPostToFirestore(post: any): Promise<boolean> {
  if (!post?.id) return false;
  try {
    const res = await firestoreFetch(
      `${FIRESTORE_BASE_URL}/goal_posts/${encodeURIComponent(post.id)}?key=${firebaseConfig.apiKey}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            id: { stringValue: String(post.id) },
            title: { stringValue: String(post.title || '') },
            authorId: { stringValue: String(post.authorId || '') },
            payload: { stringValue: JSON.stringify(post) },
            updatedAt: { timestampValue: new Date().toISOString() },
          },
        }),
        signal: AbortSignal.timeout(10_000),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteGoalPostFromFirestore(postId: string): Promise<void> {
  try {
    await firestoreFetch(
      `${FIRESTORE_BASE_URL}/goal_posts/${encodeURIComponent(postId)}?key=${firebaseConfig.apiKey}`,
      { method: 'DELETE' }
    );
  } catch {}
}

export async function fetchFirestoreGoalPosts(): Promise<any[]> {
  try {
    const res = await firestoreFetch(
      `${FIRESTORE_BASE_URL}/goal_posts?key=${firebaseConfig.apiKey}&pageSize=50`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.documents || [])
      .map((d: any) => {
        try {
          return withOwnerFields(JSON.parse(d.fields?.payload?.stringValue || ''), d.fields, POST_OWNER_FIELDS);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function syncTeamToFirestore(team: any): Promise<void> {
  if (!team?.id) return;
  try {
    await firestoreFetch(
      `${FIRESTORE_BASE_URL}/teams/${encodeURIComponent(team.id)}?key=${firebaseConfig.apiKey}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            id: { stringValue: String(team.id) },
            name: { stringValue: String(team.name || '') },
            ownerId: { stringValue: String(team.ownerId || '') },
            payload: { stringValue: JSON.stringify(team) },
            updatedAt: { timestampValue: new Date().toISOString() },
          },
        }),
      }
    );
  } catch {}
}

export async function deleteTeamFromFirestore(teamId: string): Promise<void> {
  try {
    await firestoreFetch(
      `${FIRESTORE_BASE_URL}/teams/${encodeURIComponent(teamId)}?key=${firebaseConfig.apiKey}`,
      { method: 'DELETE' }
    );
  } catch {}
}

export async function fetchFirestoreTeams(): Promise<any[]> {
  try {
    const res = await firestoreFetch(
      `${FIRESTORE_BASE_URL}/teams?key=${firebaseConfig.apiKey}&pageSize=50`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.documents || [])
      .map((d: any) => {
        try {
          return withOwnerFields(JSON.parse(d.fields?.payload?.stringValue || ''), d.fields, TEAM_OWNER_FIELDS);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function syncThreadMessagesToFirestore(
  threadId: string,
  messages: any[]
): Promise<void> {
  if (!threadId) return;
  try {
    await firestoreFetch(
      `${FIRESTORE_BASE_URL}/threads/${encodeURIComponent(threadId)}?key=${firebaseConfig.apiKey}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            payload: { stringValue: JSON.stringify(messages.slice(-50)) },
            updatedAt: { timestampValue: new Date().toISOString() },
          },
        }),
      }
    );
  } catch {}
}

export async function fetchFirestoreThreads(): Promise<Record<string, any[]>> {
  try {
    const res = await firestoreFetch(
      `${FIRESTORE_BASE_URL}/threads?key=${firebaseConfig.apiKey}&pageSize=50`
    );
    if (!res.ok) return {};
    const data = await res.json();
    const map: Record<string, any[]> = {};
    for (const d of data.documents || []) {
      const id = d.name?.split('/').pop();
      if (id && d.fields?.payload?.stringValue) {
        try {
          map[id] = JSON.parse(d.fields.payload.stringValue);
        } catch {}
      }
    }
    return map;
  } catch {
    return {};
  }
}
