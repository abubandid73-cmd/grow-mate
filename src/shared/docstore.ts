/**
 * The part of our document store that the server and the app share: values, write operations
 * (set / merge / update with arrayUnion, serverTimestamp, ...) and query matching.
 *
 * It keeps the shape Firestore had (collections of JSON documents, `users/{uid}/checkins/{date}`),
 * so the data moved over from Firebase as it was. No DOM and no Node APIs here.
 */

// --- Values ---

/** A point in time, like Firestore's Timestamp (seconds + nanoseconds). */
export class Timestamp {
  constructor(readonly seconds: number, readonly nanoseconds: number) {}
  static now(): Timestamp {
    return Timestamp.fromMillis(Date.now());
  }
  static fromDate(d: Date): Timestamp {
    return Timestamp.fromMillis(d.getTime());
  }
  static fromMillis(ms: number): Timestamp {
    const seconds = Math.floor(ms / 1000);
    return new Timestamp(seconds, Math.round((ms - seconds * 1000) * 1e6));
  }
  toMillis(): number {
    return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6);
  }
  toDate(): Date {
    return new Date(this.toMillis());
  }
  isEqual(o: Timestamp): boolean {
    return o instanceof Timestamp && o.seconds === this.seconds && o.nanoseconds === this.nanoseconds;
  }
  toJSON(): { __ts: number } {
    return { __ts: this.toMillis() };
  }
}

export type FieldOp =
  | { op: 'serverTimestamp' }
  | { op: 'delete' }
  | { op: 'arrayUnion'; values: unknown[] }
  | { op: 'arrayRemove'; values: unknown[] }
  | { op: 'increment'; by: number };

/** A write-time instruction in place of a value. */
export class FieldValue {
  private constructor(readonly spec: FieldOp) {}
  static serverTimestamp(): FieldValue {
    return new FieldValue({ op: 'serverTimestamp' });
  }
  static delete(): FieldValue {
    return new FieldValue({ op: 'delete' });
  }
  static arrayUnion(...values: unknown[]): FieldValue {
    return new FieldValue({ op: 'arrayUnion', values });
  }
  static arrayRemove(...values: unknown[]): FieldValue {
    return new FieldValue({ op: 'arrayRemove', values });
  }
  static increment(by: number): FieldValue {
    return new FieldValue({ op: 'increment', by });
  }
  static of(spec: FieldOp): FieldValue {
    return new FieldValue(spec);
  }
  isEqual(o: unknown): boolean {
    return o instanceof FieldValue && JSON.stringify(o.spec) === JSON.stringify(this.spec);
  }
}

export type Data = Record<string, unknown>;

const isPlainObject = (v: unknown): v is Data =>
  !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Timestamp) && !(v instanceof FieldValue);

/** To JSON text: timestamps as {__ts}, write instructions as {__op}. `undefined` fields are dropped. */
export function encode(value: unknown): unknown {
  if (value instanceof Timestamp) return { __ts: value.toMillis() };
  if (value instanceof FieldValue) return { __op: value.spec };
  if (value instanceof Date) return { __ts: value.getTime() };
  if (Array.isArray(value)) return value.map((v) => (v === undefined ? null : encode(v)));
  if (isPlainObject(value)) {
    const out: Data = {};
    for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = encode(v);
    return out;
  }
  return value;
}

export function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === 'object') {
    const o = value as Data;
    if (typeof o.__ts === 'number' && Object.keys(o).length === 1) return Timestamp.fromMillis(o.__ts);
    if (o.__op && Object.keys(o).length === 1) return FieldValue.of(o.__op as FieldOp);
    const out: Data = {};
    for (const [k, v] of Object.entries(o)) out[k] = decode(v);
    return out;
  }
  return value;
}

/** Deep equality of stored values (numbers, strings, timestamps, arrays, maps). */
export function same(a: unknown, b: unknown): boolean {
  if (a instanceof Timestamp || b instanceof Timestamp) return a instanceof Timestamp && b instanceof Timestamp && a.isEqual(b);
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => k in b && same(a[k], b[k]));
  }
  return a === b;
}

// --- Paths ---

