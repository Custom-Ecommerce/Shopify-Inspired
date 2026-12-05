"use client";

import { activeFilterCount, applyFilters, categoriesOf, NO_FILTERS, SORTS, sortProducts, type Filters, type SortId } from "@markaz/storefront-data";
import { Grid2x2, Grip, SearchX, SlidersHorizontal, Square, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ProductCardVM } from "@markaz/storefront-data";
import { cn } from "../lib/cn";
import { Accordion } from "../ui/accordion";
import { Button } from "../ui/button";
import { CheckboxMark, fieldClass, RadioMark } from "../ui/field";
import { MenuPopover } from "../ui/popover";
import { Sheet } from "../ui/sheet";
import { ProductCard } from "./product-card";
import { Notice } from "./states";

const PAGE = 24;

const toggled = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

const optionRow = "flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-2 text-small whitespace-nowrap hover:bg-accent";

function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) {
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
          <input inputMode="numeric" placeholder={key === "min" ? "0" : "Any"} value={filters[key] ?? ""} onChange={(event) => set(key, event.target.value)} className={cn(fieldClass, "min-h-11 w-full min-w-0 px-3 md:w-32")} />
        </label>
      ))}
    </div>
  );
}

/*
 * The collection toolbar and grid: filter menus, count, sort and two densities; on a phone one "Filter and sort" button that opens a sheet from the bottom,
 * with "Show N items" under the thumb. What is filtered shows as chips that come off one at a time. Everything happens in the browser over the cards given.
 */
