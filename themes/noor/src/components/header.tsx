"use client";

import { ArrowLeft, ChevronRight, Heart, Menu, MessageCircle, Moon, PackageSearch, Search, ShoppingBag, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { storePaths, useCart, whatsappHref, type NavLinkVM, type StoreVM } from "@markaz/storefront-data";
import { useColorMode, useFavourites } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";
import { SocialLinks } from "./social";
import { useNoor } from "./store-context";
import { Wordmark } from "./wordmark";

/*
 * Noor's header, Prestige's layout: "Menu" and "Search" on the left, the store centred, "Favourites" and "Cart" on the right, all as quiet words (icons on a
 * phone). Over a full-width picture it has no ground and its words are white (noor.css, [data-noor-header]); after 40px it turns solid with a hair line.
 */

const tool = "relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-small transition-opacity duration-(--duration-base) hover:opacity-70 active:opacity-50";
/* The reference's icons: 22 on phones, 24 from tablet. */
const icon = "size-5.5 md:size-6";

function Count({ value }: { value: number }) {
  return value > 0 ? (
    <span aria-hidden className="absolute end-0 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-count font-semibold text-primary-foreground md:hidden">
      {value > 99 ? "99+" : value}
    </span>
  ) : null;
}

export function Logo({ store, onClick }: { store: StoreVM; onClick?: () => void }) {
  const { showWordmark } = useNoor();
  return (
    <Link href="/" onClick={onClick} aria-label={store.name + ", home"} className="inline-flex min-h-11 max-w-40 items-center justify-center md:max-w-60">
      {store.logoUrl ? (
        <img src={store.logoUrl} alt={store.name} className="max-h-8 w-auto max-w-full object-contain md:max-h-9" />
      ) : showWordmark ? (
        <Wordmark className="h-4 w-auto max-w-full md:h-5" />
      ) : (
        <span dir="auto" className="truncate font-heading text-logo">
          {store.name}
        </span>
      )}
    </Link>
  );
}

/*
 * The menu: a drawer from the left. "Shop" opens a second panel with the categories and one large picture, that of the category under the pointer or the
 * keyboard. Wide windows set the panel beside the first one; narrow ones replace it, with "Back".
 */
function MenuDrawer({ open, onOpenChange, links, pages }: { open: boolean; onOpenChange: (open: boolean) => void; links: NavLinkVM[]; pages: NavLinkVM[] }) {
  const { store, categories } = useNoor();
  const { drawn, setMode } = useColorMode(store?.themeConfig?.colorMode ?? "light");
  const [shop, setShop] = useState(false);
  const [at, setAt] = useState(0);
  const close = () => onOpenChange(false);
  useEffect(() => {
    if (!open) {
      setShop(false);
      setAt(0);
    }
  }, [open]);
  const featured = categories[at] ?? categories[0];
  const row = "flex min-h-14 w-full items-center justify-between gap-3 border-b border-border text-start text-body decoration-1 underline-offset-6 hover:underline";
  const small = "flex min-h-11 w-full items-center gap-3 text-start text-small hover:text-foreground hover:underline";
  const ModeIcon = drawn === "dark" ? Sun : Moon;

  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="left" title="Menu" hideTitle className={shop ? "sm:w-100 lg:w-200" : undefined}>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Menu" className={cn("min-h-0 w-full shrink-0 overflow-y-auto px-6 pt-18 pb-8 lg:w-100", shop && "max-lg:hidden")}>
          <ul>
            <li>
              {categories.length > 0 ? (
                <button type="button" aria-expanded={shop} onClick={() => setShop((value) => !value)} className={row}>
                  Shop
                  <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
                </button>
              ) : (
                <Link href={storePaths.catalog} onClick={close} className={row}>
                  Shop
                </Link>
              )}
            </li>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className={row}>
                  <span dir="auto">{link.label}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href={storePaths.favourites} onClick={close} className={row}>
                Favourites
                <Heart aria-hidden className="size-4" />
              </Link>
            </li>
          </ul>
          <ul className="pt-6 text-muted-foreground">
            {/* One way to each page: what a row above already offers is not listed again. */}
            {links.some((link) => link.href === storePaths.track()) ? null : (
              <li>
                <Link href={storePaths.track()} onClick={close} className={small}>
                  <PackageSearch aria-hidden className="size-4" /> Track your order
                </Link>
              </li>
            )}
            {pages
              .filter((page) => page.href !== storePaths.track() && !links.some((link) => link.href === page.href))
              .map((page) => (
                <li key={page.href}>
                  <Link href={page.href} onClick={close} className={small}>
                    <span dir="auto">{page.label}</span>
                  </Link>
                </li>
              ))}
            {store?.contact?.whatsapp ? (
              <li>
                <a href={whatsappHref(store.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={small}>
                  <MessageCircle aria-hidden className="size-4" /> Ask on WhatsApp
                </a>
              </li>
            ) : null}
            <li>
              <button type="button" onClick={() => setMode(drawn === "dark" ? "light" : "dark")} className={small}>
                <ModeIcon aria-hidden className="size-4" /> {drawn === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </li>
          </ul>
          {store ? <SocialLinks social={store.social} className="pt-4" /> : null}
        </nav>

        {shop ? (
          <div className="min-h-0 w-full shrink-0 overflow-y-auto px-6 pt-18 pb-8 animate-fade lg:w-100 lg:border-s lg:border-border">
            <button type="button" onClick={() => setShop(false)} className="mb-2 inline-flex min-h-11 items-center gap-2 text-small lg:hidden">
              <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" /> Back
            </button>
            <ul>
              <li>
                <Link href={storePaths.catalog} onClick={close} className="flex min-h-11 items-center text-body n-align-page hover:underline">
                  All products
                </Link>
              </li>
              {categories.map((category, index) => (
                <li key={category.id}>
                  <Link href={category.href} onClick={close} onMouseEnter={() => setAt(index)} onFocus={() => setAt(index)} className="flex min-h-11 items-center text-body hover:underline">
                    <span dir="auto">{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {featured?.image ? (
              <Link href={featured.href} onClick={close} className="mt-6 block max-w-72">
                <Picture key={featured.id} image={featured.image} label={featured.name} sizes="300px" className="animate-fade" />
                <span dir="auto" className="block pt-3 text-center text-small n-link">
                  {featured.name}
                </span>
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}

/** Checkout has its own plain header: the store, and the way back to the cart. Nothing else to wander off to. */
export function CheckoutHeader({ store }: { store: StoreVM }) {
  return (
    <header data-noor-header className="flex h-(--header-h) items-center justify-between gap-4 border-b border-border bg-background px-5 md:px-8 xl:px-12">
      <Logo store={store} />
      <Link href={storePaths.cart} className="inline-flex min-h-11 items-center text-small n-link">
        Back to cart
      </Link>
    </header>
  );
}

/** The header turns solid after 40px. Two thresholds, so it cannot flicker around one. */
function useAtTop(): boolean {
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const update = () => setAtTop((was) => (was ? window.scrollY <= 40 : window.scrollY <= 4));
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return atTop;
}

export function Header({ store, links, pages, onSearch }: { store: StoreVM; links: NavLinkVM[]; pages: NavLinkVM[]; onSearch: () => void }) {
  const { itemCount } = useCart();
  const { ids } = useFavourites();
  const { openCart } = useNoor();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const atTop = useAtTop();
  useEffect(() => setMenu(false), [pathname]);
  const plain = links.filter((link) => link.href !== storePaths.catalog && link.href !== "/").slice(0, 4);

  return (
    <header data-noor-header data-top={atTop || undefined} className="sticky top-0 z-(--z-header) h-(--header-h) border-b border-border bg-background text-foreground transition-[background-color,color,border-color] duration-(--duration-base)">
      <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 md:px-8 xl:px-12">
        <div className="flex min-w-0 items-center gap-1 md:gap-6">
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenu(true)} className={tool}>
            <Menu aria-hidden className={icon} />
            <span aria-hidden className="max-md:hidden">
              Menu
            </span>
          </button>
          <button type="button" aria-label="Search" aria-haspopup="dialog" onClick={onSearch} className={tool}>
            <Search aria-hidden className={icon} />
            <span aria-hidden className="max-lg:hidden">
              Search
            </span>
          </button>
        </div>
        <div className="flex min-w-0 justify-center">
          <Logo store={store} />
        </div>
        <div className="flex min-w-0 items-center justify-end gap-1 md:gap-6">
          <Link href={storePaths.favourites} aria-label={"Favourites" + (ids.length > 0 ? ", " + ids.length + " saved" : "")} className={cn(tool, "max-[359px]:hidden")}>
            <Heart aria-hidden className={cn(icon, "lg:hidden")} />
            <span aria-hidden className="max-lg:hidden">
              Favourites{ids.length > 0 ? " (" + ids.length + ")" : ""}
            </span>
          </Link>
          <button type="button" aria-label={"Open cart, " + itemCount + (itemCount === 1 ? " item" : " items")} aria-haspopup="dialog" onClick={openCart} className={tool}>
            <ShoppingBag aria-hidden className={cn(icon, "md:hidden")} />
            <span aria-hidden className="whitespace-nowrap max-md:hidden">
              Cart ({itemCount})
            </span>
            <Count value={itemCount} />
          </button>
        </div>
      </div>
      <MenuDrawer open={menu} onOpenChange={setMenu} links={plain} pages={pages} />
    </header>
  );
}
