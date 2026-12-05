"use client";

import { createContext, useContext } from "react";
import type { CategoryVM, NavLinkVM, ProductCardVM, StoreVM } from "@markaz/storefront-data";
import type { ToastMessage } from "../ui/toast";

/*
 * What the Layout was given and every page may use: the store, the catalogue cards and categories (for recommendations and menus; pages get no chrome of
 * their own), the footer's links (so a page can point at the store's own policy pages), and the panels a page can open. Nothing is fetched here.
 */
export interface MilliStore {
  store: StoreVM | null;
  products: ProductCardVM[];
  categories: CategoryVM[];
  helpLinks: NavLinkVM[];
  /** The theme demo with no store logo: the theme's own wordmark stands in. A live store without a logo shows its name. */
  showWordmark: boolean;
  openCart: () => void;
  openQuickView: (product: ProductCardVM) => void;
  toast: (message: ToastMessage) => void;
}

const MilliContext = createContext<MilliStore>({ store: null, products: [], categories: [], helpLinks: [], showWordmark: false, openCart: () => {}, openQuickView: () => {}, toast: () => {} });

export const MilliProvider = MilliContext.Provider;
export const useMilli = (): MilliStore => useContext(MilliContext);
