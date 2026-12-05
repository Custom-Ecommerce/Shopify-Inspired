"use client";

import { useCallback, useSyncExternalStore } from "react";
import { NO_RECENT } from "../domain/recently-viewed";
import { useSearchStoreApi } from "./context";

export interface UseRecentSearchesResult {
  /** Newest first. Empty on the server and in the first client render. */
  terms: readonly string[];
  add: (term: string) => void;
  clear: () => void;
}

const serverTerms = (): readonly string[] => NO_RECENT;

/** The words this shopper searched for on this store, kept in their browser only. A theme never touches storage itself. */
export function useRecentSearches(limit = 5): UseRecentSearchesResult {
  const store = useSearchStoreApi();
  const all = useSyncExternalStore(store.subscribe, store.getIds, serverTerms);
  const add = useCallback((term: string) => store.record(term.trim()), [store]);
  const clear = useCallback(() => store.prune(store.getIds()), [store]);
  return { terms: all.length > limit ? all.slice(0, limit) : all, add, clear };
}
