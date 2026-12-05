"use client";

import { Clock, Search, SearchX, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_SEARCH_LENGTH, storePaths, type ProductCardVM, matchProducts } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";
import { Price } from "./price";
import { useMilli } from "./store-context";

const chip = "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-small font-semibold whitespace-nowrap transition-colors duration-(--duration-fast) hover:border-foreground";

function Results({ products, onPick }: { products: ProductCardVM[]; onPick: () => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link href={storePaths.product(product.slug)} onClick={onPick} className="group flex flex-col gap-1.5">
            <Picture image={product.image} label={product.title} sizes="(min-width: 768px) 160px, 45vw" imgClassName="transition-opacity duration-(--duration-fast) group-hover:opacity-85" />
            <span dir="auto" className="line-clamp-2 text-small group-hover:underline">
              {product.title}
            </span>
            <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Group({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="pb-6 last:pb-0">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="font-sans text-small font-bold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Predictive search over the catalogue the header already has: recent words, categories, the newest things, then matches as you type. Enter opens the search page. */
export function SearchPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { products, categories } = useMilli();
  const recent = useRecentSearches();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const close = () => onOpenChange(false);
  const trimmed = query.trim();
  const matches = trimmed ? matchProducts(products, trimmed) : [];
  const newest = products.slice(0, 4);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (term: string) => {
    if (!term) return;
    recent.add(term);
    close();
    router.push(storePaths.searchFor(term));
  };
  const picked = () => {
    if (trimmed) recent.add(trimmed);
    close();
  };

  const categoryChips = (
    <ul className="flex flex-wrap gap-2">
      {categories.slice(0, 6).map((category) => (
        <li key={category.id}>
          <Link href={category.href} onClick={close} className={chip}>
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="center" title="Search" hideTitle closeButton={false}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          go(trimmed);
        }}
        className="flex h-16 shrink-0 items-center gap-3 border-b border-border ps-4 pe-2 md:ps-6"
      >
        <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
        <input ref={input} aria-label="Search products" value={query} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setQuery(event.target.value)} placeholder="Search for lawn, khussa, ghee" dir="auto" enterKeyHint="search" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
            className="min-h-11 shrink-0 rounded-field px-2 text-small font-semibold underline underline-offset-4"
          >
            Clear
          </button>
        ) : null}
        <button type="button" aria-label="Close search" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent">
          <X aria-hidden className="size-5" />
        </button>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        <p role="status" className="sr-only">
          {trimmed ? matches.length + (matches.length === 1 ? " match" : " matches") : ""}
        </p>
        {!trimmed ? (
          <>
            {recent.terms.length > 0 ? (
              <Group
                title="Recent searches"
                action={
                  <button type="button" onClick={recent.clear} className="min-h-11 text-small text-muted-foreground underline underline-offset-4">
                    Clear
                  </button>
                }
              >
                <ul className="flex flex-wrap gap-2">
                  {recent.terms.map((term) => (
                    <li key={term}>
                      <button type="button" onClick={() => go(term)} className={chip}>
                        <Clock aria-hidden className="size-4 text-muted-foreground" />
                        <span dir="auto">{term}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Group>
            ) : null}
            {categories.length > 0 ? <Group title="Categories">{categoryChips}</Group> : null}
            {newest.length > 0 ? (
              <Group title="Newest">
                <Results products={newest} onPick={picked} />
              </Group>
            ) : null}
          </>
        ) : matches.length > 0 ? (
          <Group title="Products">
            <Results products={matches} onPick={picked} />
          </Group>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2 pt-4 pb-8 text-center">
              <SearchX aria-hidden className="size-8 text-muted-foreground" strokeWidth={1.4} />
              <p dir="auto" className="font-heading text-h3">
                No matches for "{trimmed}"
              </p>
              <p className="text-small text-muted-foreground">Check the spelling, try a shorter word, or browse a category.</p>
            </div>
            {categories.length > 0 ? <Group title="Categories">{categoryChips}</Group> : null}
            {newest.length > 0 ? (
              <Group title="Newest">
                <Results products={newest} onPick={picked} />
              </Group>
            ) : null}
          </>
        )}
      </div>
      {matches.length > 0 ? (
        <div className="shrink-0 border-t border-border p-3 md:flex md:justify-center">
          <Button onClick={() => go(trimmed)} className="w-full md:w-auto" size="md">
            See all results
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}
