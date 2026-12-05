"use client";

import React, { useEffect, useMemo } from "react";
import { cartStorageKey, createStorefrontCartStore, DEMO_CART_KEY, DEMO_CART_STORE } from "./cart-store";
import { CardAvailableProvider, CartStoreProvider, CodAvailableProvider, DEMO_FAVOURITES_STORE, DEMO_RECENT_STORE, FavouritesStoreProvider, OrderTransportProvider, RecentStoreProvider, SearchStoreProvider, TrackerProvider, DEMO_SEARCH_STORE } from "./context";
import { createRecentStore, recentKey, searchKey } from "../domain/recently-viewed";
import { browserSend, createStoreTracker, doNotTrackOn } from "../domain/analytics";
import { createFavouritesStore, favouritesKey } from "../domain/favourites";
import { createBffTransport } from "../transport/remote";
import { createMockTransport, mockTransport } from "../transport/mock";
import type { MockFixtures } from "../transport/mock";
import type { OrderTransport } from "../transport/types";

/**
 * Mounts a storefront's client data. With a store key, the cart is kept for that store and orders go through the
 * same-origin BFF. Without one, the storefront runs on the demo cart and fixtures. A live store's layout mounts this
 * once, with the store's id as the key.
 */
export function StorefrontProvider({
  storeKey,
  demoFixtures,
  cardEnabled = false,
  codEnabled = true,
  preview = false,
  demoScope,
  children,
}: {
  storeKey?: string;
  /** From the store's answer: whether a card payment can be taken. */
  cardEnabled?: boolean;
  /** From the store's answer: whether cash on delivery is on. A store may switch it off (card only). */
  codEnabled?: boolean;
  /** A seller's preview of this store. It gets a cart of its own. */
  preview?: boolean;
  /** Which demo this is, so demo themes do not share a cart. */
  demoScope?: string;
  /** A theme's own demo catalogue. Orders placed in the demo are checked against it. Ignored for a live store. */
  demoFixtures?: MockFixtures;
  children: React.ReactNode;
}) {
  const cart = useMemo(() => {
    const key = cartStorageKey({ storeKey, preview, demoScope });
    return key === DEMO_CART_KEY ? DEMO_CART_STORE : createStorefrontCartStore(key);
  }, [storeKey, preview, demoScope]);
  const favourites = useMemo(() => (storeKey ? createFavouritesStore(favouritesKey(storeKey)) : DEMO_FAVOURITES_STORE), [storeKey]);
  const recent = useMemo(() => (storeKey ? createRecentStore(recentKey(storeKey)) : DEMO_RECENT_STORE), [storeKey]);
  const searches = useMemo(() => (storeKey ? createRecentStore(searchKey(storeKey)) : DEMO_SEARCH_STORE), [storeKey]);
  const hasDemoFixtures = Boolean(demoFixtures);
  const transport = useMemo<OrderTransport>(
    () => (storeKey ? createBffTransport() : demoFixtures ? createMockTransport(demoFixtures) : mockTransport),
    // Keyed on presence: the fixtures are static, and a new object identity must not drop the demo's in-memory orders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [storeKey, hasDemoFixtures],
  );

  // Sprint 8 (S8-B6): anonymous counters of a live store; nothing for a demo or a preview. The visit is counted once per browser session.
  const tracker = useMemo(
    () =>
      createStoreTracker({
        storeKey,
        preview,
        doNotTrack: () => doNotTrackOn({ navigator: globalThis.navigator as { doNotTrack?: string | null }, window: globalThis as { doNotTrack?: string | null } }),
        storage: () => globalThis.sessionStorage,
        send: browserSend(),
      }),
    [storeKey, preview],
  );
  useEffect(() => {
    tracker.visit();
  }, [tracker]);

  return (
    <TrackerProvider value={tracker}>
    <OrderTransportProvider value={transport}>
      <CartStoreProvider value={cart}>
        <FavouritesStoreProvider value={favourites}>
          <RecentStoreProvider value={recent}>
          <SearchStoreProvider value={searches}>
          <CardAvailableProvider value={cardEnabled}>
            <CodAvailableProvider value={codEnabled}>{children}</CodAvailableProvider>
          </CardAvailableProvider>
          </SearchStoreProvider>
          </RecentStoreProvider>
        </FavouritesStoreProvider>
      </CartStoreProvider>
    </OrderTransportProvider>
    </TrackerProvider>
  );
}
/* @theme-integration-patch:provider */
