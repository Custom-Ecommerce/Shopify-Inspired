"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ProductCardVM } from "@markaz/storefront-data";
import type { StoreLayoutProps } from "@markaz/storefront-theme-kit";
import { Announcement } from "./components/announcement";
import { CartDrawer } from "./components/cart-drawer";
import { Footer } from "./components/footer";
import { Header, UtilityRow } from "./components/header";
import { QuickView } from "./components/quick-view";
import { SearchPanel } from "./components/search-panel";
import { RangProvider, type RangStore } from "./components/store-context";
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
  const context = useMemo<RangStore>(
    () => ({ store, products: chrome?.products ?? [], categories: chrome?.categories ?? [], helpLinks: footer.links, showWordmark: mode === "demo" && !store.logoUrl, openCart, openQuickView: setQuick, toast: show }),
    [store, chrome, footer, mode, openCart, show],
  );

  return (
    <RangProvider value={context}>
      <div lang={lang} dir={dir} className="flex min-h-dvh flex-col bg-background font-sans text-body text-foreground">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-(--z-toast) focus:rounded-soft focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">
          Skip to content
        </a>
        <Announcement store={store} />
        {/* The utility row leaves out what the header row below already links. */}
        <UtilityRow store={store} pages={footer.links.filter((page) => !nav.links.some((link) => link.href === page.href))} />
        <Header store={store} links={nav.links} pages={footer.links} onSearch={() => setSearchOpen(true)} />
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
    </RangProvider>
  );
}
