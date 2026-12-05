/*
 * S11-B9d1 (B9c review b): the platform banner never makes a store page wait. A small in-process copy per store, kept about a minute; pure (the clock,
 * the loader and the background runner are given), so a check covers it without a server.
 *
 *   fresh copy (younger than ttl)     answered at once
 *   stale copy                        answered at once, and refreshed in the background
 *   no copy                           the loader is given a very short moment (coldWaitMs); if it is not done, the page goes on without a banner and the
 *                                     answer is kept for the next page when it arrives
 *   the loader fails                  the old copy stays; with no copy there is no banner
 *
 * An answer of null ("no banner") is a real answer and replaces the copy, so switching the banner off is seen within about a minute. A copy nobody could
 * refresh for maxStaleMs is dropped, so a banner cannot outlive a long outage by days.
 */

export interface StaleCacheOptions<T> {
  load: (key: string) => Promise<T | null>;
  ttlMs?: number;
  coldWaitMs?: number;
  maxStaleMs?: number;
  maxEntries?: number;
  now?: () => number;
  /** Keeps a refresh alive after the answer has gone (next/server's after in the storefront). */
  inBackground?: (work: () => Promise<void>) => void;
}

interface Entry<T> {
  value: T | null;
  at: number;
}

export function createStaleCache<T>(options: StaleCacheOptions<T>): (key: string) => Promise<T | null> {
  const ttlMs = options.ttlMs ?? 60_000;
  const coldWaitMs = options.coldWaitMs ?? 250;
  const maxStaleMs = options.maxStaleMs ?? 6 * 60 * 60_000;
  const maxEntries = options.maxEntries ?? 5_000;
  const now = options.now ?? Date.now;
  const inBackground = options.inBackground ?? ((work) => void work());
  const entries = new Map<string, Entry<T>>();
  const running = new Map<string, Promise<void>>();

  /** One load per key at a time. A failure keeps what is there. */
  const refresh = (key: string): Promise<void> => {
    const current = running.get(key);
    if (current) return current;
    const work = options
      .load(key)
      .then((value) => {
        if (!entries.has(key) && entries.size >= maxEntries) entries.delete(entries.keys().next().value as string);
        entries.set(key, { value, at: now() });
      })
      .catch(() => undefined)
      .finally(() => {
        running.delete(key);
      });
    running.set(key, work);
    return work;
  };

  return async (key) => {
    const entry = entries.get(key);
    if (entry && now() - entry.at < ttlMs) return entry.value;
    if (entry && now() - entry.at < maxStaleMs) {
      inBackground(() => refresh(key));
      return entry.value;
    }
    // Too old to trust: a long outage must not keep an old banner up.
    if (entry) entries.delete(key);
    const work = refresh(key);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = await Promise.race([work.then(() => true), new Promise<boolean>((resolve) => (timer = setTimeout(() => resolve(false), coldWaitMs)))]);
    clearTimeout(timer);
    if (!done) {
      inBackground(() => work);
      return null;
    }
    return entries.get(key)?.value ?? null;
  };
}
