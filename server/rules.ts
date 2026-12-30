/**
 * Who may read and write what: the rules that were firestore.rules, now checked by our server for every
 * request the app makes (server/live.ts). Server code itself is trusted and does not pass through here.
 *
 * Each rule mirrors the Firestore rule it replaced; the comments there still apply.
 */
import { Data, FieldValue, getField, same, splitPath } from '../src/shared/docstore';
import type { Store } from './store';

export type ReadKind = 'get' | 'list';

export interface WriteCheck {
  uid: string | null;
  path: string;
  /** The document before the write (null = it does not exist). */
  before: Data | null;
  /** After the write (null = deleted). */
  after: Data | null;
  /** The fields as the app sent them, before server timestamps were filled in. */
  sent: Data | null;
  store: Store;
}

const PROOF_TYPES = ['none', 'screen', 'photo', 'audio'];

const isString = (v: unknown): v is string => typeof v === 'string';
const isList = (v: unknown): v is unknown[] => Array.isArray(v);
const isMap = (v: unknown): v is Data => !!v && typeof v === 'object' && !Array.isArray(v);
const keysOnly = (d: Data, allowed: string[]) => Object.keys(d).every((k) => allowed.includes(k));
/** Like `.get(key, fallback)` in Firestore rules. */
const field = (d: Data | null, key: string, fallback: unknown) => (d && key in d ? d[key] : fallback);
const isServerTime = (sent: Data | null, key: string) => {
  const v = sent?.[key];
  return v instanceof FieldValue && v.spec.op === 'serverTimestamp';
};
/** Top-level keys whose value differs (added, removed or changed). */
function affectedKeys(before: Data | null, after: Data | null): string[] {
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  return [...keys].filter((k) => !same(before?.[k], after?.[k]));
}
const onlyAffects = (before: Data | null, after: Data | null, allowed: string[]) =>
  affectedKeys(before, after).every((k) => allowed.includes(k));

function data(store: Store, path: string): Data | null {
  return store.read(path)?.data || null;
}

function isPartnerGroup(roomId: string) {
  return roomId.startsWith('grp__');
}

function canAccessRoom(store: Store, uid: string, roomId: string): boolean {
  if (isPartnerGroup(roomId)) {
    const room = data(store, `chat_rooms/${roomId}`);
    return !!room && isList(room.memberIds) && room.memberIds.includes(uid);
  }
  if (roomId.startsWith('dm__')) {
    const parts = roomId.split('__');
    return parts[1] === uid || parts[2] === uid;
  }
  return true;
}

function isAcceptedRequest(store: Store, reqId: string) {
  return data(store, `connection_requests/${reqId}`)?.status === 'accepted';
}

function isPairId(reqId: string, a: unknown, b: unknown) {
  if (!isString(a) || !isString(b) || a === b) return false;
  return a < b ? reqId === `req__${a}__${b}` : reqId === `req__${b}__${a}`;
}

export function isPartnerOf(store: Store, me: string, uid: string): boolean {
  return me !== uid && (isAcceptedRequest(store, `req__${uid}__${me}`) || isAcceptedRequest(store, `req__${me}__${uid}`));
}

/** May `uid` read this document? `doc` is its current data (null if it does not exist). */
export function canRead(store: Store, uid: string | null, kind: ReadKind, path: string, doc: Data | null): boolean {
  if (!uid) return false;
  const p = splitPath(path);
  const [c0, id0, c1, id1, c2] = p;

  if (c0 === 'users') {
    if (p.length === 2) return true;
    if (p.length === 4 && (c1 === 'checkins' || c1 === 'proofs')) return uid === id0 || isPartnerOf(store, uid, id0);
    if (p.length === 4 && (c1 === 'devices' || c1 === 'private' || c1 === 'inbox')) return uid === id0;
    return false;
  }
  if (c0 === 'challenges' && p.length === 2) return true;
  if (c0 === 'goal_posts' && p.length === 2) return true;
  if (c0 === 'teams' && p.length === 2) return true;
  // A missing document reveals nothing but that it is missing (Firestore refused these; the app copes with both).
  if (c0 === 'connection_requests' && p.length === 2) return doc ? doc.fromUid === uid || doc.toUid === uid : kind === 'get';
  if (c0 === 'invites' && p.length === 2) return kind === 'get';
  if (c0 === 'chat_rooms' && p.length === 2) {
    const inMembers = !!doc && isList(doc.memberIds) && doc.memberIds.includes(uid);
    if (kind === 'list') return inMembers;
    return isPartnerGroup(id0) ? !doc || inMembers : canAccessRoom(store, uid, id0);
  }
  if (c0 === 'chat_rooms' && c1 === 'messages' && p.length === 4) return canAccessRoom(store, uid, id0);
  if (c0 === 'threads' && p.length === 2) return canAccessRoom(store, uid, id0);
  void id1;
  void c2;
  return false;
}

