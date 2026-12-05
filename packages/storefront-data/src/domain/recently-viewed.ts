/*
 * Sprint 11 (Milli): the products a shopper looked at, in this browser, one list per store, newest first. Ids only (never a price or a title), so the list
 * cannot go stale. Pure apart from the storage it is handed. A theme reads it through useRecentlyViewed and never touches storage itself.
 */

export const RECENT_MAX = 12;
const VERSION = 1;
const KEY_PREFIX = "markaz-recent:";

export const DEMO_RECENT_KEY = KEY_PREFIX + "demo";
export const recentKey = (storeKey: string): string => KEY_PREFIX + storeKey;
/** S11-B6b: the same list shape keeps a shopper's recent search words, under keys of their own. */
const SEARCH_PREFIX = "markaz-searches:";
export const DEMO_SEARCH_KEY = SEARCH_PREFIX + "demo";
export const searchKey = (storeKey: string): string => SEARCH_PREFIX + storeKey;

export type RecentStorage = Pick<Storage, "getItem" | "setItem">;

export interface RecentStore {
  /** A stable reference until the list changes. */
  getIds: () => readonly string[];
  subscribe: (listener: () => void) => () => void;
  /** Puts the id first; the oldest falls off after RECENT_MAX. */
  record: (productId: string) => void;
  /** Takes these ids off: products that are no longer for sale. */
  prune: (productIds: readonly string[]) => void;
}

export const NO_RECENT: readonly string[] = Object.freeze([]);

/** The new list after a view. Pure. */
export function withViewed(ids: readonly string[], productId: string): readonly string[] {
  if (productId === "") return ids;
  return [productId, ...ids.filter((id) => id !== productId)].slice(0, RECENT_MAX);
}

function parse(raw: string | null): readonly string[] {
  if (raw === null) return NO_RECENT;
  try {
    const { version, ids } = (JSON.parse(raw) ?? {}) as { version?: unknown; ids?: unknown };
    if (version !== VERSION || !Array.isArray(ids)) return NO_RECENT;
    return [...new Set(ids.filter((id): id is string => typeof id === "string" && id !== ""))].slice(0, RECENT_MAX);
  } catch {
    return NO_RECENT;
  }
}

function browserStorage(): RecentStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** One store's list. With no storage (private mode) the list lives in memory for the visit. */
export function createRecentStore(key: string, getStorage: () => RecentStorage | null = browserStorage): RecentStore {
  let ids: readonly string[] = NO_RECENT;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = (): void => {
    if (loaded) return;
    loaded = true;
    try {
      const storage = getStorage();
      if (storage) ids = parse(storage.getItem(key));
    } catch {
      // Keep what is in memory.
    }
  };
  const commit = (next: readonly string[]): void => {
    if (next.length === ids.length && next.every((id, index) => id === ids[index])) return;
    ids = next;
    try {
      getStorage()?.setItem(key, JSON.stringify({ version: VERSION, ids: next }));
    } catch {
      // The change stands for this visit.
    }
    for (const listener of listeners) listener();
  };

  return {
    getIds() {
      load();
      return ids;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    record(productId) {
      load();
      commit(withViewed(ids, productId));
    },
    prune(productIds) {
      load();
      const gone = new Set(productIds);
      commit(ids.filter((id) => !gone.has(id)));
    },
  };
}
