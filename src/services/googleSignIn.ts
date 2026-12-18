/**
 * A Google ID token for our server (server/auth.ts checks it), without Firebase.
 *  - Android: the phone's Google account picker (Credential Manager), in
 *    android/app/src/main/java/uz/growmate/app/GoogleSignInPlugin.java.
 *  - Web (the dev server): Google's own sign-in window (Google Identity Services).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

/** The OAuth "web" client of the Grow Mate Google Cloud project; tokens are issued for it. */
export const GOOGLE_WEB_CLIENT_ID = '987019749815-r8kjmr40j9ca6q52i6t3ddn2615bch2d.apps.googleusercontent.com';

interface NativeGoogle {
  signIn(options: { serverClientId: string }): Promise<{ idToken: string }>;
  signOut(): Promise<void>;
}
const Native = registerPlugin<NativeGoogle>('GoogleSignIn');

function loadGis(): Promise<any> {
  const w = window as any;
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => resolve(w.google);
    s.onerror = () => reject(new Error('Google sign-in script did not load'));
    document.head.appendChild(s);
  });
}

async function webSignIn(): Promise<string> {
  const google = await loadGis();
  return new Promise((resolve, reject) => {
    google.accounts.id.initialize({
      client_id: GOOGLE_WEB_CLIENT_ID,
      callback: (r: { credential?: string }) => (r.credential ? resolve(r.credential) : reject(new Error('cancelled'))),
      cancel_on_tap_outside: true,
    });
    google.accounts.id.prompt((n: any) => {
      if (n.isNotDisplayed?.() || n.isSkippedMoment?.()) reject(new Error('cancelled'));
    });
  });
}

export const GoogleSignIn = {
  async signIn(): Promise<string> {
    if (Capacitor.isNativePlatform()) {
      const { idToken } = await Native.signIn({ serverClientId: GOOGLE_WEB_CLIENT_ID });
      if (!idToken) throw new Error('no id token');
      return idToken;
    }
    return webSignIn();
  },
  async signOut(): Promise<void> {
    if (Capacitor.isNativePlatform()) await Native.signOut();
  },
};
