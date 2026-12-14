/**
 * How two copies of an account's data become one. `base` is the last copy this phone and the
 * server agreed on, so it tells which side changed (and that a missing item was deleted, not
 * never seen). Without a base the phone and the server meet for the first time.
 */
export type AccountData = Record<string, unknown>;

/** JSON with sorted keys, so equal data is always equal text. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v
  ) ?? 'null';
}
export const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);

const keyOf = (item: unknown): string =>
  item && typeof item === 'object' && 'id' in item ? String((item as { id: unknown }).id) : canonical(item);

function mergeLists(base: unknown[] | undefined, local: unknown[], remote: unknown[]): unknown[] {
  const was = new Map((base || []).map((x) => [keyOf(x), x]));
  const there = new Map(remote.map((x) => [keyOf(x), x]));
  const here = new Set(local.map(keyOf));
  const out: unknown[] = [];
  for (const item of local) {
    const key = keyOf(item);
    const old = was.get(key);
    if (there.has(key)) {
      // On both sides: ours only if we changed it.
      out.push(old !== undefined && !same(item, old) ? item : there.get(key));
    } else if (old === undefined || !same(item, old)) {
      out.push(item); // New here, or changed here after the other phone deleted it.
    }
  }
  for (const item of remote) {
    const key = keyOf(item);
    if (here.has(key)) continue;
    const old = was.get(key);
    if (old === undefined || !same(item, old)) out.push(item); // New there; otherwise we deleted it.
  }
  return out;
}

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Sections that only make sense as a whole, never field by field. */
const WHOLE = new Set(['aiPlan', 'subscription']);

export function mergeSection(name: string, base: unknown, local: unknown, remote: unknown): unknown {
  if (remote === undefined) return local;
  if (local === undefined || same(local, remote)) return remote;
  // One side unchanged: take the other as it is, order included, or two phones would reorder a list forever.
  if (base !== undefined && same(local, base)) return remote;
  if (base !== undefined && same(remote, base)) return local;
  if (Array.isArray(local) && Array.isArray(remote)) {
    return mergeLists(Array.isArray(base) ? base : undefined, local, remote);
  }
  if (base === undefined) return remote;
  if (WHOLE.has(name) || !isObject(local) || !isObject(remote) || !isObject(base)) return local;
  const out: Record<string, unknown> = { ...remote };
  for (const key of new Set([...Object.keys(local), ...Object.keys(base)])) {
    if (same(local[key], base[key])) continue;
    if (local[key] === undefined) delete out[key];
    else out[key] = local[key];
  }
  return out;
}

export function mergeAccount(base: AccountData | null, local: AccountData, remote: AccountData | null): AccountData {
  const out: AccountData = {};
  for (const name of new Set([...Object.keys(remote || {}), ...Object.keys(local)])) {
    out[name] = mergeSection(name, base?.[name], local[name], remote?.[name]);
  }
  return out;
}