export function splitPath(path: string): string[] {
  return path.split('/').filter(Boolean);
}
export const isDocPath = (path: string) => splitPath(path).length % 2 === 0 && splitPath(path).length > 0;
export const isCollectionPath = (path: string) => splitPath(path).length % 2 === 1;
export const parentOf = (docPath: string) => splitPath(docPath).slice(0, -1).join('/');
export const idOf = (path: string) => splitPath(path).slice(-1)[0] || '';

/** Firestore-style auto id: 20 letters and digits. */
export function autoId(random: () => number = Math.random): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 20; i++) id += chars[Math.floor(random() * chars.length)];
  return id;
}

// --- Fields ---

export function getField(data: Data | null | undefined, path: string): unknown {
  let cur: unknown = data;
  for (const part of path.split('.')) {
    if (!isPlainObject(cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function setField(data: Data, path: string[], value: unknown): void {
  let cur = data;
  for (const part of path.slice(0, -1)) {
    if (!isPlainObject(cur[part])) cur[part] = {};
    cur = cur[part] as Data;
  }
  cur[path[path.length - 1]] = value;
}

function deleteField(data: Data, path: string[]): void {
  let cur: unknown = data;
  for (const part of path.slice(0, -1)) {
    if (!isPlainObject(cur)) return;
    cur = cur[part];
  }
  if (isPlainObject(cur)) delete cur[path[path.length - 1]];
}

/** The value a write instruction leaves, given what the field held before. */
function applyOp(spec: FieldOp, before: unknown, now: Timestamp): unknown {
  switch (spec.op) {
    case 'serverTimestamp':
      return now;
    case 'arrayUnion': {
      const arr = Array.isArray(before) ? [...before] : [];
      for (const v of spec.values) if (!arr.some((x) => same(x, v))) arr.push(v);
      return arr;
    }
    case 'arrayRemove':
      return Array.isArray(before) ? before.filter((x) => !spec.values.some((v) => same(x, v))) : [];
    case 'increment':
      return (typeof before === 'number' ? before : 0) + spec.by;
    case 'delete':
      return undefined;
  }
}

/** Replaces write instructions in a new value (no merging): what `set` without merge stores. */
function resolve(value: unknown, before: unknown, now: Timestamp): unknown {
  if (value instanceof FieldValue) return applyOp(value.spec, before, now);
  if (Array.isArray(value)) return value.map((v) => resolve(v, undefined, now));
  if (isPlainObject(value)) {
    const out: Data = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined || (v instanceof FieldValue && v.spec.op === 'delete')) continue;
      out[k] = resolve(v, isPlainObject(before) ? before[k] : undefined, now);
    }
    return out;
  }
  return value;
}

const clone = <T>(v: T): T => decode(JSON.parse(JSON.stringify(encode(v)))) as T;

export type Write =
  | { kind: 'set'; path: string; data: Data; merge?: boolean }
  | { kind: 'update'; path: string; data: Data }
  | { kind: 'delete'; path: string };

/** The document after one write; null means deleted. Throws NOT_FOUND for `update` of a missing document. */
export function applyWrite(before: Data | null, w: Write, now: Timestamp): Data | null {
  if (w.kind === 'delete') return null;
  if (w.kind === 'set' && !w.merge) return resolve(w.data, before, now) as Data;
  if (w.kind === 'update' && !before) throw new StoreError('not-found', `No document to update: ${w.path}`);
  const out = clone(before || {});
  const put = (path: string[], value: unknown) => {
    if (value instanceof FieldValue) {
      if (value.spec.op === 'delete') return deleteField(out, path);
      return setField(out, path, applyOp(value.spec, getField(out, path.join('.')), now));
    }
    setField(out, path, resolve(value, getField(out, path.join('.')), now));
  };
  if (w.kind === 'update') {
    // Keys may be dotted field paths; a map value replaces that field as a whole.
    for (const [k, v] of Object.entries(w.data)) if (v !== undefined) put(k.split('.'), v);
  } else {
    // merge: maps are merged field by field, all the way down.
    const walk = (prefix: string[], obj: Data) => {
      for (const [k, v] of Object.entries(obj)) {
        if (v === undefined) continue;
        if (isPlainObject(v) && Object.keys(v).length > 0) walk([...prefix, k], v);
        else put([...prefix, k], v);
      }
    };
    walk([], w.data);
  }
  return out;
}

export class StoreError extends Error {
  constructor(readonly code: 'not-found' | 'permission-denied' | 'aborted' | 'invalid-argument' | 'unauthenticated' | 'unavailable', message: string) {
    super(message);
  }
}

// --- Queries ---

export type WhereOp = '==' | '!=' | '<' | '<=' | '>' | '>=' | 'array-contains' | 'array-contains-any' | 'in' | 'not-in';

export interface QuerySpec {
  /** A collection path, or the collection id for a collection group. */
  collection: string;
  group?: boolean;
  where: { field: string; op: WhereOp; value: unknown }[];
  orderBy: { field: string; dir: 'asc' | 'desc' }[];
  limit?: number;
  limitToLast?: number;
}

const rank = (v: unknown) =>
  v === null ? 0 : typeof v === 'boolean' ? 1 : typeof v === 'number' ? 2 : v instanceof Timestamp ? 3 : typeof v === 'string' ? 4 : Array.isArray(v) ? 6 : 7;

/** Firestore's ordering across types: null < booleans < numbers < timestamps < strings < arrays < maps. */
export function compareValues(a: unknown, b: unknown): number {
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (a instanceof Timestamp && b instanceof Timestamp) return a.toMillis() - b.toMillis();
  if (typeof a === 'number' || typeof a === 'boolean') return Number(a) - Number(b);
  if (typeof a === 'string') return a < (b as string) ? -1 : a > (b as string) ? 1 : 0;
  return 0;
}

function matchesWhere(data: Data, w: QuerySpec['where'][number]): boolean {
  const v = getField(data, w.field);
  // Like Firestore, a document without the field never matches, not even `!=` or `not-in`.
  if (v === undefined) return false;
  const list = Array.isArray(w.value) ? w.value : [];
  switch (w.op) {
    case '==':
      return same(v, w.value);
    case '!=':
      return !same(v, w.value) && v !== null;
    case '<':
      return rank(v) === rank(w.value) && compareValues(v, w.value) < 0;
    case '<=':
      return rank(v) === rank(w.value) && compareValues(v, w.value) <= 0;
    case '>':
      return rank(v) === rank(w.value) && compareValues(v, w.value) > 0;
    case '>=':
      return rank(v) === rank(w.value) && compareValues(v, w.value) >= 0;
    case 'array-contains':
      return Array.isArray(v) && v.some((x) => same(x, w.value));
    case 'array-contains-any':
      return Array.isArray(v) && v.some((x) => list.some((y) => same(x, y)));
    case 'in':
      return list.some((y) => same(v, y));
    case 'not-in':
      return v !== null && !list.some((y) => same(v, y));
  }
}

export interface StoredDoc {
  path: string;
  data: Data;
  /** Milliseconds; changes on every write. */
  updateTime: number;
  createTime: number;
  /** Grows with every write anywhere; a transaction checks it did not change. */
  version?: number;
}

/** Filters, sorts and cuts documents the way the query asks. */
export function runQuery(docs: StoredDoc[], q: QuerySpec): StoredDoc[] {
  let out = docs.filter((d) => q.where.every((w) => matchesWhere(d.data, w)));
  // Like Firestore, ordering by a field leaves out documents without it.
  for (const o of q.orderBy) out = out.filter((d) => getField(d.data, o.field) !== undefined);
  const order = [...q.orderBy];
  out.sort((a, b) => {
    for (const o of order) {
      const c = compareValues(getField(a.data, o.field), getField(b.data, o.field));
      if (c) return o.dir === 'desc' ? -c : c;
    }
    return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
  });
  if (q.limit !== undefined) out = out.slice(0, q.limit);
  if (q.limitToLast !== undefined) out = out.slice(Math.max(0, out.length - q.limitToLast));
  return out;
}

/** Whether a document path belongs to the query's collection (or collection group). */
export function inQueryScope(path: string, q: QuerySpec): boolean {
  const parts = splitPath(path);
  if (parts.length % 2 !== 0) return false;
  if (q.group) return parts[parts.length - 2] === q.collection;
  return parts.slice(0, -1).join('/') === splitPath(q.collection).join('/');
}
