"use client";

import { ChevronDown, Heart, Menu, MessageCircle, Moon, PackageSearch, Search, ShoppingBag, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { storePaths, useCart, whatsappHref, type CategoryVM, type NavLinkVM, type StoreVM } from "@markaz/storefront-data";
import { useColorMode, useFavourites } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";
import { Sheet } from "../ui/sheet";
import { SocialLinks } from "./social";
import { useRang } from "./store-context";
import { blockTone, Tile } from "./tile";
import { Wordmark } from "./wordmark";

/*
 * Rang's header: a utility row (the store's pages, social links, WhatsApp) that scrolls away, then a sticky row with the logo in the middle and the
 * navigation split on both sides. Over the home hero the sticky row is clear until the page scrolls (rang.css, [data-rang-header]).
 */

const iconButton = "relative inline-flex size-11 items-center justify-center rounded-full transition-colors duration-(--duration-fast) hover:bg-current/10";
const navItem =
  "relative inline-flex h-full min-h-11 items-center gap-1 px-2.5 text-small font-medium whitespace-nowrap xl:px-3.5 after:absolute after:inset-x-2.5 after:bottom-[calc(50%-1rem)] after:h-0.5 after:rounded-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-(--duration-base) after:ease-out-soft hover:after:scale-x-100 aria-[current=page]:after:scale-x-100 aria-expanded:after:scale-x-100 rtl:after:origin-right xl:after:inset-x-3.5";

function Count({ value }: { value: number }) {
  return value > 0 ? (
    <span key={value} aria-hidden className="absolute end-0 top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-count font-bold text-primary-foreground animate-pop">
      {value > 99 ? "99+" : value}
    </span>
  ) : null;
}

function Logo({ store }: { store: StoreVM }) {
  const { showWordmark } = useRang();
  return (
    <Link href="/" className="inline-flex min-h-11 max-w-44 items-center justify-center md:max-w-60">
      {store.logoUrl ? (
        <img src={store.logoUrl} alt={store.name} className="max-h-9 w-auto max-w-full object-contain" />
      ) : showWordmark ? (
        <Wordmark className="h-7 w-auto max-w-full md:h-8" />
      ) : (
        <span dir="auto" className="truncate font-heading text-logo font-extrabold tracking-tight">
          {store.name}
        </span>
      )}
    </Link>
  );
}

/** One category column of the mega menu: its tile, three of its products, and the way to all of it. */
function MegaColumn({ category, index, onPick }: { category: CategoryVM; index: number; onPick: () => void }) {
  const { products } = useRang();
  // Three different names: a store may sell several things under one, and the list would read as a stutter.
  const some = products
    .filter((product) => (product.categories ?? []).some((entry) => entry.id === category.id))
    .filter((product, index, all) => all.findIndex((other) => other.title === product.title) === index)
    .slice(0, 3);
  return (
    <li className="min-w-0">
      <Tile fill={false} href={category.href} image={category.image} title={category.name} tone={blockTone(index)} ratio="aspect-[4/3]" size="small" onClick={onPick} sizes="220px" />
      <ul className="pt-2">
        {some.map((product) => (
          <li key={product.id}>
            <Link href={storePaths.product(product.slug)} onClick={onPick} className="flex min-h-9 items-center text-small text-muted-foreground hover:text-foreground">
              <span dir="auto" className="truncate">
                {product.title}
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link href={category.href} onClick={onPick} className="flex min-h-9 items-center text-small font-bold underline underline-offset-4">
            <span dir="auto" className="truncate">
              All {category.name}
            </span>
          </Link>
        </li>
      </ul>
    </li>
  );
}

/** The full-width panel under "Shop". Opens on hover, focus or click; Escape closes. */
function MegaItem() {
  const { categories } = useRang();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closing = useRef<number | undefined>(undefined);
  /* Set while Escape hands focus back to "Shop", so that focus does not open the panel again. */
  const returning = useRef(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const columns = categories.slice(0, 5);
  const hasPanel = columns.length > 0;
  const show = () => {
    window.clearTimeout(closing.current);
    setOpen(true);
  };
  // A short pause before closing, so a pointer crossing to the panel does not lose it.
  const hideSoon = () => {
    closing.current = window.setTimeout(() => setOpen(false), 140);
  };
  const close = () => setOpen(false);
  return (
    <li
      className="flex h-full items-center"
      data-open={open || undefined}
      onMouseEnter={show}
      onMouseLeave={hideSoon}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && close()}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        close();
        if (document.activeElement === trigger.current) return;
        returning.current = true;
        trigger.current?.focus();
      }}
    >
      <Link
        ref={trigger}
        href={storePaths.catalog}
        aria-expanded={hasPanel ? open : undefined}
        onFocus={() => {
          if (returning.current) returning.current = false;
          else show();
        }}
        onClick={close}
        className={navItem}
      >
        Shop
        {hasPanel ? <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-(--duration-base)", open && "rotate-180")} /> : null}
      </Link>
      {hasPanel && open ? (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-dvh bg-overlay animate-fade" />
          <div data-rang-panel className="absolute inset-x-0 top-full max-h-[calc(100dvh-8rem)] overflow-y-auto bg-popover text-popover-foreground shadow-md duration-(--duration-fast) ease-out-soft animate-in fade-in-0 slide-in-from-top-2">
            <div className="r-wrap py-7">
              <ul className="grid grid-cols-5 gap-5">
                {columns.map((category, index) => (
                  <MegaColumn key={category.id} category={category} index={index} onPick={close} />
                ))}
              </ul>
              <Link href={storePaths.catalog} onClick={close} className="mt-4 inline-flex min-h-11 items-center text-small font-bold underline underline-offset-4">
                All products{categories.length > columns.length ? " and categories" : ""}
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </li>
  );
}

/** The phone menu: rows with a rule between, "Shop" opening in place with category tiles, then pages, links and the light or dark switch. */
function MobileMenu({ open, onOpenChange, links, pages }: { open: boolean; onOpenChange: (open: boolean) => void; links: NavLinkVM[]; pages: NavLinkVM[] }) {
  const { store, categories } = useRang();
  const { drawn, setMode } = useColorMode(store?.themeConfig?.colorMode ?? "light");
  const [shop, setShop] = useState(false);
  const close = () => onOpenChange(false);
  useEffect(() => {
    if (!open) setShop(false);
  }, [open]);
  const row = "flex min-h-14 w-full items-center justify-between gap-3 border-b border-border text-start text-h4";
  const small = "flex min-h-11 w-full items-center gap-3 text-start text-small font-semibold";
  const ModeIcon = drawn === "dark" ? Sun : Moon;
  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="left" title="Menu" hideTitle>
      <nav aria-label="Menu" className="min-h-0 flex-1 overflow-y-auto px-5 pt-16 pb-8">
        <ul>
          <li>
            {categories.length > 0 ? (
              <button type="button" aria-expanded={shop} onClick={() => setShop((value) => !value)} className={row}>
                Shop
                <ChevronDown aria-hidden className={cn("size-5 transition-transform duration-(--duration-base)", shop && "rotate-180")} />
              </button>
            ) : (
              <Link href={storePaths.catalog} onClick={close} className={row}>
                Shop
              </Link>
            )}
            {shop ? (
              <div className="border-b border-border py-4 animate-fade">
                <ul className="grid grid-cols-2 gap-3">
                  {categories.map((category, index) => (
                    <li key={category.id} className="min-w-0">
                      <Tile href={category.href} image={category.image} title={category.name} tone={blockTone(index)} ratio="aspect-square" size="small" onClick={close} sizes="160px" />
                    </li>
                  ))}
                </ul>
                <Link href={storePaths.catalog} onClick={close} className="mt-2 inline-flex min-h-11 items-center text-small font-bold underline underline-offset-4">
                  All products
                </Link>
              </div>
            ) : null}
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
              <Heart aria-hidden className="size-5" />
            </Link>
          </li>
        </ul>
        <ul className="pt-4">
          {/* One way to each page: what a row above already offers is not listed again. */}
          {links.some((link) => link.href === storePaths.track()) ? null : (
            <li>
              <Link href={storePaths.track()} onClick={close} className={small}>
                <PackageSearch aria-hidden className="size-5" /> Track your order
              </Link>
            </li>
          )}
          {pages
            .filter((page) => page.href !== storePaths.track() && !links.some((link) => link.href === page.href))
            .map((page) => (
              <li key={page.href}>
                <Link href={page.href} onClick={close} className={cn(small, "text-muted-foreground")}>
                  <span dir="auto">{page.label}</span>
                </Link>
              </li>
            ))}
          {store?.contact?.whatsapp ? (
            <li>
              <a href={whatsappHref(store.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={small}>
                <MessageCircle aria-hidden className="size-5" /> Ask on WhatsApp
              </a>
            </li>
          ) : null}
          <li>
            <button type="button" onClick={() => setMode(drawn === "dark" ? "light" : "dark")} className={small}>
              <ModeIcon aria-hidden className="size-5" /> {drawn === "dark" ? "Light mode" : "Dark mode"}
            </button>
          </li>
        </ul>
        {store ? (
          <div className="pt-4">
            <SocialLinks social={store.social} />
          </div>
        ) : null}
      </nav>
    </Sheet>
  );
}

/** The sticky row turns solid after 40px. Two thresholds, so it cannot flicker around one. */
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

/** The utility row (1024+): the store's own pages, then its social links and WhatsApp number. Hidden when there is nothing to put in it. */
export function UtilityRow({ store, pages }: { store: StoreVM; pages: NavLinkVM[] }) {
  const contact = store.contact;
  const social = store.social && (store.social.facebook || store.social.instagram || store.social.tiktok || store.social.whatsapp);
  if (pages.length === 0 && !social && !contact?.whatsapp) return null;
  return (
    <div data-rang-utility className="hidden border-b border-border bg-background lg:block">
      <div className="r-wrap flex h-8 items-center justify-between gap-6">
        <ul className="flex min-w-0 items-center gap-5">
          {pages.slice(0, 4).map((page) => (
            <li key={page.href}>
              <Link href={page.href} className="-my-1.5 inline-flex min-h-tap items-center text-caption font-semibold text-muted-foreground hover:text-foreground">
                <span dir="auto" className="max-w-40 truncate">
                  {page.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex shrink-0 items-center gap-4">
          <SocialLinks social={store.social} compact />
          {contact?.whatsapp ? (
            <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="-my-1.5 inline-flex min-h-tap items-center gap-2 text-caption font-bold">
              <MessageCircle aria-hidden className="size-4" /> WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Header({ store, links, pages, onSearch }: { store: StoreVM; links: NavLinkVM[]; pages: NavLinkVM[]; onSearch: () => void }) {
  const { itemCount } = useCart();
  const { ids } = useFavourites();
  const { openCart, categories } = useRang();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const atTop = useAtTop();
  useEffect(() => setMenu(false), [pathname]);
  const plain = links.filter((link) => link.href !== storePaths.catalog && link.href !== "/");

  const search = (
    <button type="button" aria-label="Search" aria-haspopup="dialog" onClick={onSearch} className={iconButton}>
      <Search aria-hidden className="size-6" />
    </button>
  );

  return (
    <header data-rang-header data-top={atTop || undefined} className="sticky top-0 z-(--z-header) h-(--header-h) border-b border-border bg-background text-foreground transition-[background-color,color,border-color] duration-(--duration-base)">
      <div className="r-wrap grid h-full grid-cols-[1fr_auto_1fr] items-center gap-2 max-md:px-1.5">
        <div className="flex h-full min-w-0 items-center">
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenu(true)} className={cn(iconButton, "lg:hidden")}>
            <Menu aria-hidden className="size-6" />
          </button>
          {search}
          <nav aria-label="Categories" className="hidden h-full min-w-0 lg:block">
            <ul className="flex h-full items-center">
              <MegaItem />
              {categories.slice(0, 2).map((category) => (
                <li key={category.id} className="hidden h-full items-center xl:flex">
                  <Link href={category.href} aria-current={pathname === category.href ? "page" : undefined} className={navItem}>
                    <span dir="auto" className="max-w-36 truncate">
                      {category.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex min-w-0 justify-center">
          <Logo store={store} />
        </div>
        <div className="flex h-full min-w-0 items-center justify-end">
          <nav aria-label="Main" className="hidden h-full min-w-0 lg:block">
            <ul className="flex h-full items-center">
              {plain.slice(0, 3).map((link) => (
                <li key={link.href} className="flex h-full items-center">
                  <Link href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={navItem}>
                    <span dir="auto" className="max-w-32 truncate">
                      {link.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link href={storePaths.favourites} aria-label={"Favourites" + (ids.length > 0 ? ", " + ids.length + " saved" : "")} className={cn(iconButton, "hidden lg:inline-flex")}>
            <Heart aria-hidden className="size-6" />
            <Count value={ids.length} />
          </Link>
          <button type="button" aria-label={"Open cart, " + itemCount + (itemCount === 1 ? " item" : " items")} aria-haspopup="dialog" onClick={openCart} className={iconButton}>
            <ShoppingBag aria-hidden className="size-6" />
            <Count value={itemCount} />
          </button>
        </div>
      </div>
      <MobileMenu open={menu} onOpenChange={setMenu} links={plain} pages={pages} />
    </header>
  );
}
