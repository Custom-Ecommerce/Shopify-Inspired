"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { matchProducts, MAX_SEARCH_LENGTH, storePaths, type CategoryVM, type ProductCardVM } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Picture } from "./picture";
import { Price } from "./price";
import { useNoor } from "./store-context";

type Tab = "products" | "collections";

function ProductList({ products, onPick }: { products: ProductCardVM[]; onPick: () => void }) {
  return (
    <ul className="flex flex-col gap-3">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link href={storePaths.product(product.slug)} onClick={onPick} className="group flex items-center gap-5">
            <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} sizes="70px" className="w-17 shrink-0" />
            <span className="flex min-w-0 flex-col gap-1">
              <span dir="auto" className="line-clamp-1 text-small n-align-page group-hover:underline">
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

function CollectionList({ categories, onPick }: { categories: CategoryVM[]; onPick: () => void }) {
  return (
    <ul>
      {categories.map((category) => (
        <li key={category.id} className="border-b border-border">
          <Link href={category.href} onClick={onPick} className="flex min-h-12 items-center text-body hover:underline">
            <span dir="auto">{category.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/*
 * The search field drops from the top and the page dims. Before typing: this shopper's recent words and the collections. While typing: two tabs, products
 * and collections, from the catalogue the header already has, and "View all results". Enter opens the search page.
 */
export function SearchPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { products, categories } = useNoor();
  const recent = useRecentSearches();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("products");
  const input = useRef<HTMLInputElement>(null);
  const close = () => onOpenChange(false);
  const trimmed = query.trim();
  const needle = trimmed.toLocaleLowerCase();
  const matches = trimmed ? matchProducts(products, trimmed, 5) : [];
  const matched = needle ? categories.filter((category) => category.name.toLocaleLowerCase().includes(needle)) : categories.slice(0, 6);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setTab("products");
    }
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
  const tabButton = (id: Tab, label: string) => (
    <button type="button" role="tab" id={"noor-tab-" + id} aria-selected={tab === id} aria-controls="noor-search-panel" onClick={() => setTab(id)} className={cn("-mb-px min-h-12 border-b px-1 text-small hover:text-foreground", tab === id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground")}>
      {label}
    </button>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange} side="top" title="Search" hideTitle closeButton={false}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          go(trimmed);
        }}
        className="flex shrink-0 items-center gap-3 border-b border-border py-2 ps-5 pe-2 md:px-8 xl:px-12"
      >
        <Search aria-hidden className="size-5 shrink-0" />
        <input ref={input} aria-label="Search products" value={query} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setQuery(event.target.value)} placeholder="Search for..." dir="auto" enterKeyHint="search" className="h-control min-w-0 flex-1 bg-transparent text-field outline-none placeholder:text-muted-foreground focus-visible:outline-2" />
        <button
          type="button"
          aria-label={query ? "Clear search" : "Close search"}
          onClick={() => {
            if (!query) return close();
            setQuery("");
            input.current?.focus();
          }}
          className="inline-flex size-11 shrink-0 items-center justify-center hover:bg-accent"
        >
          <X aria-hidden className="size-5" />
        </button>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p role="status" className="sr-only">
          {trimmed ? matches.length + (matches.length === 1 ? " match" : " matches") : ""}
        </p>
        <div className="mx-auto w-full max-w-3xl px-5 pt-3 pb-8">
          {trimmed ? (
            <>
              <div role="tablist" aria-label="Results" className="flex gap-8 border-b border-border">
                {tabButton("products", "Products")}
                {tabButton("collections", "Collections")}
              </div>
              <div role="tabpanel" id="noor-search-panel" aria-labelledby={"noor-tab-" + tab} className="pt-5">
                {tab === "collections" ? (
                  matched.length > 0 ? (
                    <CollectionList categories={matched} onPick={picked} />
                  ) : (
                    <p className="text-small text-muted-foreground">No collection has that name.</p>
                  )
                ) : matches.length > 0 ? (
                  <ProductList products={matches} onPick={picked} />
                ) : (
                  <p dir="auto" className="text-small text-muted-foreground">
                    Nothing matches "{trimmed}". Check the spelling or try a shorter word.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-8">
              {recent.terms.length > 0 ? (
                <section>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-sans text-small font-semibold">Recent searches</h2>
                    <button type="button" onClick={recent.clear} className="min-h-11 text-small n-link">
                      Clear
                    </button>
                  </div>
                  <ul className="flex flex-wrap gap-2">
                    {recent.terms.map((term) => (
                      <li key={term}>
                        <button type="button" onClick={() => go(term)} className="inline-flex min-h-11 items-center border border-border px-4 text-small hover:border-foreground">
                          <span dir="auto">{term}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {matched.length > 0 ? (
                <section>
                  <h2 className="pb-1 font-sans text-small font-semibold">Collections</h2>
                  <CollectionList categories={matched} onPick={close} />
                </section>
              ) : null}
            </div>
          )}
        </div>
      </div>
      {/* Outside the scrolling list, so the way to every result is always in sight. */}
      {trimmed ? (
        <div className="shrink-0 border-t border-border px-5 py-3">
          <div className="mx-auto w-full max-w-3xl">
            <Button onClick={() => go(trimmed)} className="w-full md:w-auto">
              View all results
            </Button>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
