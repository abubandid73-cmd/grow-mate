import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountData, mergeSection, same } from '../services/accountMerge';
import { syncAccount, watchAccount } from '../services/accountSync';

const SAVE_DELAY_MS = 1500;
const RETRY_MS = 30_000;

/**
 * Keeps `data` the same here and on the server. Changes are saved shortly after they are made;
 * without internet they wait on the phone and are merged later.
 */
export function useAccountSync({
  uid, active, data, savedBase, apply,
}: {
  uid: string;
  active: boolean;
  data: AccountData;
  /** What this phone and the server last agreed on, from the phone's storage. */
  savedBase: AccountData | null;
  apply: (changed: AccountData) => void;
}) {
  const base = useRef(savedBase);
  const current = useRef(data);
  current.current = data;
  const applyRef = useRef(apply);
  applyRef.current = apply;
  const activeRef = useRef(active);
  activeRef.current = active;
  const paused = useRef(false);
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  const retry = useRef<number | undefined>(undefined);
  /** Grows with every sync; the caller then stores `base`. */
  const [version, setVersion] = useState(0);

  const run = useCallback((): Promise<void> => {
    if (running.current) {
      again.current = true;
      return running.current;
    }
    if (paused.current || !uid) return Promise.resolve();
    window.clearTimeout(retry.current);
    const work = async () => {
      const sent = JSON.parse(JSON.stringify(current.current)) as AccountData;
      try {
        const merged = await syncAccount(uid, base.current, sent);
        if (paused.current) return;
        const changed: AccountData = {};
        for (const [name, value] of Object.entries(merged)) {
          const now = current.current[name];
          if (now === undefined) continue;
          // Edits made while we were talking to the server stay, on top of the merged copy.
          const next = mergeSection(name, sent[name], now, value);
          if (!same(next, now)) changed[name] = next;
        }
        base.current = merged;
        current.current = { ...current.current, ...changed };
        if (Object.keys(changed).length) applyRef.current(changed);
        setVersion((v) => v + 1);
      } catch (err) {
        console.warn('[account] not saved yet', err);
        if (activeRef.current) retry.current = window.setTimeout(() => activeRef.current && void run(), RETRY_MS);
      }
    };
    running.current = work().finally(() => {
      running.current = null;
      if (again.current) {
        again.current = false;
        if (activeRef.current) void run();
      }
    });
    return running.current;
  }, [uid]);

  const isDirty = () => {
    const known = base.current;
    return !known || Object.keys(current.current).some((name) => !same(current.current[name], known[name]));
  };

  // First sync after sign-in, and whenever another phone saves something.
  useEffect(() => {
    if (!active || !uid) return;
    void run();
    const stop = watchAccount(uid, async (remote) => {
      await running.current; // Our own save shows up here too, before we know it is done.
      const known = base.current;
      if (known && Object.keys(remote).every((name) => same(remote[name], known[name]))) return;
      void run();
    });
    const catchUp = () => {
      if (isDirty()) void run();
    };
    window.addEventListener('online', catchUp);
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      stop();
      window.clearTimeout(retry.current);
      window.removeEventListener('online', catchUp);
      document.removeEventListener('visibilitychange', catchUp);
    };
  }, [active, uid, run]);

  useEffect(() => {
    if (!active || !isDirty()) return;
    const id = window.setTimeout(() => void run(), SAVE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [active, data, version, run]);

  return {
    base,
    version,
    synced: version > 0,
    /** Save now, for example before signing out. */
    flush: useCallback(() => (isDirty() ? run() : Promise.resolve()), [run]),
    /** No more writes: the account is being deleted. */
    pause: useCallback((on: boolean) => {
      paused.current = on;
    }, []),
  };
}
