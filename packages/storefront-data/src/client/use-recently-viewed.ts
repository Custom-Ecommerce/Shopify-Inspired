"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { loadFavouriteProducts } from "../domain/favourites";
import { NO_RECENT } from "../domain/recently-viewed";
import { toProductCardVM } from "../view-models/product-card";
import type { ProductCardVM } from "../view-models/product-card";
import { useOrderTransport, useRecentStoreApi } from "./context";

export interface UseRecentlyViewedResult {
  /** Newest first, without the product being looked at. Empty on the server, in the first render and while the lookup runs. */
  products: ProductCardVM[];
}

const serverIds = (): readonly string[] => NO_RECENT;

/** Records `currentId` (the product page being shown) and answers the OTHER products this shopper looked at, up to `limit`. */
export function useRecentlyViewed(currentId: string | null, limit = 4): UseRecentlyViewedResult {
  const store = useRecentStoreApi();
  const transport = useOrderTransport();
  const ids = useSyncExternalStore(store.subscribe, store.getIds, serverIds);
  const [products, setProducts] = useState<ProductCardVM[]>([]);

  useEffect(() => {
    if (currentId) store.record(currentId);
  }, [store, currentId]);

  const key = ids.filter((id) => id !== currentId).slice(0, limit).join(",");

  useEffect(() => {
    if (key === "") {
      setProducts([]);
      return;
    }
    let current = true;
    loadFavouriteProducts(transport, key.split(",")).then(
      (result) => {
        if (!current) return;
        setProducts(result.products.map((product) => toProductCardVM(product)));
        if (result.missing.length > 0) store.prune(result.missing);
      },
      () => {
        // An outage hides the row; it never prunes.
        if (current) setProducts([]);
      },
    );
    return () => {
      current = false;
    };
  }, [key, store, transport]);

  return { products };
}
