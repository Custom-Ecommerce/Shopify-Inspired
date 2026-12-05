"use client";

import { ArrowLeft, ChevronDown, ChevronRight, Heart, Menu, MessageCircle, Moon, PackageSearch, Search, ShoppingBag, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { storePaths, useCart, type NavLinkVM, type StoreVM, whatsappHref } from "@markaz/storefront-data";
import { useColorMode, useFavourites } from "@markaz/storefront-data/client";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";
import { Price } from "./price";
import { useMilli } from "./store-context";
import { Wordmark } from "./wordmark";

const iconButton = "relative inline-flex size-11 items-center justify-center rounded-full transition-colors duration-(--duration-fast) hover:bg-accent";
/* A line that grows under the current, hovered or open item. */
const navItem =
  "relative inline-flex h-full min-h-11 items-center gap-1 px-3 text-small font-semibold after:absolute after:inset-x-3 after:bottom-[calc(50%-0.85rem)] after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-(--duration-base) after:ease-out-soft hover:after:scale-x-100 aria-[current=page]:after:scale-x-100 aria-expanded:after:scale-x-100 rtl:after:origin-right";

function Count({ value }: { value: number }) {
  return value > 0 ? (
    <span key={value} aria-hidden className="absolute end-0.5 top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold text-primary-foreground ring-2 ring-background animate-pop">
      {value > 99 ? "99+" : value}
    </span>
  ) : null;
}

function Logo({ store }: { store: StoreVM }) {
  const { showWordmark } = useMilli();
  return (
    <Link href="/" className="inline-flex min-h-11 max-w-44 items-center md:max-w-56">
      {store.logoUrl ? (
        <img src={store.logoUrl} alt={store.name} className="max-h-9 w-auto max-w-full object-contain" />
      ) : showWordmark ? (
        <Wordmark className="h-5 w-auto max-w-full md:h-6" />
      ) : (
        <span dir="auto" className="truncate font-heading text-h3 md:text-[1.5rem]">
          {store.name}
        </span>
      )}
    </Link>
  );
}

/** The full-width panel under "Shop": every category with its count, and two picture tiles. Opens on hover, focus or click; Escape closes. */
function MegaItem() {
  const { categories } = useMilli();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closing = useRef<number | undefined>(undefined);
  /* Set while Escape hands focus back to "Shop", so that focus does not open the panel again. */
  const returning = useRef(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const tiles = categories.filter((category) => category.image).slice(0, 3);
  const hasPanel = categories.length > 0;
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
      <Link ref={trigger} href={storePaths.catalog} aria-expanded={hasPanel ? open : undefined} onFocus={() => {
        if (returning.current) returning.current = false;
        else show();
      }} onClick={close} className={navItem}>
        Shop
        {hasPanel ? <ChevronDown aria-hidden className={cn("size-3.5 transition-transform duration-(--duration-base)", open && "rotate-180")} /> : null}
      </Link>
      {hasPanel && open ? (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full hidden h-dvh bg-overlay animate-fade lg:block" />
          <div className="absolute inset-x-0 top-full hidden border-t border-border bg-popover text-popover-foreground shadow-md duration-(--duration-base) ease-out-soft animate-in fade-in-0 slide-in-from-top-2 lg:block">
            <div className="m-wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-10 py-8 xl:gap-16">
              <div>
                <p className="pb-3 text-small text-muted-foreground">Categories</p>
                <ul className="grid grid-cols-2 gap-x-6">
                  <li>
                    <Link href={storePaths.catalog} onClick={close} className="flex min-h-11 items-center justify-between gap-3 border-b border-border text-h4 hover:border-foreground">
                      All products
                      <ChevronRight aria-hidden className="size-4 text-muted-foreground rtl:rotate-180" />
                    </Link>
                  </li>
                  {categories.map((category) => (
                    <li key={category.id}>
                      <Link href={category.href} onClick={close} className="flex min-h-11 items-center justify-between gap-3 border-b border-border hover:border-foreground">
                        <span dir="auto" className="truncate">
                          {category.name}
                        </span>
                        <span className="text-caption text-muted-foreground">{category.productCount}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="grid grid-cols-3 gap-4">
                {tiles.map((category) => (
                  <li key={category.id} className="min-w-0">
                    <Link href={category.href} onClick={close} className="group block">
                      <span className="block overflow-hidden">
                        <Picture image={category.image} label={category.name} sizes="(min-width: 1280px) 240px, 17vw" imgClassName="transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.03]" />
                      </span>
                      <span dir="auto" className="block pt-2 font-heading text-h3">
                        {category.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : null}
    </li>
  );
}

/** The phone menu: large links, "Shop" opens the categories, help and the light or dark switch, then a strip of products. */
function MobileMenu({ open, onOpenChange, links }: { open: boolean; onOpenChange: (open: boolean) => void; links: NavLinkVM[] }) {
  const { store, categories, products } = useMilli();
  const { drawn, setMode } = useColorMode(store?.themeConfig?.colorMode ?? "light");
  const [level, setLevel] = useState<"root" | "shop">("root");
  const close = () => onOpenChange(false);
  useEffect(() => {
    if (!open) setLevel("root");
  }, [open]);
  const big = "flex min-h-14 w-full items-center justify-between gap-3 border-b border-border text-start font-heading text-h2";
  const help = "flex min-h-12 w-full items-center gap-3 text-start text-small font-semibold";
  const ModeIcon = drawn === "dark" ? Sun : Moon;
  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="left" title="Menu" hideTitle>
      <nav aria-label="Menu" className="min-h-0 flex-1 overflow-y-auto px-5 pt-18 pb-4">
        {level === "root" ? (
          <div className="animate-in fade-in-0 slide-in-from-left-4 duration-(--duration-base)">
            <ul>
              <li>
                {categories.length > 0 ? (
                  <button type="button" onClick={() => setLevel("shop")} className={big}>
                    Shop
                    <ChevronRight aria-hidden className="size-5 rtl:rotate-180" />
                  </button>
                ) : (
                  <Link href={storePaths.catalog} onClick={close} className={big}>
                    Shop
                  </Link>
                )}
              </li>
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={close} className={big}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={storePaths.favourites} onClick={close} className={big}>
                  Favourites
                  <Heart aria-hidden className="size-5" strokeWidth={1.5} />
                </Link>
              </li>
            </ul>
            <ul className="pt-4">
              <li>
                <Link href={storePaths.track()} onClick={close} className={help}>
                  <PackageSearch aria-hidden className="size-5" strokeWidth={1.5} /> Track your order
                </Link>
              </li>
              {store?.contact?.whatsapp ? (
                <li>
                  <a href={whatsappHref(store.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={help}>
                    <MessageCircle aria-hidden className="size-5" strokeWidth={1.5} /> Ask on WhatsApp
                  </a>
                </li>
              ) : null}
              <li>
                <button type="button" onClick={() => setMode(drawn === "dark" ? "light" : "dark")} className={help}>
                  <ModeIcon aria-hidden className="size-5" strokeWidth={1.5} /> {drawn === "dark" ? "Light mode" : "Dark mode"}
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <div className="animate-in fade-in-0 slide-in-from-right-4 duration-(--duration-base)">
            <button type="button" onClick={() => setLevel("root")} className="inline-flex min-h-11 items-center gap-2 text-small font-bold">
              <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" /> Back
            </button>
            <ul>
              <li>
                <Link href={storePaths.catalog} onClick={close} className={big}>
                  All products
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.id}>
                  <Link href={category.href} onClick={close} className="flex min-h-14 items-center justify-between gap-3 border-b border-border">
                    <span dir="auto" className="text-h4">
                      {category.name}
                    </span>
                    <span className="text-small text-muted-foreground">{category.productCount}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>
      {products.length > 0 ? (
        <ul aria-label="Products" className="m-strip shrink-0 scroll-px-5 gap-3 border-t border-border bg-surface px-5 py-4">
          {products.slice(0, 6).map((product) => (
            <li key={product.id} className="w-28 shrink-0 snap-start">
              <Link href={storePaths.product(product.slug)} onClick={close} className="flex flex-col gap-1.5">
                <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} sizes="112px" />
                <span dir="auto" className="line-clamp-1 text-caption">
                  {product.title}
                </span>
                <Price price={product.price} from={product.priceFrom} size="small" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </Sheet>
  );
}

/** True once the page has scrolled a little; two thresholds so the shrinking bar cannot flicker around one. */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled((was) => (was ? window.scrollY > 4 : window.scrollY > 40));
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

/** Sticky and solid; shorter, with a shadow, once scrolled. Phone: menu and search left, logo centred, favourites and cart right. */
export function Header({ store, links, onSearch }: { store: StoreVM; links: NavLinkVM[]; onSearch: () => void }) {
  const { itemCount } = useCart();
  const { ids } = useFavourites();
  const { openCart } = useMilli();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const scrolled = useScrolled();
  useEffect(() => setMenu(false), [pathname]);
  const plain = links.filter((link) => link.href !== storePaths.catalog && link.href !== "/");

  const search = (className: string) => (
    <button type="button" aria-label="Search" aria-haspopup="dialog" onClick={onSearch} className={cn(iconButton, className)}>
      <Search aria-hidden className="size-5" strokeWidth={1.6} />
    </button>
  );

  return (
    <header
      data-scrolled={scrolled || undefined}
      className="sticky top-0 z-(--z-header) h-16 border-b border-transparent bg-background transition-[height,box-shadow,border-color] duration-(--duration-base) ease-out-soft data-scrolled:h-(--header-h) data-scrolled:border-border data-scrolled:shadow-sm md:h-19 md:data-scrolled:h-(--header-h)"
    >
      <div className="m-wrap grid h-full grid-cols-[1fr_auto_1fr] items-center gap-2 max-md:px-1.5 md:flex md:gap-6">
        <div className="flex md:hidden">
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenu(true)} className={iconButton}>
            <Menu aria-hidden className="size-5" strokeWidth={1.6} />
          </button>
          {search("")}
        </div>
        <div className="flex min-w-0 justify-center">
          <Logo store={store} />
        </div>
        <nav aria-label="Main" className="hidden h-full md:block">
          <ul className="flex h-full items-center">
            <MegaItem />
            {plain.map((link) => (
              <li key={link.href} className="flex h-full items-center">
                <Link href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={navItem}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex justify-end md:ms-auto">
          {search("hidden md:inline-flex")}
          <Link href={storePaths.favourites} aria-label={"Favourites" + (ids.length > 0 ? ", " + ids.length + " saved" : "")} className={iconButton}>
            <Heart aria-hidden className="size-5" strokeWidth={1.6} />
            <Count value={ids.length} />
          </Link>
          <button type="button" aria-label={"Open cart, " + itemCount + (itemCount === 1 ? " item" : " items")} aria-haspopup="dialog" onClick={openCart} className={iconButton}>
            <ShoppingBag aria-hidden className="size-5" strokeWidth={1.6} />
            <Count value={itemCount} />
          </button>
        </div>
      </div>
      <MobileMenu open={menu} onOpenChange={setMenu} links={plain} />
    </header>
  );
}