/** May the app make this write? */
export function canWrite(w: WriteCheck): boolean {
  const { uid, before, after, sent, store } = w;
  if (!uid) return false;
  const p = splitPath(w.path);
  const [c0, id0, c1, id1] = p;
  const creating = !before && !!after;
  const deleting = !!before && !after;
  const req = after || {};

  if (c0 === 'users' && p.length === 2) {
    if (deleting) return uid === id0;
    return uid === id0 && field(after, 'uid', id0) === id0;
  }

  if (c0 === 'users' && c1 === 'checkins' && p.length === 4) {
    if (deleting || !after) return false;
    if (creating) {
      return (
        uid === id0 &&
        req.uid === id0 &&
        req.date === id1 &&
        isServerTime(sent, 'serverCreatedAt') &&
        PROOF_TYPES.includes(req.proofType as string) &&
        isList(req.items) &&
        req.items.length <= 20 &&
        !('verifiedBy' in req)
      );
    }
    const keys = affectedKeys(before, after);
    const own =
      uid === id0 &&
      PROOF_TYPES.includes(req.proofType as string) &&
      !keys.some((k) => ['uid', 'date', 'serverCreatedAt'].includes(k)) &&
      // The owner may only take a confirmation away (after replacing the proof), never write one.
      !keys.some((k) => ['verifiedBy', 'verifiedAt'].includes(k) && k in req);
    const verify = isPartnerOf(store, uid, id0) && onlyAffects(before, after, ['verifiedBy', 'verifiedAt']) && req.verifiedBy === uid;
    return own || verify;
  }

  if (c0 === 'users' && c1 === 'devices' && p.length === 4) {
    if (uid !== id0) return false;
    if (deleting) return true;
    const time = field(req, 'reminderTime', '20:00');
    return (
      keysOnly(req, ['token', 'platform', 'updatedAt', 'reminderOn', 'reminderTime', 'tzOffset', 'lang']) &&
      req.token === id1 &&
      ['android', 'ios', 'web'].includes(req.platform as string) &&
      isString(req.updatedAt) &&
      typeof field(req, 'reminderOn', false) === 'boolean' &&
      isString(time) &&
      /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time) &&
      Number.isInteger(field(req, 'tzOffset', 0)) &&
      ['uz', 'ru', 'en'].includes(field(req, 'lang', 'uz') as string)
    );
  }

  if (c0 === 'users' && c1 === 'private' && p.length === 4) {
    if (uid !== id0) return false;
    if (deleting) return true;
    return id1 === 'state' && keysOnly(req, ['sections', 'updatedAt']) && isMap(req.sections) && isString(req.updatedAt);
  }

  if (c0 === 'users' && c1 === 'proofs' && p.length === 4) {
    if (uid !== id0) return false;
    if (deleting) return true;
    return (
      req.uid === id0 &&
      req.date === id1 &&
      isString(req.dataUrl) &&
      req.dataUrl.length < 950000 &&
      /^data:(image|audio)\//.test(req.dataUrl.split(',')[0])
    );
  }

  if (c0 === 'challenges') return false;

  if (c0 === 'goal_posts' && p.length === 2) {
    const isAuthor = field(before, 'authorId', '') === uid;
    if (deleting) return isAuthor;
    if (creating) return req.id === id0 && isString(req.title) && req.authorId === uid;
    return (
      req.id === id0 &&
      field(req, 'authorId', '') === field(before, 'authorId', '') &&
      (isAuthor ||
        onlyAffects(before, after, ['memberIds', 'members', 'pendingRequests', 'likedByIds', 'comments', 'groupThreadId', 'payload', 'updatedAt']))
    );
  }

  if (c0 === 'teams' && p.length === 2) {
    const isOwner = field(before, 'ownerId', '') === uid;
    if (deleting) return isOwner;
    if (creating) return req.id === id0 && isString(req.name) && req.ownerId === uid;
    return (
      req.id === id0 &&
      field(req, 'ownerId', '') === field(before, 'ownerId', '') &&
      (isOwner || onlyAffects(before, after, ['memberIds', 'invitedUserIds', 'payload', 'updatedAt']))
    );
  }

  if (c0 === 'connection_requests' && p.length === 2) {
    if (deleting) return false;
    if (creating) return req.fromUid === uid && isString(req.toUid) && isPairId(id0, req.fromUid, req.toUid) && req.status === 'pending';
    const old = before!;
    if (!(uid === old.fromUid || uid === old.toUid) || !isPairId(id0, req.fromUid, req.toUid)) return false;
    return (
      (req.status === 'pending' && req.fromUid === uid && old.status !== 'accepted') ||
      (req.status === 'accepted' &&
        req.fromUid === old.fromUid &&
        req.toUid === old.toUid &&
        (old.status === 'accepted' || (old.status === 'pending' && old.toUid === uid))) ||
      (req.status === 'rejected' && old.toUid === uid && req.toUid === uid) ||
      (req.status === 'cancelled' && old.fromUid === uid && req.fromUid === uid) ||
      req.status === 'ended'
    );
  }

  if (c0 === 'invites' && p.length === 2) {
    if (deleting) return before?.uid === uid;
    if (!creating) return false;
    return /^[A-HJKMNP-Z2-9]{8}$/.test(id0) && keysOnly(req, ['uid', 'createdAt']) && req.uid === uid && isString(req.createdAt);
  }

  if (c0 === 'reports' && p.length === 2) {
    if (!creating) return false;
    return (
      keysOnly(req, ['reporterId', 'targetUid', 'targetType', 'targetId', 'reason', 'createdAt', 'status']) &&
      req.reporterId === uid &&
      isString(req.targetUid) &&
      req.targetUid !== uid &&
      ['user', 'goal_post', 'message'].includes(req.targetType as string) &&
      isString(req.targetId) &&
      req.targetId.length <= 200 &&
      isString(req.reason) &&
      req.reason.length <= 300 &&
      isServerTime(sent, 'createdAt') &&
      req.status === 'open'
    );
  }

  if (c0 === 'chat_rooms' && p.length === 2) {
    if (deleting) return false;
    if (!isPartnerGroup(id0)) {
      return (
        canAccessRoom(store, uid, id0) &&
        keysOnly(req, ['roomId', 'lastMessage', 'lastAuthorId', 'updatedAt']) &&
        [uid, 'system'].includes(field(req, 'lastAuthorId', uid) as string)
      );
    }
    if (creating) {
      const names = req.name;
      const members = req.memberIds;
      return (
        keysOnly(req, ['roomId', 'kind', 'name', 'ownerId', 'memberIds', 'memberNames', 'createdAt', 'lastMessage', 'lastAuthorId', 'updatedAt']) &&
        req.roomId === id0 &&
        req.kind === 'group' &&
        req.ownerId === uid &&
        isString(names) &&
        names.length > 0 &&
        names.length <= 60 &&
        isList(members) &&
        members.length >= 2 &&
        members.length <= 10 &&
        members.includes(uid) &&
        isMap(req.memberNames) &&
        req.lastAuthorId === 'system'
      );
    }
    const old = before!;
    if (!(isList(old.memberIds) && old.memberIds.includes(uid))) return false;
    const lastMessage =
      onlyAffects(old, after, ['roomId', 'lastMessage', 'lastAuthorId', 'updatedAt']) &&
      req.roomId === id0 &&
      [uid, 'system'].includes(req.lastAuthorId as string);
    const leave =
      onlyAffects(old, after, ['memberIds']) && same(req.memberIds, (old.memberIds as unknown[]).filter((m) => m !== uid));
    return lastMessage || leave;
  }

  if (c0 === 'chat_rooms' && c1 === 'messages' && p.length === 4) {
    if (deleting) return before?.authorId === uid;
    if (!creating) return false;
    const text = req.text;
    return (
      canAccessRoom(store, uid, id0) &&
      req.id === id1 &&
      (req.authorId === uid ||
        (req.authorId === 'system' &&
          field(req, 'isSystem', false) === true &&
          field(req, 'systemBy', '') === uid &&
          id1.startsWith('sys-') &&
          !id0.startsWith('dm__') &&
          isString(text) &&
          text.length <= 300)) &&
      isString(text) &&
      text.length > 0 &&
      text.length <= 4000
    );
  }

  if (c0 === 'threads' && p.length === 2) return canAccessRoom(store, uid, id0);

  return false;
}

export { getField };
