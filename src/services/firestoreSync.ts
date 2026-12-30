import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  limitToLast,
  serverTimestamp,
  deleteField,
  Timestamp,
  arrayRemove,
  db,
} from './db';
import { currentUid } from './auth';

type Unsubscribe = () => void;
import { say } from './lang';
import { Challenge, CheckIn, GoalPost, GrowthProfile, Team, ThreadMessage, Tier } from '../types';
import { tierFrom as tierOfProfile } from './referral';

export function getGoalGroupThreadId(postId: string): string {
  return `post_group__${postId}`;
}

/**
 * Canonical 1:1 DM room ID so Phone A and Phone B always share the exact same Firestore thread.
 */
export function getDirectThreadId(uidA: string, uidB: string): string {
  const a = (uidA || '').trim();
  const b = (uidB || '').trim();
  if (a.startsWith('post_group__')) return a;
  if (!a || !b || a === b) return b || a || 'general';
  // If threadId is already a canonical room ID or a group/team ID, keep it intact
  if (b.startsWith('dm__') || b.startsWith('team-') || b.startsWith('post_group__') || b.startsWith('grp__')) return b;
  const sorted = [a, b].sort();
  return `dm__${sorted[0]}__${sorted[1]}`;
}

export interface LivePartnerRequest {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'ended';
  createdAt: string;
  updatedAt: string;
}

export interface LiveFirestoreUser {
  id: string;
  name: string;
  age: number;
  location: string;
  avatar: string;
  bio: string;
  goals: string[];
  streak: number;
  xp: number;
  level: number;
  availability: string;
  commitmentLevel: string;
  language: string;
  isPro?: boolean;
  tier?: Tier;
  verified?: boolean;
  online?: boolean;
  updatedAt?: string;
  growth?: GrowthProfile;
  trust?: number;
}

/**
 * Strip undefined values recursively before writing to Firestore (Firestore rejects `undefined`).
 */
function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * `payload` mirrors the whole object, but rules let non-owners rewrite it (they need to, to join).
 * So every field outside `sharedKeys` (the ones non-owners may change) is taken from the
 * document's own fields, which only the owner can write.
 */
function parseDocPayload<T>(
  data: Record<string, any>,
  fallbackId: string,
  sharedKeys: readonly string[]
): T | null {
  if (!data) return null;
  let parsed: Record<string, any> = {};
  if (typeof data.payload === 'string') {
    try {
      parsed = JSON.parse(data.payload);
    } catch {
      return null;
    }
  }
  const ownerFields: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === 'payload' || key === 'updatedAt' || sharedKeys.includes(key)) continue;
    ownerFields[key] = value;
  }
  return { ...parsed, ...ownerFields, id: fallbackId } as T;
}

/** Fields non-owners may change; must match `firestore.rules`. */
export const GOAL_POST_SHARED_KEYS = [
  'memberIds',
  'members',
  'pendingRequests',
  'likedByIds',
  'comments',
  'groupThreadId',
] as const;
export const TEAM_SHARED_KEYS = ['memberIds', 'invitedUserIds'] as const;

/**
 * Subscribe in real time to all Goal Posts (`goal_posts` collection).
 */
