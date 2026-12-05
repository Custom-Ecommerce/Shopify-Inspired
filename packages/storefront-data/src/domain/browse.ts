import type { ProductCardVM } from "../view-models/product-card";

/*
 * Catalogue filters, sort, recommendations and title search, in the browser, over the cards a page already has. Pure, and ONE copy for every theme (moved from
 * Milli in S11-B7). We have no server filter data (no colours, no facets), so a theme filters by what a card carries: availability, category, price and whether
 * it is on sale. Nothing here formats or adds up money; amounts are only compared.
 */

export const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "title", label: "A to Z" },
  { id: "discount", label: "Biggest discount" },
  { id: "rating", label: "Top rated" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

export interface Filters {
  availability: Array<"in" | "out">;
  categories: string[];
  min: number | null;
  max: number | null;
  /** Only products with a struck price. Absent means off. */
  onSale?: boolean;
}

export const NO_FILTERS: Filters = { availability: [], categories: [], min: null, max: null };

export const activeFilterCount = (filters: Filters): number => filters.availability.length + filters.categories.length + (filters.min === null && filters.max === null ? 0 : 1) + (filters.onSale ? 1 : 0);

export const isOnSale = (product: Pick<ProductCardVM, "compareAt">): boolean => product.compareAt !== null;

export function applyFilters(products: readonly ProductCardVM[], filters: Filters): ProductCardVM[] {
  return products.filter((product) => {
    if (filters.availability.length > 0 && !filters.availability.includes(product.availability === "out_of_stock" ? "out" : "in")) return false;
    if (filters.categories.length > 0 && !(product.categories ?? []).some((category) => filters.categories.includes(category.slug))) return false;
    if (filters.min !== null && product.price.amount < filters.min) return false;
    if (filters.max !== null && product.price.amount > filters.max) return false;
    if (filters.onSale && !isOnSale(product)) return false;
    return true;
  });
}

export function sortProducts(products: readonly ProductCardVM[], sort: SortId): ProductCardVM[] {
  const list = [...products];
  if (sort === "price-asc") list.sort((a, b) => a.price.amount - b.price.amount);
  if (sort === "price-desc") list.sort((a, b) => b.price.amount - a.price.amount);
  if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "discount") list.sort((a, b) => b.discountPercent - a.discountPercent);
  if (sort === "rating") list.sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
  return list;
}

/** The categories the listed products are in, in the order first seen. */
export function categoriesOf(products: readonly ProductCardVM[]): Array<{ slug: string; name: string }> {
  const seen = new Map<string, string>();
  for (const product of products) for (const category of product.categories ?? []) if (!seen.has(category.slug)) seen.set(category.slug, category.name);
  return [...seen].map(([slug, name]) => ({ slug, name }));
}

/** "You may also like": same category first, then the rest, never the product itself and sold-out ones last. */
export function recommendFor(products: readonly ProductCardVM[], current: { id: string; categories?: { slug: string }[] } | null, limit = 4): ProductCardVM[] {
  const slugs = new Set((current?.categories ?? []).map((category) => category.slug));
  const score = (product: ProductCardVM): number => ((product.categories ?? []).some((category) => slugs.has(category.slug)) ? 0 : 1) + (product.availability === "out_of_stock" ? 2 : 0);
  return products
    .filter((product) => product.id !== current?.id)
    .sort((a, b) => score(a) - score(b))
    .slice(0, limit);
}

/** Title search over the cards the header already has (the predictive panel). */
export function matchProducts(products: readonly ProductCardVM[], query: string, limit = 8): ProductCardVM[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle === "") return [];
  return products.filter((product) => product.title.toLocaleLowerCase().includes(needle) || (product.categories ?? []).some((category) => category.name.toLocaleLowerCase().includes(needle))).slice(0, limit);
}
