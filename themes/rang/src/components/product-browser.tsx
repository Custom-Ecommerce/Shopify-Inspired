"use client";

import { ChevronDown, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { activeFilterCount, applyFilters, categoriesOf, NO_FILTERS, SORTS, sortProducts, type Filters, type ProductCardVM, type SortId } from "@markaz/storefront-data";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { Button } from "../ui/button";
import { CheckboxMark, fieldClass } from "../ui/field";
import { Sheet } from "../ui/sheet";
import { ProductCard } from "./product-card";
import { Notice } from "./states";

const PAGE = 24;

/** The server sends newest first, so what the shared list calls "featured" is simply "Newest" here. */
const SORT_LABELS = SORTS.map((option) => ({ id: option.id, label: option.id === "featured" ? "Newest" : option.label }));

const toggled = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

const optionRow = "flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-2 text-small hover:bg-accent";

function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className={optionRow}>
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
    <div className="grid grid-cols-2 gap-3 p-2">
      {(["min", "max"] as const).map((key) => (
        <label key={key} className="flex min-w-0 flex-col gap-1.5 text-caption font-semibold">
          {key === "min" ? "Lowest (rupees)" : "Highest (rupees)"}
          <input inputMode="numeric" placeholder={key === "min" ? "0" : "Any"} value={filters[key] ?? ""} onChange={(event) => set(key, event.target.value)} className={cn(fieldClass, "min-h-11 w-full min-w-0 px-3")} />
        </label>
      ))}
    </div>
  );
}

/*
 * The toolbar and grid: "Filter" opens a drawer from the left at every width, the count sits in the middle, "Sort" is a native list at the right. What is
 * filtered shows as chips that come off one at a time. Everything happens in the browser over the cards given. `?sale=1` opens with "On sale" ticked.
 */
export function ProductBrowser({ products, hideCategories = false }: { products: ProductCardVM[]; hideCategories?: boolean }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortId>("featured");
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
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

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setDrawer(true)} aria-haspopup="dialog" className="inline-flex min-h-tap items-center gap-2 rounded-full border border-input px-4 text-small font-bold hover:border-foreground md:px-5">
          <SlidersHorizontal aria-hidden className="size-4" />
          Filter
          {count > 0 ? <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-caption text-primary-foreground">{count}</span> : null}
        </button>
        <p role="status" className="hidden text-small text-muted-foreground md:block">
          {countLabel}
        </p>
        <span className="relative inline-flex min-w-0">
          <select aria-label="Sort by" value={sort} onChange={(event) => setSort(event.target.value as SortId)} className="min-h-tap max-w-full appearance-none rounded-full border border-input bg-background ps-4 pe-10 text-small font-bold hover:border-foreground md:ps-5">
            {SORT_LABELS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2" />
        </span>
      </div>

      {chips.length > 0 ? (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 pt-3">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button type="button" onClick={chip.remove} aria-label={"Remove filter: " + chip.label} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-secondary ps-4 pe-3 text-small font-semibold text-secondary-foreground hover:bg-accent">
                <span dir="auto">{chip.label}</span>
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
          <li>
            <Button variant="link" size="bare" onClick={() => change(NO_FILTERS)} className="px-2 text-small">
              Clear all
            </Button>
          </li>
        </ul>
      ) : null}

      <div className="pt-5 md:pt-6">
        {results.length === 0 ? (
          <Notice icon={SearchX} title="No products match" action={<Button variant="outline" onClick={() => change(NO_FILTERS)}>Clear filters</Button>}>
            Try a wider price or fewer filters.
          </Notice>
        ) : (
          <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8">
            {results.slice(0, shown).map((product, index) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} eager={index < 4} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
              </li>
            ))}
          </ul>
        )}
      </div>

      {results.length > PAGE ? (
        <div className="mx-auto flex max-w-xs flex-col items-center gap-3 pt-10">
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

      <Sheet open={drawer} onOpenChange={setDrawer} side="left" title="Filter">
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <Accordion className="border-t-0" defaultOpen={["category", "price", "availability", "offers"]} items={groups} />
        </div>
        <div className="flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" onClick={() => change(NO_FILTERS)} disabled={count === 0}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={() => setDrawer(false)}>
            Show {results.length}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
