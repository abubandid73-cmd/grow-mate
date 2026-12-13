import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { firestoreDb } from './firebase';
import { parseInviteCode } from './inviteCode';

/**
 * Invite links: `https://growmate.website/i/?c=<code>`. `invites/{code}` says whose link it is.
 * Opening one never makes two people partners: it lets the friend send a normal partner
 * request, which the owner of the link still has to accept. So a link may be posted in public.
 */

const PENDING_KEY = 'growmate_pending_invite';

/** This account's code, made on first use and kept on the phone. */
export async function myInviteCode(uid: string, makeCode: () => string): Promise<string> {
  const key = `growmate_invite_code_${uid}`;
  const saved = localStorage.getItem(key);
  if (saved) return saved;
  const code = makeCode();
  const write = setDoc(doc(firestoreDb, 'invites', code), { uid, createdAt: new Date().toISOString() });
  // Offline, Firestore would wait for the network without ever failing.
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 10_000));
  try {
    await Promise.race([write, timeout]);
  } catch (err) {
    // The write may still be queued: do not leave a code nobody knows.
    write.then(() => deleteDoc(doc(firestoreDb, 'invites', code))).catch(() => {});
    throw err;
  }
  localStorage.setItem(key, code);
  return code;
}

/** Whose link this is; null when there is no such code. Throws when offline. */
export async function inviteOwner(code: string): Promise<string | null> {
  const snap = await getDoc(doc(firestoreDb, 'invites', code));
  const uid = snap.exists() ? snap.data().uid : null;
  return typeof uid === 'string' && uid ? uid : null;
}

/** An opened link waits here through sign-in and the goal quiz. */
export const pendingInvite = {
  get: (): string => parseInviteCode(localStorage.getItem(PENDING_KEY) || ''),
  set: (code: string) => localStorage.setItem(PENDING_KEY, code),
  clear: () => localStorage.removeItem(PENDING_KEY),
};

/** Calls back with the code of every invite link that opens the app, also the one that started it. */
export function listenForInviteLinks(onCode: (code: string) => void): () => void {
  const take = (url?: string) => {
    const code = /^(growmate:\/\/invite\/|https:\/\/growmate\.website\/i\/)/i.test(url || '') ? parseInviteCode(url!) : '';
    if (code) onCode(code);
  };
  if (!Capacitor.isNativePlatform()) {
    if ((import.meta as any).env?.DEV) take(new URLSearchParams(window.location.search).get('testInvite') || '');
    return () => {};
  }
  CapApp.getLaunchUrl().then((r) => take(r?.url)).catch(() => {});
  const sub = CapApp.addListener('appUrlOpen', ({ url }) => take(url));
  return () => {
    sub.then((h) => h.remove());
  };
}
