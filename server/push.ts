import { Express, Response } from 'express';
import { Firestore, getStore } from './store';
import { AuthedRequest, requireAuth } from './auth';
import { rateLimit } from './rateLimit';

/**
 * Notifications. The app calls POST /api/notify right after it writes something the partner should
 * hear about. The server never trusts the request body: it re-reads the event from the database and only
 * then leaves a notification in the other person's inbox (pushToUser). Each event is sent at most once (`push_log`).
 */

const notifyLimiter = rateLimit({ name: 'notify', windowMs: 10 * 60 * 1000, max: 120 });

export type NotifyKind = 'request' | 'accepted' | 'checkin' | 'message';

export function pairRequestId(a: string, b: string): string {
  const [x, y] = [a, b].sort();
  return `req__${x}__${y}`;
}

export function dmRoomId(a: string, b: string): string {
  const [x, y] = [a, b].sort();
  return `dm__${x}__${y}`;
}

export interface PushContent {
  title: string;
  body: string;
  /** App screen to open when the notification is tapped. */
  screen: 'matches' | 'chat' | 'home' | 'checkin';
  /** Chat to open on tap: the sender's uid for a 1:1 chat, or a group room id. */
  thread?: string;
}

export type Lang = 'uz' | 'ru' | 'en';
export const toLang = (lang: unknown): Lang => (lang === 'ru' || lang === 'en' ? lang : 'uz');

/** What to push before it is known which languages the other person's phones use. */
export interface EventContent extends Pick<PushContent, 'screen' | 'thread'> {
  text: Record<Lang, { title: string; body: string }>;
}

/** A person's own words are the same in every language. */
const asWritten = (title: string, body: string): EventContent['text'] => ({
  uz: { title, body },
  ru: { title, body },
  en: { title, body },
});

function preview(text: string): string {
  return text.length > 120 ? `${text.slice(0, 117)}…` : text;
}

/** Checks the event in Firestore and returns what to push, or a reason it is refused. */
export async function resolveEvent(
  db: Firestore,
  me: string,
  kind: NotifyKind,
  otherUid: string,
  extra: { date?: string; messageId?: string }
): Promise<{ content: EventContent; dedupeKey: string } | { error: string }> {
  if (!otherUid || otherUid === me) return { error: 'BAD_TARGET' };
  const myProfile = await db.doc(`users/${me}`).get();
  const myName = String(myProfile.get('name') || 'Grow Mate').split(' ')[0];
  const reqId = pairRequestId(me, otherUid);
  const req = await db.doc(`connection_requests/${reqId}`).get();
  const r = req.data() || {};

  if (kind === 'request') {
    if (r.status !== 'pending' || r.fromUid !== me || r.toUid !== otherUid) return { error: 'NO_SUCH_REQUEST' };
    return {
      content: {
        text: {
          uz: { title: '📩 Yangi sheriklik so‘rovi', body: `${myName} sizga sheriklik so‘rovi yubordi.` },
          ru: { title: '📩 Новый запрос на партнёрство', body: `${myName} предлагает вам стать партнёрами.` },
          en: { title: '📩 New partner request', body: `${myName} sent you a partner request.` },
        },
        screen: 'matches',
      },
      dedupeKey: `request:${reqId}:${r.updatedAt || r.createdAt || ''}`,
    };
  }

  // Everything else happens between accepted partners only.
  if (r.status !== 'accepted') return { error: 'NOT_PARTNERS' };

  if (kind === 'accepted') {
    if (r.toUid !== me || r.fromUid !== otherUid) return { error: 'NOT_ACCEPTED_BY_YOU' };
    return {
      content: {
        text: {
          uz: { title: '🤝 So‘rov qabul qilindi', body: `${myName} so‘rovingizni qabul qildi. Endi siz sheriklarsiz!` },
          ru: { title: '🤝 Запрос принят', body: `Вы с ${myName} теперь партнёры!` },
          en: { title: '🤝 Request accepted', body: `${myName} accepted your request. You're partners now!` },
        },
        screen: 'chat',
        thread: me,
      },
      dedupeKey: `accepted:${reqId}:${r.updatedAt || ''}`,
    };
  }

  if (kind === 'checkin') {
    const date = String(extra.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'BAD_DATE' };
    const checkIn = await db.doc(`users/${me}/checkins/${date}`).get();
    if (!checkIn.exists) return { error: 'NO_SUCH_CHECKIN' };
    return {
      content: {
        text: {
          uz: { title: '✅ Sherigingiz check-in qildi', body: `${myName} bugungi check-in'ni yubordi. Tasdiqlang!` },
          ru: { title: '✅ Чек-ин партнёра', body: `Новый чек-ин: ${myName}. Подтвердите его!` },
          en: { title: '✅ Your partner checked in', body: `${myName} sent today's check-in. Confirm it!` },
        },
        screen: 'chat',
        thread: me,
      },
      dedupeKey: `checkin:${me}:${date}`,
    };
  }

  if (kind === 'message') {
    const messageId = String(extra.messageId || '');
    if (!messageId || messageId.includes('/')) return { error: 'BAD_MESSAGE' };
    const room = dmRoomId(me, otherUid);
    const msg = await db.doc(`chat_rooms/${room}/messages/${messageId}`).get();
    if (!msg.exists || msg.get('authorId') !== me) return { error: 'NO_SUCH_MESSAGE' };
    const text = String(msg.get('text') || '');
    return {
      content: { text: asWritten(myName, preview(text)), screen: 'chat', thread: me },
      dedupeKey: `message:${room}:${messageId}`,
    };
  }

  return { error: 'BAD_KIND' };
}

