"use client";

import { ChevronDown, Grid2x2, Grid3x3, Square, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { activeFilterCount, applyFilters, categoriesOf, NO_FILTERS, SORTS, sortProducts, type CategoryVM, type Filters, type ProductCardVM, type SortId } from "@markaz/storefront-data";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { Button } from "../ui/button";
import { CheckboxMark, fieldClass } from "../ui/field";
import { Sheet } from "../ui/sheet";
import { Panel } from "./panel";
import { ProductCard } from "./product-card";
import { Notice } from "./states";

const PAGE = 24;

/** The server sends newest first, so what the shared list calls "featured" is simply "Newest" here. */
const SORT_LABELS = SORTS.map((option) => ({ id: option.id, label: option.id === "featured" ? "Newest" : option.label }));

const toggled = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
      <CheckboxMark checked={checked} onChange={onChange} />
      <span dir="auto">{children}</span>
    </label>
  );
}

function PriceInputs({ filters, onChange }: { filters: Filters; onChange: (filters: Filters) => void }) {
  const set = (key: "min" | "max", raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 9);
    onChange({ ...filters, [key]: digits === "" ? null : Number(digits) });
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      {(["min", "max"] as const).map((key) => (
        <label key={key} className="flex min-w-0 flex-col gap-1.5 text-caption">
          {key === "min" ? "Lowest (rupees)" : "Highest (rupees)"}
          <input inputMode="numeric" placeholder={key === "min" ? "0" : "Any"} value={filters[key] ?? ""} onChange={(event) => set(key, event.target.value)} className={cn(fieldClass, "w-full min-w-0 px-3")} />
        </label>
      ))}
    </div>
  );
}

/** How many columns: one or two on a phone, three or four from desktop. Tablet is always three. */
type Density = "wide" | "dense";

/*
 * The bar and grid, Prestige's layout: a grid switch on the left, the count in the middle, "Sort" and "Filter" on the right; filters in a drawer from the
 * right with a "View results" button. What is filtered shows as chips that come off one at a time. After the second row a wide panel leads to a category.
 * Everything happens in the browser over the cards given. `?sale=1` opens with "On sale" ticked.
 */
