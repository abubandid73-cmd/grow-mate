import { Express, Response } from 'express';
import { getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
import { AuthedRequest, getAdminApp, requireAuth } from './firebaseAdmin';
import { rateLimit } from './rateLimit';
import { deleteAnalytics } from './analytics';

const deleteLimiter = rateLimit({ name: 'account_delete', windowMs: 60 * 60 * 1000, max: 5 });

/**
 * Deletes everything Grow Mate stores about one user (Google Play account-deletion policy):
 *  - users/{uid} with its check-ins and proofs
 *  - their invite links, who invited them and whom they invited,
 *    partner requests, their own goal posts and teams
 *  - 1:1 chat rooms they are in, and their messages in group rooms
 *  - their name, comments, likes and join requests inside other people's posts and teams
 *  - their usage events (server/analytics.ts)
 *  - finally the Firebase Auth user
 * Reports they filed or that name them are kept for safety review (see the privacy policy).
 */
export async function deleteUserData(db: Firestore, uid: string): Promise<void> {
  await db.recursiveDelete(db.doc(`users/${uid}`));
  await deleteAnalytics(db, uid);

  const invites = await db.collection('invites').where('uid', '==', uid).get();
  await Promise.all(invites.docs.map((d) => d.ref.delete()));
  // The person who invited them keeps the count, which names nobody.
  const invited = await db.collection('referrals').where('inviterUid', '==', uid).get();
  await Promise.all([db.doc(`referrals/${uid}`), db.doc(`referral_status/${uid}`), db.doc(`ai_usage/${uid}`), ...invited.docs.map((d) => d.ref)].map((ref) => ref.delete()));

  const requests = await Promise.all([
    db.collection('connection_requests').where('fromUid', '==', uid).get(),
    db.collection('connection_requests').where('toUid', '==', uid).get(),
  ]);
  for (const snap of requests) {
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }

  const [ownPosts, ownTeams] = await Promise.all([
    db.collection('goal_posts').where('authorId', '==', uid).get(),
    db.collection('teams').where('ownerId', '==', uid).get(),
  ]);
  for (const d of ownPosts.docs) {
    await db.recursiveDelete(db.doc(`chat_rooms/${d.data().groupThreadId || `post_group__${d.id}`}`));
    await d.ref.delete();
  }
  await Promise.all(ownTeams.docs.map((d) => d.ref.delete()));

  // Chat rooms: room documents may be missing while their messages exist, so list references.
  const rooms = await db.collection('chat_rooms').listDocuments();
  for (const room of rooms) {
    const parts = room.id.split('__');
    if (parts[0] === 'dm' && (parts[1] === uid || parts[2] === uid)) {
      await db.recursiveDelete(room);
      await db.recursiveDelete(db.doc(`threads/${room.id}`));
      continue;
    }
    const mine = await room.collection('messages').where('authorId', '==', uid).get();
    const signed = await room.collection('messages').where('systemBy', '==', uid).get();
    await Promise.all([...mine.docs, ...signed.docs].map((d) => d.ref.delete()));
  }

  // Their traces inside other people's posts and teams.
  // Likes and comments are not indexed by user, so every post is checked (fine at this scale).
  const [allPosts, joinedTeams] = await Promise.all([
    db.collection('goal_posts').get(),
    db.collection('teams').where('memberIds', 'array-contains', uid).get(),
  ]);
  for (const { ref } of allPosts.docs) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return;
      const cleaned = scrubPost(snap.data() || {}, uid);
      if (cleaned) tx.update(ref, cleaned);
    });
  }
  for (const d of joinedTeams.docs) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(d.ref);
      if (!snap.exists) return;
      const cleaned = scrubTeam(snap.data() || {}, uid);
      if (cleaned) tx.update(d.ref, cleaned);
    });
  }

  await getAuth(getAdminApp()!).deleteUser(uid).catch((err) => {
    if (err?.code !== 'auth/user-not-found') throw err;
  });
}

type Data = Record<string, any>;

function without<T>(list: unknown, keep: (item: T) => boolean): T[] | undefined {
  return Array.isArray(list) ? (list as T[]).filter(keep) : undefined;
}

/** Returns the fields to update, or null when the post holds nothing about the user. */
export function scrubPost(data: Data, uid: string): Data | null {
  const scrub = (src: Data): Data => {
    const out: Data = {};
    const memberIds = without<string>(src.memberIds, (id) => id !== uid);
    const members = without<Data>(src.members, (m) => m?.id !== uid);
    const pendingRequests = without<Data>(src.pendingRequests, (r) => r?.userId !== uid);
    const likedByIds = without<string>(src.likedByIds, (id) => id !== uid);
    const comments = without<Data>(src.comments, (c) => c?.authorId !== uid);
    if (memberIds) out.memberIds = memberIds;
    if (members) out.members = members;
    if (pendingRequests) out.pendingRequests = pendingRequests;
    if (likedByIds) out.likedByIds = likedByIds;
    if (comments) out.comments = comments;
    return out;
  };
  return applyScrub(data, scrub);
}

export function scrubTeam(data: Data, uid: string): Data | null {
  const scrub = (src: Data): Data => {
    const out: Data = {};
    const memberIds = without<string>(src.memberIds, (id) => id !== uid);
    const invitedUserIds = without<string>(src.invitedUserIds, (id) => id !== uid);
    if (memberIds) out.memberIds = memberIds;
    if (invitedUserIds) out.invitedUserIds = invitedUserIds;
    if (src.memberRoles && typeof src.memberRoles === 'object' && uid in src.memberRoles) {
      const { [uid]: _removed, ...rest } = src.memberRoles;
      out.memberRoles = rest;
    }
    return out;
  };
  return applyScrub(data, scrub);
}

/** Cleans both the document fields and the JSON `payload` mirror; null when nothing changed. */
function applyScrub(data: Data, scrub: (src: Data) => Data): Data | null {
  const update: Data = scrub(data);
  if (typeof data.payload === 'string') {
    try {
      const payload = JSON.parse(data.payload);
      const nextPayload = { ...payload, ...scrub(payload) };
      if (JSON.stringify(nextPayload) !== data.payload) update.payload = JSON.stringify(nextPayload);
    } catch {
      // leave an unreadable payload alone
    }
  }
  for (const key of Object.keys(update)) {
    if (key !== 'payload' && JSON.stringify(update[key]) === JSON.stringify(data[key])) delete update[key];
  }
  return Object.keys(update).length ? { ...update, updatedAt: new Date().toISOString() } : null;
}

export function registerAccountRoutes(app: Express) {
  app.delete('/api/account', deleteLimiter, requireAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.firebaseUser!.uid;
    try {
      await deleteUserData(getFirestore(getAdminApp()!), uid);
      console.log(`[account] deleted ${uid}`);
      return res.json({ deleted: true });
    } catch (err) {
      console.error(`[account] delete failed for ${uid}:`, err);
      return res.status(500).json({
        error: 'DELETE_FAILED',
        message: "Hisobni o'chirib bo'lmadi. Birozdan keyin qayta urinib ko'ring.",
      });
    }
  });
}
