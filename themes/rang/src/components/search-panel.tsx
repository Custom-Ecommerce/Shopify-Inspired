"use client";

import { ArrowRight, Clock, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { matchProducts, MAX_SEARCH_LENGTH, storePaths, type ProductCardVM } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { smallOf } from "../lib/assets";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";
import { Price } from "./price";
import { useRang } from "./store-context";

const chip = "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-small font-semibold whitespace-nowrap transition-colors duration-(--duration-fast) hover:border-foreground";

function ProductList({ products, onPick }: { products: ProductCardVM[]; onPick: () => void }) {
  return (
    <ul className="grid gap-x-6 gap-y-2 lg:grid-cols-2">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link href={storePaths.product(product.slug)} onClick={onPick} className="group flex items-center gap-3 rounded-soft py-1">
            <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} sizes="64px" className="w-16 shrink-0" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span dir="auto" className="line-clamp-1 text-small font-semibold r-align-page group-hover:underline">
                {product.title}
              </span>
              <Price price={product.price} compareAt={product.compareAt} from={product.priceFrom} size="small" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-border">
        <h3 className="font-sans text-small font-bold">{title}</h3>
        {action}
      </div>
      <div className="pt-3">{children}</div>
    </section>
  );
}

/*
 * The search bar drops from the top. Beside it, two columns as you type: matching categories and matching products, from the catalogue the header already
 * has. Before typing: this shopper's recent words, the categories and the newest products. Enter opens the search page.
 */
export function SearchPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { products, categories } = useRang();
  const recent = useRecentSearches();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const close = () => onOpenChange(false);
  const trimmed = query.trim();
  const needle = trimmed.toLocaleLowerCase();
  const matches = trimmed ? matchProducts(products, trimmed, 6) : [];
  const matchedCategories = needle ? categories.filter((category) => category.name.toLocaleLowerCase().includes(needle)) : categories.slice(0, 6);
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="top" title="Search" hideTitle closeButton={false}>
      <div className="shrink-0 border-b border-border">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            go(trimmed);
          }}
          className="r-wrap flex items-center gap-2 py-3 max-md:px-3"
        >
          <div className="flex h-control min-w-0 flex-1 items-center gap-3 rounded-full border-2 border-foreground ps-4 pe-1">
            <Search aria-hidden className="size-5 shrink-0" />
            <input ref={input} aria-label="Search products" value={query} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setQuery(event.target.value)} placeholder="Search the shop" dir="auto" enterKeyHint="search" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  input.current?.focus();
                }}
                className="min-h-11 shrink-0 rounded-full px-3 text-small font-semibold underline underline-offset-4"
              >
                Clear
              </button>
            ) : null}
          </div>
          <button type="button" aria-label="Close search" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent">
            <X aria-hidden className="size-5" />
          </button>
        </form>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p role="status" className="sr-only">
          {trimmed ? matches.length + (matches.length === 1 ? " match" : " matches") : ""}
        </p>
        <div className="r-wrap grid gap-6 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] md:gap-10">
          <div className="flex min-w-0 flex-col gap-5">
            {!trimmed && recent.terms.length > 0 ? (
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
            {matchedCategories.length > 0 ? (
              <Group title="Categories">
                <ul className="flex flex-wrap gap-2 md:flex-col md:gap-0">
                  {matchedCategories.map((category) => (
                    <li key={category.id}>
                      <Link href={category.href} onClick={close} className="inline-flex min-h-11 items-center text-body max-md:rounded-full max-md:border max-md:border-border max-md:px-4 max-md:text-small md:hover:underline">
                        <span dir="auto">{category.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Group>
            ) : null}
          </div>
          {!trimmed ? (
            newest.length > 0 ? (
              <Group title="New arrivals">
                <ProductList products={newest} onPick={picked} />
              </Group>
            ) : null
          ) : matches.length > 0 ? (
            <Group title="Products">
              <ProductList products={matches} onPick={picked} />
              <Button onClick={() => go(trimmed)} variant="outline" size="md" className="mt-4 w-full md:w-auto">
                See all results <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
              </Button>
            </Group>
          ) : (
            <Group title="Products">
              <p dir="auto" className="font-heading text-h3">
                No matches for "{trimmed}"
              </p>
              <p className="pt-1 text-small text-muted-foreground">Check the spelling, try a shorter word, or open a category.</p>
              {newest.length > 0 ? (
                <div className="pt-4">
                  <ProductList products={newest} onPick={picked} />
                </div>
              ) : null}
            </Group>
          )}
        </div>
      </div>
    </Sheet>
  );
}