export function subscribeToGoalPosts(
  onUpdate: (posts: GoalPost[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, 'goal_posts');
  const q = query(colRef, limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const posts: GoalPost[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseDocPayload<GoalPost>(docSnap.data(), docSnap.id, GOAL_POST_SHARED_KEYS);
        if (parsed && parsed.title) {
          posts.push(parsed);
        }
      });
      posts.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      onUpdate(posts);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Upsert a Goal Post to live Cloud Firestore (native fields + legacy payload for compatibility).
 */
export async function upsertGoalPostLive(post: GoalPost): Promise<void> {
  if (!post?.id) return;
  const clean = stripUndefined(post);
  await setDoc(
    doc(db, 'goal_posts', post.id),
    {
      ...ownerOrSharedFields(clean, post.authorId, GOAL_POST_SHARED_KEYS),
      payload: JSON.stringify(clean),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Saves a post and says whether the server really has it within 10 s. Without a connection the write
 * waits in the queue and may still go out later; saving the same post (same id) again is safe.
 */
export async function saveGoalPost(post: GoalPost): Promise<boolean> {
  const live = upsertGoalPostLive(post).then(() => true, () => false);
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 10_000));
  return Promise.race([live, timeout]);
}

/** The same for a club. */
export async function saveTeam(team: Team): Promise<boolean> {
  const live = upsertTeamLive(team).then(() => true, () => false);
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 10_000));
  return Promise.race([live, timeout]);
}

/** The owner writes every field; anyone else only the fields the rules let them change. */
function ownerOrSharedFields(
  clean: Record<string, any>,
  ownerId: string | undefined,
  sharedKeys: readonly string[]
): Record<string, any> {
  const me = currentUid();
  if (me && ownerId === me) return clean;
  const out: Record<string, any> = { id: clean.id };
  for (const key of sharedKeys) {
    if (key in clean) out[key] = clean[key];
  }
  return out;
}

export async function removeGoalPostLive(postId: string): Promise<void> {
  if (!postId) return;
  await deleteDoc(doc(db, 'goal_posts', postId));
}

/**
 * Subscribe in real time to all Teams / Clubs (`teams` collection).
 */
export function subscribeToTeams(
  onUpdate: (teams: Team[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, 'teams');
  const q = query(colRef, limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const teams: Team[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseDocPayload<Team>(docSnap.data(), docSnap.id, TEAM_SHARED_KEYS);
        if (parsed && parsed.name) {
          teams.push(parsed);
        }
      });
      onUpdate(teams);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function upsertTeamLive(team: Team): Promise<void> {
  if (!team?.id) return;
  const clean = stripUndefined(team);
  await setDoc(
    doc(db, 'teams', team.id),
    {
      ...ownerOrSharedFields(clean, team.ownerId, TEAM_SHARED_KEYS),
      payload: JSON.stringify(clean),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Subscribe in real time to all registered real users (`users` collection).
 */
function userFromDoc(d: Record<string, any>, docId: string): LiveFirestoreUser | null {
  const uid = d.uid || docId;
  if (!uid) return null;
  return {
    id: uid,
    name: d.name || 'Grow Mate Member',
    age: Number(d.age || 0),
    location: d.location || 'Toshkent',
    avatar:
      d.photoUrl ||
      d.avatar ||
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
    bio: d.bio || 'Growing every day on Grow Mate',
    goals: Array.isArray(d.goals) ? d.goals : [],
    streak: Number(d.streak || 0),
    xp: Number(d.xp || 0),
    level: Number(d.level || 1),
    availability: d.availability || '60 daqiqa / kun',
    commitmentLevel: d.commitmentLevel || 'consistent',
    language: d.language || "O'zbek",
    isPro: Boolean(d.isPro),
    tier: tierOfProfile(d),
    verified: true,
    online: true,
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
    growth: d.growth && typeof d.growth.area === 'string' ? (d.growth as GrowthProfile) : undefined,
    trust: typeof d.trust === 'number' ? d.trust : undefined,
  };
}

/**
 * A page of users for partner suggestions: those with the same goal area when it is known.
 * Partners themselves come from subscribeToUserProfiles.
 */
export function subscribeToUsers(
  onUpdate: (users: LiveFirestoreUser[]) => void,
  onError?: (err: Error) => void,
  area?: string
): Unsubscribe {
  const colRef = collection(db, 'users');
  const q = area ? query(colRef, where('growth.area', '==', area), limit(100)) : query(colRef, limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const users: LiveFirestoreUser[] = [];
      snap.forEach((docSnap) => {
        const u = userFromDoc(docSnap.data(), docSnap.id);
        if (u) users.push(u);
      });
      onUpdate(users);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Live profiles of exactly these people (partners, sent and received requests), so they are
 * known even when they fall outside the suggestions page above.
 */
export function subscribeToUserProfiles(
  uids: string[],
  onUpdate: (users: LiveFirestoreUser[]) => void
): Unsubscribe {
  const found = new Map<string, LiveFirestoreUser>();
  const unsubs = uids.map((uid) =>
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        const u = snap.exists() ? userFromDoc(snap.data(), snap.id) : null;
        if (u) found.set(uid, u);
        else found.delete(uid);
        onUpdate([...found.values()]);
      },
      (err) => console.warn(`[users] profile ${uid} failed:`, err)
    )
  );
  return () => unsubs.forEach((u) => u());
}

/** One profile, once. */
export async function fetchUserProfile(uid: string): Promise<LiveFirestoreUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? userFromDoc(snap.data(), snap.id) : null;
}

/**
 * Upsert current user's live public profile to `users/{uid}`.
 */
export async function upsertUserProfileLive(user: {
  id: string;
  uid?: string;
  name: string;
  age?: number;
  location?: string;
  bio?: string;
  avatar?: string;
  streak?: number;
  xp?: number;
  level?: number;
  availability?: string;
  isPro?: boolean;
  tier?: Tier;
}): Promise<void> {
  const uid = user.uid || user.id;
  if (!uid) return;
  await setDoc(
    doc(db, 'users', uid),
    stripUndefined({
      uid,
      name: user.name || 'Grow Mate Member',
      age: Number(user.age || 20),
      location: user.location || 'Toshkent',
      bio: user.bio || '',
      photoUrl:
        user.avatar ||
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400',
      streak: Number(user.streak || 0),
      xp: Number(user.xp || 0),
      level: Number(user.level || 1),
      availability: user.availability || '60 daqiqa / kun',
      isPro: Boolean(user.isPro),
      tier: tierOfProfile(user),
      updatedAt: new Date().toISOString(),
    }),
    { merge: true }
  );
}

/**
 * Real-time Partner Connection Requests (`connection_requests` collection).
 */
export function getConnectionRequestId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `req__${sorted[0]}__${sorted[1]}`;
}

export async function upsertConnectionRequestLive(
  req: LivePartnerRequest
): Promise<void> {
  await setDoc(
    doc(db, 'connection_requests', req.id),
    stripUndefined({
      ...req,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true }
  );
}

export function subscribeToConnectionRequests(
  currentUid: string,
  onUpdate: (requests: LivePartnerRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  // Rules only let the two people involved read a request, so query each side separately.
  const colRef = collection(db, 'connection_requests');
  const sides: Record<'from' | 'to', Map<string, LivePartnerRequest>> = {
    from: new Map(),
    to: new Map(),
  };
  // Wait until both sides have loaded once, so the first update is the full picture.
  const loaded = { from: false, to: false };
  const emit = () => {
    if (!loaded.from || !loaded.to) return;
    const merged = new Map([...sides.from, ...sides.to]);
    onUpdate([...merged.values()]);
  };
  const listen = (side: 'from' | 'to') =>
    onSnapshot(
      query(colRef, where(side === 'from' ? 'fromUid' : 'toUid', '==', currentUid), limit(100)),
      (snap) => {
        const next = new Map<string, LivePartnerRequest>();
        snap.forEach((docSnap) => {
          next.set(docSnap.id, { ...(docSnap.data() as LivePartnerRequest), id: docSnap.id });
        });
        sides[side] = next;
        loaded[side] = true;
        emit();
      },
      (err) => {
        // Still show the other side's requests rather than nothing at all.
        console.warn(`[requests] ${side} query failed:`, err);
        loaded[side] = true;
        emit();
        onError?.(err);
      }
    );
  const unsubFrom = listen('from');
  const unsubTo = listen('to');
  return () => {
    unsubFrom();
    unsubTo();
  };
}

/**
 * Real-time Chat Messages using subcollection `chat_rooms/{roomId}/messages`
 * AND mirror to `threads/{roomId}` so both phones receive messages in <200ms.
 */
export function subscribeToChatRoom(
  roomId: string,
  onUpdate: (messages: ThreadMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const msgsRef = collection(db, 'chat_rooms', roomId, 'messages');
  // The newest 100, oldest first. Plain `limit` would keep the first 100 ever sent and hide the rest.
  const q = query(msgsRef, orderBy('createdAt', 'asc'), limitToLast(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: ThreadMessage[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          authorId: d.authorId || '',
          authorName: d.authorName || undefined,
          authorAvatar: d.authorAvatar || undefined,
          isSystem: Boolean(d.isSystem),
          text: d.text || '',
          attachmentName: d.attachmentName,
          attachmentUrl: d.attachmentUrl,
          createdAt: d.createdAt || new Date().toISOString(),
          read: Boolean(d.read),
          kind: d.kind === 'checkin' || d.kind === 'ai' ? d.kind : 'text',
          checkInDate: typeof d.checkInDate === 'string' ? d.checkInDate : undefined,
        });
      });
      onUpdate(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function sendChatMessageLive(
  roomId: string,
  message: ThreadMessage
): Promise<void> {
  if (!roomId || !message?.id) return;
  const clean = stripUndefined(message);
  await setDoc(
    doc(db, 'chat_rooms', roomId, 'messages', message.id),
    clean
  );
  // Update room metadata for quick inbox sorting
  await setDoc(
    doc(db, 'chat_rooms', roomId),
    {
      roomId,
      lastMessage: clean.text,
      lastAuthorId: clean.authorId,
      updatedAt: clean.createdAt,
    },
    { merge: true }
  );
}

/** What the chat list shows for a room: its last message. */
export interface RoomMeta {
  roomId: string;
  lastMessage: string;
  lastAuthorId: string;
  updatedAt: string;
}

function roomMetaFromDoc(roomId: string, d: Record<string, any>): RoomMeta {
  return {
    roomId,
    lastMessage: typeof d.lastMessage === 'string' ? d.lastMessage : '',
    lastAuthorId: typeof d.lastAuthorId === 'string' ? d.lastAuthorId : '',
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : '',
  };
}

/** Live last-message info for each room, for the chat list. Rooms with no messages yet are left out. */
export function subscribeToRoomMetas(
  roomIds: string[],
  onUpdate: (metas: Record<string, RoomMeta>) => void
): Unsubscribe {
  const metas: Record<string, RoomMeta> = {};
  const unsubs = roomIds.map((roomId) =>
    onSnapshot(
      doc(db, 'chat_rooms', roomId),
      (snap) => {
        if (snap.exists()) metas[roomId] = roomMetaFromDoc(roomId, snap.data());
        else delete metas[roomId];
        onUpdate({ ...metas });
      },
      (err) => console.warn(`[chat] room ${roomId} failed:`, err)
    )
  );
  return () => unsubs.forEach((u) => u());
}

/**
 * Group chats people make from their partners (`chat_rooms/grp__<id>`). The room document
 * holds the members; rules let only members read it or its messages.
 */
export interface PartnerGroup extends RoomMeta {
  name: string;
  ownerId: string;
  memberIds: string[];
  /** Member names at creation, so the list reads well before profiles load. */
  memberNames: Record<string, string>;
}

export function newPartnerGroupId(): string {
  return `grp__${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function createPartnerGroupLive(group: {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  memberNames: Record<string, string>;
}): Promise<void> {
  const now = new Date().toISOString();
  await setDoc(doc(db, 'chat_rooms', group.id), {
    roomId: group.id,
    kind: 'group',
    name: group.name,
    ownerId: group.ownerId,
    memberIds: group.memberIds,
    memberNames: group.memberNames,
    createdAt: now,
    lastMessage: '',
    lastAuthorId: 'system',
    updatedAt: now,
  });
}

export function subscribeToPartnerGroups(
  uid: string,
  onUpdate: (groups: PartnerGroup[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'chat_rooms'), where('memberIds', 'array-contains', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const groups: PartnerGroup[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (!docSnap.id.startsWith('grp__')) return;
        groups.push({
          ...roomMetaFromDoc(docSnap.id, d),
          name: typeof d.name === 'string' ? d.name : 'Guruh',
          ownerId: typeof d.ownerId === 'string' ? d.ownerId : '',
          memberIds: Array.isArray(d.memberIds) ? d.memberIds : [],
          memberNames: d.memberNames && typeof d.memberNames === 'object' ? d.memberNames : {},
        });
      });
      onUpdate(groups);
    },
    (err) => {
      console.warn('[chat] groups query failed:', err);
      onError?.(err);
    }
  );
}

export async function leavePartnerGroupLive(roomId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, 'chat_rooms', roomId), { memberIds: arrayRemove(uid) });
}

/**
 * Daily check-ins: `users/{uid}/checkins/{date}`. `serverCreatedAt` is set by the server
 * clock (enforced in rules) so a check-in cannot be backdated.
 */
function checkInFromDoc(d: Record<string, any>): CheckIn {
  const server = d.serverCreatedAt instanceof Timestamp ? d.serverCreatedAt.toDate().toISOString() : null;
  return {
    uid: d.uid,
    date: d.date,
    items: Array.isArray(d.items) ? d.items : [],
    plannedCount: Number(d.plannedCount || 0),
    proofType: d.proofType || 'none',
    proofUrl: d.proofUrl || undefined,
    mood: d.mood || 'good',
    // Pending server writes have no timestamp yet; they were just created, so "now" is accurate.
    createdAt: server || new Date().toISOString(),
    verifiedBy: d.verifiedBy || undefined,
    verifiedAt: d.verifiedAt || undefined,
  };
}

export function subscribeToCheckIns(
  uid: string,
  sinceDate: string,
  onUpdate: (checkIns: CheckIn[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'checkins'), where('date', '>=', sinceDate));
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((s) => checkInFromDoc(s.data()))),
    (err) => onError?.(err)
  );
}

export async function saveCheckInLive(
  checkIn: Omit<CheckIn, 'createdAt' | 'verifiedBy' | 'verifiedAt'>,
  isFirstToday: boolean
): Promise<void> {
  const clean = stripUndefined(checkIn);
  await setDoc(
    doc(db, 'users', checkIn.uid, 'checkins', checkIn.date),
    isFirstToday ? { ...clean, serverCreatedAt: serverTimestamp() } : clean,
    { merge: true }
  );
}

export async function verifyCheckInLive(ownerUid: string, date: string, verifierUid: string): Promise<void> {
  await updateDoc(doc(db, 'users', ownerUid, 'checkins', date), {
    verifiedBy: verifierUid,
    verifiedAt: new Date().toISOString(),
  });
}

/** The proof was replaced: the partner has not seen the new one, so it is not confirmed any more. */
export async function clearCheckInVerification(uid: string, date: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid, 'checkins', date), { verifiedBy: deleteField(), verifiedAt: deleteField() });
}

export async function updateGrowthProfileLive(uid: string, growth: GrowthProfile, trust: number): Promise<void> {
  if (!uid) return;
  await setDoc(
    doc(db, 'users', uid),
    { growth: stripUndefined(growth), trust, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

/**
 * Check-in proofs live in Firestore (`users/{uid}/proofs/{date}`) as a data URL, so the app
 * needs no Cloud Storage bucket. A Firestore doc holds at most 1 MiB, so images are shrunk
 * on the device and audio is recorded short and at a low bitrate.
 */
const PROOF_MAX_DATAURL = 900 * 1024;
export const PROOF_REF_PREFIX = 'fsproof:';

const failedProof = () =>
  new Error(say("Isbot faylini yuklab bo'lmadi. Keyinroq urinib ko'ring yoki isbotsiz yuboring.", 'Не удалось загрузить файл. Попробуйте позже или отправьте без подтверждения.', 'Could not upload the proof. Try later or send without it.'));

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function compressImage(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    for (const [maxSide, quality] of [
      [1280, 0.72],
      [1024, 0.6],
      [800, 0.5],
      [640, 0.45],
    ] as const) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length <= PROOF_MAX_DATAURL) return url;
    }
  } finally {
    bitmap.close();
  }
  throw new Error(say('Rasm juda katta, boshqasini tanlang', 'Фото слишком большое, выберите другое', 'The photo is too large, pick another one'));
}

export async function uploadProofFile(uid: string, date: string, file: Blob, _ext: string): Promise<string> {
  const dataUrl = file.type.startsWith('image/') ? await compressImage(file) : await blobToDataUrl(file);
  if (dataUrl.length > PROOF_MAX_DATAURL) {
    throw new Error(say('Audio juda uzun, 60 soniyagacha yozing', 'Аудио слишком длинное, запишите до 60 секунд', 'The recording is too long, keep it under 60 seconds'));
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      setDoc(doc(db, 'users', uid, 'proofs', date), {
        uid,
        date,
        dataUrl,
        createdAt: new Date().toISOString(),
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(failedProof()), 30_000);
      }),
    ]);
  } catch (err) {
    console.error('[proof upload]', err);
    throw failedProof();
  } finally {
    clearTimeout(timer);
  }
  // The last part changes with every upload, so a replaced photo is not shown from the cache below.
  // Older app versions read only the first two parts.
  return `${PROOF_REF_PREFIX}${uid}/${date}/${Date.now()}`;
}

const proofCache = new Map<string, Promise<string>>();

/** Turns a check-in's proofUrl into something an <img>/<audio> can play. */
export function resolveProofUrl(proofUrl: string): Promise<string> {
  if (!proofUrl.startsWith(PROOF_REF_PREFIX)) return Promise.resolve(proofUrl);
  let p = proofCache.get(proofUrl);
  if (!p) {
    const [uid, date] = proofUrl.slice(PROOF_REF_PREFIX.length).split('/');
    p = getDoc(doc(db, 'users', uid, 'proofs', date)).then((snap) => String(snap.data()?.dataUrl || ''));
    p.catch(() => proofCache.delete(proofUrl));
    proofCache.set(proofUrl, p);
  }
  return p;
}

/** Challenges are created by admins (server / console); clients only read them. */
export function subscribeToChallenges(
  onUpdate: (challenges: Challenge[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'challenges'), orderBy('startsOn', 'asc'), limit(20));
  return onSnapshot(
    q,
    (snap) =>
      onUpdate(
        snap.docs.map((s) => {
          const d = s.data();
          return {
            id: s.id,
            title: String(d.title || ''),
            area: d.area,
            startsOn: String(d.startsOn || ''),
            durationDays: Number(d.durationDays || 0),
            priceUzs: Number(d.priceUzs || 0),
            participants: Number(d.participants || 0),
          };
        })
      ),
    (err) => onError?.(err)
  );
}

/** A user report (`reports/{id}`); write-only for users, reviewed by admins. */
export async function submitReportLive(report: {
  reporterId: string;
  targetUid: string;
  targetType: 'user' | 'goal_post' | 'message';
  targetId: string;
  reason: string;
}): Promise<void> {
  await setDoc(doc(collection(db, 'reports')), {
    ...report,
    targetId: report.targetId.slice(0, 200),
    reason: report.reason.slice(0, 300),
    createdAt: serverTimestamp(),
    status: 'open',
  });
}