/**
 * A message in a partner group (`grp__*`): checked like a 1:1 message, then pushed to every
 * other member of the room.
 */
export async function resolveGroupMessage(
  db: Firestore,
  me: string,
  roomId: string,
  messageId: string
): Promise<{ content: EventContent; dedupeKey: string; to: string[] } | { error: string }> {
  if (!/^grp__[A-Za-z0-9]+$/.test(roomId)) return { error: 'BAD_ROOM' };
  if (!messageId || messageId.includes('/')) return { error: 'BAD_MESSAGE' };
  const room = await db.doc(`chat_rooms/${roomId}`).get();
  const memberIds: string[] = Array.isArray(room.get('memberIds')) ? room.get('memberIds') : [];
  if (!room.exists || !memberIds.includes(me)) return { error: 'NOT_A_MEMBER' };
  const msg = await db.doc(`chat_rooms/${roomId}/messages/${messageId}`).get();
  if (!msg.exists || msg.get('authorId') !== me) return { error: 'NO_SUCH_MESSAGE' };
  const myProfile = await db.doc(`users/${me}`).get();
  const myName = String(myProfile.get('name') || 'Grow Mate').split(' ')[0];
  const groupName = String(room.get('name') || 'Grow Mate');
  return {
    content: { text: asWritten(groupName, preview(`${myName}: ${String(msg.get('text') || '')}`)), screen: 'chat', thread: roomId },
    dedupeKey: `group:${roomId}:${messageId}`,
    to: memberIds.filter((id) => id !== me),
  };
}

/** Notifications wait in `users/{uid}/inbox` for this long; a phone that has not asked by then misses them. */
const INBOX_KEEP_MS = 3 * 24 * 3600_000;

/**
 * Leaves a notification for every phone of `uid`. There is no Google push (FCM) any more: each phone asks
 * the server for new ones every ~15 minutes (GET /api/inbox, see android InboxWorker.java) and shows them in its own language.
 */
export async function pushToUser(db: Firestore, uid: string, { text, screen, thread }: EventContent): Promise<number> {
  await db.collection(`users/${uid}/inbox`).add({
    text,
    screen,
    ...(thread ? { thread } : {}),
    at: Date.now(),
    createdAt: new Date().toISOString(),
  });
  return 1;
}

export interface InboxItem {
  id: string;
  title: string;
  body: string;
  screen: PushContent['screen'];
  thread?: string;
  at: number;
}

/** Notifications newer than `after` (ms), oldest first, in the phone's language. */
export async function readInbox(db: Firestore, uid: string, after: number, lang: Lang): Promise<InboxItem[]> {
  const snap = await db.collection(`users/${uid}/inbox`).where('at', '>', after).orderBy('at').limit(20).get();
  return snap.docs.map((d) => {
    const text = (d.get('text') || {}) as EventContent['text'];
    const t = text[lang] || text.uz || { title: 'Grow Mate', body: '' };
    return { id: d.id, title: t.title, body: t.body, screen: d.get('screen') || 'home', ...(d.get('thread') ? { thread: d.get('thread') } : {}), at: Number(d.get('at')) };
  });
}

/** Removes notifications nobody fetched in time. */
export async function pruneInboxes(db: Firestore, now = Date.now()): Promise<number> {
  const old = await db.collectionGroup('inbox').where('at', '<', now - INBOX_KEEP_MS).get();
  const batch = db.batch();
  old.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  return old.size;
}

const inboxLimiter = rateLimit({ name: 'inbox', windowMs: 10 * 60 * 1000, max: 120 });

export function registerPushRoutes(app: Express) {
  // The phone's background check (and the app on start): what arrived since `after`.
  app.get('/api/inbox', inboxLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    const after = Number(req.query.after) || 0;
    try {
      return res.json({ items: await readInbox(getStore(), req.user!.uid, after, toLang(req.query.lang)), now: Date.now() });
    } catch (err) {
      console.error('[inbox] read failed:', err);
      return res.status(500).json({ error: 'INBOX_FAILED' });
    }
  });
  setInterval(() => pruneInboxes(getStore()).catch((err) => console.warn('[inbox] prune failed', err)), 3600_000).unref();

  app.post('/api/notify', notifyLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    const me = req.user!.uid;
    const { kind, otherUid, date, messageId, roomId } = req.body || {};
    const db = getStore();
    try {
      if (kind === 'group') {
        const event = await resolveGroupMessage(db, me, String(roomId || ''), String(messageId || ''));
        if ('error' in event) return res.status(400).json({ error: event.error });
        try {
          await db.doc(`push_log/${event.dedupeKey}`).create({ sentAt: new Date().toISOString(), by: me, to: roomId, kind });
        } catch {
          return res.json({ sent: 0, duplicate: true });
        }
        const counts = await Promise.all(event.to.map((uid) => pushToUser(db, uid, event.content)));
        return res.json({ sent: counts.reduce((a, b) => a + b, 0) });
      }
      const event = await resolveEvent(db, me, kind, String(otherUid || ''), { date, messageId });
      if ('error' in event) return res.status(400).json({ error: event.error });
      // Firestore ids cannot hold '/', and create() fails if this event was already pushed.
      const logRef = db.doc(`push_log/${event.dedupeKey.replace(/\//g, '_').slice(0, 1400)}`);
      try {
        await logRef.create({ sentAt: new Date().toISOString(), by: me, to: otherUid, kind });
      } catch {
        return res.json({ sent: 0, duplicate: true });
      }
      const sent = await pushToUser(db, String(otherUid), event.content);
      return res.json({ sent });
    } catch (err) {
      console.error('[push] notify failed:', err);
      return res.status(500).json({ error: 'PUSH_FAILED' });
    }
  });
}