export function ProductBrowser({ products, hideCategories = false }: { products: ProductCardVM[]; hideCategories?: boolean }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortId>("featured");
  const [compact, setCompact] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [sheet, setSheet] = useState(false);
  const categories = useMemo(() => categoriesOf(products), [products]);
  const results = useMemo(() => sortProducts(applyFilters(products, filters), sort), [products, filters, sort]);
  const count = activeFilterCount(filters);
  const change = (next: Filters) => {
    setFilters(next);
    setShown(PAGE);
  };
  const countLabel = results.length + (results.length === 1 ? " item" : " items");
  const visible = Math.min(shown, results.length);

  const availability = (
    <div>
      <Check checked={filters.availability.includes("in")} onChange={() => change({ ...filters, availability: toggled(filters.availability, "in") })}>
        In stock
      </Check>
      <Check checked={filters.availability.includes("out")} onChange={() => change({ ...filters, availability: toggled(filters.availability, "out") })}>
        Sold out
      </Check>
    </div>
  );
  const categoryChecks = (
    <div>
      {categories.map((category) => (
        <Check key={category.slug} checked={filters.categories.includes(category.slug)} onChange={() => change({ ...filters, categories: toggled(filters.categories, category.slug) })}>
          {category.name}
        </Check>
      ))}
    </div>
  );
  const showCategories = !hideCategories && categories.length > 1;
  const sortOptions = (name: string) => (
    <div role="radiogroup" aria-label="Sort by">
      {SORTS.map((option) => (
        <label key={option.id} className={optionRow}>
          <RadioMark name={name} checked={sort === option.id} onChange={() => setSort(option.id)} />
          {option.label}
        </label>
      ))}
    </div>
  );
  const density = (value: boolean, label: string, Icon: typeof Grid2x2) => (
    <button type="button" aria-label={label} aria-pressed={compact === value} onClick={() => setCompact(value)} className={cn("inline-flex size-11 items-center justify-center rounded-field transition-colors duration-(--duration-fast)", compact === value ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground")}>
      <Icon aria-hidden className="size-4" />
    </button>
  );

  const priceChip = filters.min !== null || filters.max !== null;
  const chips: Array<{ key: string; label: string; remove: () => void }> = [
    ...filters.availability.map((value) => ({ key: value, label: value === "in" ? "In stock" : "Sold out", remove: () => change({ ...filters, availability: toggled(filters.availability, value) }) })),
    ...filters.categories.map((slug) => ({ key: "c-" + slug, label: categories.find((category) => category.slug === slug)?.name ?? slug, remove: () => change({ ...filters, categories: toggled(filters.categories, slug) }) })),
    ...(priceChip
      ? [{ key: "price", label: "Price " + (filters.min ?? 0) + " to " + (filters.max ?? "any"), remove: () => change({ ...filters, min: null, max: null }) }]
      : []),
  ];

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-y border-border py-2">
        <div className="hidden items-center gap-2 md:flex">
          <MenuPopover label="Availability" badge={filters.availability.length} active={filters.availability.length > 0}>
            {availability}
          </MenuPopover>
          {showCategories ? (
            <MenuPopover label="Category" badge={filters.categories.length} active={filters.categories.length > 0}>
              {categoryChecks}
            </MenuPopover>
          ) : null}
          <MenuPopover label="Price" badge={priceChip ? 1 : 0} active={priceChip}>
            <PriceInputs filters={filters} onChange={change} />
          </MenuPopover>
        </div>
        <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className="inline-flex min-h-11 items-center gap-2 text-small font-bold md:hidden">
          <SlidersHorizontal aria-hidden className="size-4" />
          Filter and sort
          {count > 0 ? <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-caption text-primary-foreground">{count}</span> : null}
        </button>
        <div className="flex items-center gap-3">
          <p role="status" className="hidden text-small text-muted-foreground lg:block">
            {countLabel}
          </p>
          <div className="hidden md:block">
            <MenuPopover label={<span>Sort: {SORTS.find((option) => option.id === sort)?.label}</span>} align="end">
              {sortOptions("milli-sort-menu")}
            </MenuPopover>
          </div>
          <div className="flex">
            <span className="flex md:hidden">{density(true, "One per row", Square)}</span>
            {density(false, "Large pictures", Grid2x2)}
            <span className="hidden md:flex">{density(true, "Small pictures", Grip)}</span>
          </div>
        </div>
      </div>

      {chips.length > 0 ? (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 pt-4">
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

      <div className="pt-5 md:pt-7">
        {results.length === 0 ? (
          <Notice icon={SearchX} title="No products match" action={<Button variant="outline" onClick={() => change(NO_FILTERS)}>Clear filters</Button>}>
            Try a wider price or fewer filters.
          </Notice>
        ) : (
          <ul className={cn("grid gap-x-3 gap-y-8 lg:gap-x-5", compact ? "grid-cols-1 md:grid-cols-3 lg:grid-cols-6 lg:gap-x-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4")}>
            {results.slice(0, shown).map((product, index) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} eager={index < 4} sizes={compact ? "(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {results.length > PAGE ? (
        <div className="mx-auto flex max-w-xs flex-col items-center gap-4 pt-12">
          <p className="text-small text-muted-foreground">
            Showing {visible} of {countLabel}
          </p>
          <progress value={visible} max={results.length} aria-label="Products shown" className="h-1 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-foreground [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-foreground" />
          {results.length > shown ? (
            <Button variant="outline" onClick={() => setShown((value) => value + PAGE)} className="w-full">
              Load more
            </Button>
          ) : null}
        </div>
      ) : null}

      <Sheet open={sheet} onOpenChange={setSheet} side="bottom" title="Filter and sort">
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <Accordion
            className="border-t-0"
            defaultOpen={["sort"]}
            items={[
              { id: "sort", title: "Sort by", body: sortOptions("milli-sort-sheet") },
              { id: "availability", title: "Availability", body: availability },
              ...(showCategories ? [{ id: "category", title: "Category", body: categoryChecks }] : []),
              { id: "price", title: "Price", body: <PriceInputs filters={filters} onChange={change} /> },
            ]}
          />
        </div>
        <div className="flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" onClick={() => change(NO_FILTERS)} disabled={count === 0}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={() => setSheet(false)}>
            Show {countLabel}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