export function ProductBrowser({ products, hideCategories = false, promo }: { products: ProductCardVM[]; hideCategories?: boolean; promo?: CategoryVM }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortId>("featured");
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
  const [density, setDensity] = useState<Density>("dense");
  const categories = useMemo(() => categoriesOf(products), [products]);
  const results = useMemo(() => sortProducts(applyFilters(products, filters), sort), [products, filters, sort]);
  const count = activeFilterCount(filters);
  const change = (next: Filters) => {
    setFilters(next);
    setShown(PAGE);
  };
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("sale") === "1") setFilters((current) => ({ ...current, onSale: true }));
  }, []);
  const countLabel = results.length + (results.length === 1 ? " product" : " products");
  const showCategories = !hideCategories && categories.length > 1;
  // The wide panel is part of an unfiltered shelf only: a filtered list holds nothing but its matches.
  const promoAt = promo?.image && count === 0 && results.length > 8 ? 8 : -1;

  const groups = [
    ...(showCategories
      ? [
          {
            id: "category",
            title: "Category",
            body: (
              <div>
                {categories.map((category) => (
                  <Check key={category.slug} checked={filters.categories.includes(category.slug)} onChange={() => change({ ...filters, categories: toggled(filters.categories, category.slug) })}>
                    {category.name}
                  </Check>
                ))}
              </div>
            ),
          },
        ]
      : []),
    { id: "price", title: "Price", body: <PriceInputs filters={filters} onChange={change} /> },
    {
      id: "availability",
      title: "Availability",
      body: (
        <div>
          <Check checked={filters.availability.includes("in")} onChange={() => change({ ...filters, availability: toggled(filters.availability, "in") })}>
            In stock
          </Check>
          <Check checked={filters.availability.includes("out")} onChange={() => change({ ...filters, availability: toggled(filters.availability, "out") })}>
            Sold out
          </Check>
        </div>
      ),
    },
    {
      id: "offers",
      title: "Offers",
      body: (
        <Check checked={Boolean(filters.onSale)} onChange={() => change({ ...filters, onSale: !filters.onSale })}>
          On sale
        </Check>
      ),
    },
  ];

  const priceChip = filters.min !== null || filters.max !== null;
  const chips: Array<{ key: string; label: string; remove: () => void }> = [
    ...(filters.onSale ? [{ key: "sale", label: "On sale", remove: () => change({ ...filters, onSale: false }) }] : []),
    ...filters.availability.map((value) => ({ key: value, label: value === "in" ? "In stock" : "Sold out", remove: () => change({ ...filters, availability: toggled(filters.availability, value) }) })),
    ...filters.categories.map((slug) => ({ key: "c-" + slug, label: categories.find((category) => category.slug === slug)?.name ?? slug, remove: () => change({ ...filters, categories: toggled(filters.categories, slug) }) })),
    ...(priceChip ? [{ key: "price", label: "Price " + (filters.min ?? 0) + " to " + (filters.max ?? "any"), remove: () => change({ ...filters, min: null, max: null }) }] : []),
  ];

  const densityButton = (value: Density, label: string, Icon: typeof Square, className: string) => (
    <button type="button" aria-label={label} aria-pressed={density === value} onClick={() => setDensity(value)} className={cn("size-11 items-center justify-center hover:text-foreground active:opacity-60", density === value ? "text-foreground" : "text-muted-foreground", className)}>
      <Icon aria-hidden className="size-4" />
    </button>
  );

  return (
    <>
      <div className="-mx-(--margin-page) flex items-stretch border-y border-border px-2 md:px-6 xl:px-12">
        <div role="group" aria-label="Grid size" className="flex shrink-0 items-center">
          {densityButton("wide", "One column", Square, "inline-flex md:hidden")}
          {densityButton("dense", "Two columns", Grid2x2, "inline-flex md:hidden")}
          {densityButton("wide", "Three columns", Grid2x2, "hidden lg:inline-flex")}
          {densityButton("dense", "Four columns", Grid3x3, "hidden lg:inline-flex")}
        </div>
        <p role="status" className="hidden min-w-0 flex-1 items-center justify-center text-small text-muted-foreground md:flex">
          {countLabel}
        </p>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 md:flex-none md:gap-6">
          <span className="relative inline-flex min-w-0 items-center">
            <select aria-label="Sort by" value={sort} onChange={(event) => setSort(event.target.value as SortId)} className="min-h-13 max-w-full cursor-pointer appearance-none bg-transparent ps-2 pe-7 text-small decoration-1 underline-offset-6 hover:underline">
              {SORT_LABELS.map((option) => (
                <option key={option.id} value={option.id} className="bg-popover text-popover-foreground">
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute end-1 size-4" />
          </span>
          <button type="button" onClick={() => setDrawer(true)} aria-haspopup="dialog" className="inline-flex min-h-13 shrink-0 items-center gap-1.5 border-s border-border ps-4 pe-2 text-small decoration-1 underline-offset-6 hover:underline">
            Filter{count > 0 ? " (" + count + ")" : ""}
          </button>
        </div>
      </div>

      {chips.length > 0 ? (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 pt-4">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button type="button" onClick={chip.remove} aria-label={"Remove filter: " + chip.label} className="inline-flex min-h-11 items-center gap-2 border border-border ps-3 pe-2 text-small hover:border-foreground">
                <span dir="auto">{chip.label}</span>
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => change(NO_FILTERS)} className="min-h-11 px-2 text-small n-link">
              Clear all
            </button>
          </li>
        </ul>
      ) : null}

      <h2 className="sr-only">Products</h2>
      <div className="pt-4 md:pt-6">
        {results.length === 0 ? (
          <Notice title="No products match" action={<Button variant="outline" onClick={() => change(NO_FILTERS)}>Clear filters</Button>}>
            Try a wider price or fewer filters.
          </Notice>
        ) : (
          // The reference's grid: 10px from the edges and 5px apart on phones, 8 on tablets, 12 on desktop.
          <ul className={cn("grid gap-y-5 max-md:-mx-2.5 max-md:gap-x-1.25 md:grid-cols-3 md:gap-x-2 md:gap-y-7 xl:gap-x-3 xl:gap-y-10", density === "wide" ? "grid-cols-1 lg:grid-cols-3" : "grid-cols-2 lg:grid-cols-4")}>
            {results.slice(0, shown).map((product, index) => (
              <li key={product.id} className="contents">
                <div className="min-w-0">
                  <ProductCard product={product} eager={index < 4} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
                </div>
                {index + 1 === promoAt && promo ? (
                  <div className="col-span-2 min-w-0 self-stretch">
                    <Panel href={promo.href} image={promo.image} title={promo.name} ratio="aspect-[8/5] lg:aspect-auto" sizes="(min-width: 1024px) 50vw, 100vw" className="h-full" />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {results.length > PAGE ? (
        <div className="mx-auto flex max-w-xs flex-col items-center gap-4 pt-12">
          <p className="text-small text-muted-foreground">
            Showing {Math.min(shown, results.length)} of {countLabel}
          </p>
          {results.length > shown ? (
            <Button variant="outline" onClick={() => setShown((value) => value + PAGE)} className="w-full">
              Show more
            </Button>
          ) : null}
        </div>
      ) : null}

      <Sheet open={drawer} onOpenChange={setDrawer} side="right" title="Filters" className="sm:w-100">
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          <Accordion className="border-t-0" defaultOpen={["category", "price", "availability", "offers"]} items={groups} />
        </div>
        <div className="flex gap-3 border-t border-border p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" onClick={() => change(NO_FILTERS)} disabled={count === 0}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={() => setDrawer(false)}>
            View {results.length} {results.length === 1 ? "result" : "results"}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
