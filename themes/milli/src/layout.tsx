"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProductCardVM } from "@markaz/storefront-data";
import type { StoreLayoutProps } from "@markaz/storefront-theme-kit";
import { CartDrawer } from "./components/cart-drawer";
import { Footer } from "./components/footer";
import { Header } from "./components/header";
import { QuickView } from "./components/quick-view";
import { SearchPanel } from "./components/search-panel";
import { MilliProvider, type MilliStore } from "./components/store-context";
import { Toaster, useToastState } from "./ui/toast";

export function Layout({ store, nav, footer, chrome, mode, lang, dir, children }: StoreLayoutProps) {
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quick, setQuick] = useState<ProductCardVM | null>(null);
  const { toast, show, hide } = useToastState();
  const pathname = usePathname();

  useEffect(() => {
    setCartOpen(false);
    setSearchOpen(false);
    setQuick(null);
  }, [pathname]);

  // A toast from the page must not sit over the drawer's check-out button.
  const openCart = useCallback(() => {
    hide();
    setCartOpen(true);
  }, [hide]);
  const closeQuick = useCallback(() => setQuick(null), []);
  const context = useMemo<MilliStore>(
    () => ({ store, products: chrome?.products ?? [], categories: chrome?.categories ?? [], helpLinks: footer.links, showWordmark: mode === "demo" && !store.logoUrl, openCart, openQuickView: setQuick, toast: show }),
    [store, chrome, footer, mode, openCart, show],
  );
  const config = store.themeConfig;
  const announcement = config?.announcementEnabled === false ? null : config?.announcementText || store.announcement;

  return (
    <MilliProvider value={context}>
      <div lang={lang} dir={dir} className="flex min-h-dvh flex-col bg-background font-sans text-body text-foreground">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-(--z-toast) focus:rounded-soft focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">
          Skip to content
        </a>
        {announcement ? (
          <p dir="auto" className="flex min-h-9 items-center justify-center bg-announcement px-4 py-2 text-center text-caption font-semibold text-balance text-announcement-foreground">
            {announcement}
          </p>
        ) : null}
        <Header store={store} links={nav.links} onSearch={() => setSearchOpen(true)} />
        {/* A new page's content fades in once; nothing else on the page moves by itself. */}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 [&>*]:animate-fade">
          {children}
        </main>
        <Footer store={store} footer={footer} />
      </div>
      <SearchPanel open={searchOpen} onOpenChange={setSearchOpen} />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
      <QuickView
        card={quick}
        onClose={closeQuick}
        onAdded={() => {
          closeQuick();
          openCart();
        }}
      />
      <Toaster toast={toast} onDone={hide} />
    </MilliProvider>
  );
}
