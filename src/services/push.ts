import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { callApi, firestoreDb } from './firebase';

/**
 * Push notifications (FCM) on the phone. The device token is stored privately under
 * `users/{uid}/devices/{token}`; the server pushes to it after checking each event
 * (see server/push.ts).
 */

let currentToken = '';
let currentUid = '';
let listenersAdded = false;

export type PushScreen = 'matches' | 'chat' | 'home';

/** `thread` is the chat to open: the sender's uid (1:1) or a group room id. */
export async function enablePush(uid: string, onOpen: (screen: PushScreen, thread?: string) => void): Promise<void> {
  if (!Capacitor.isNativePlatform() || !uid) return;
  currentUid = uid;

  if (!listenersAdded) {
    listenersAdded = true;
    await PushNotifications.addListener('registration', async ({ value }) => {
      currentToken = value;
      if (!currentUid) return;
      await setDoc(doc(firestoreDb, 'users', currentUid, 'devices', value), {
        token: value,
        platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'android',
        updatedAt: new Date().toISOString(),
      }).catch((err) => console.warn('[push] could not save token', err));
    });
    await PushNotifications.addListener('registrationError', (err) => {
      console.warn('[push] registration failed', err);
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const screen = notification.data?.screen;
      const thread = typeof notification.data?.thread === 'string' ? notification.data.thread : undefined;
      if (screen === 'matches' || screen === 'chat' || screen === 'home') onOpen(screen, thread);
    });
  }

  let perm = await PushNotifications.checkPermissions();
  if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
    perm = await PushNotifications.requestPermissions();
  }
  if (perm.receive !== 'granted') return;

  await PushNotifications.createChannel({
    id: 'default',
    name: 'Grow Mate',
    description: 'Sherik so‘rovlari, check-in va xabarlar',
    importance: 4,
    visibility: 1,
  }).catch(() => {});
  await PushNotifications.register();
}

/** Forget this device for the signed-in user (logout / account deletion). */
export async function disablePush(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const uid = currentUid;
  const token = currentToken;
  currentUid = '';
  if (uid && token) {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'devices', token)).catch(() => {});
  }
  await PushNotifications.unregister().catch(() => {});
}

/** Ask the server to push this event to the other person. Best effort; never throws. */
export function notifyPartner(
  kind: 'request' | 'accepted' | 'checkin' | 'message',
  otherUid: string,
  extra: { date?: string; messageId?: string } = {}
): void {
  if (!otherUid) return;
  callApi('/api/notify', { kind, otherUid, ...extra }).catch(() => {});
}

/** Ask the server to push a partner-group message to the other members. Best effort. */
export function notifyGroup(roomId: string, messageId: string): void {
  if (!roomId.startsWith('grp__') || !messageId) return;
  callApi('/api/notify', { kind: 'group', roomId, messageId }).catch(() => {});
}
