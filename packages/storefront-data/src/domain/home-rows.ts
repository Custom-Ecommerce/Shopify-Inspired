import type { StorefrontReview } from "../transport/types";
import type { ProductCardVM } from "../view-models/product-card";

/*
 * What a home page's product rows and quotes show, from the cards it already has. Pure, ONE copy for every theme (moved from Milli in S11-B7). The server sends
 * products newest first, so "new arrivals" is the head of the list. We have no sales data, so there is no "best seller": a rating is what buyers said.
 */

export const ARRIVALS = 8;
export const FAVOURITES = 4;
/** A home page quote is a good one: four or five stars with words. */
const QUOTE_MIN_RATING = 4;

export const newArrivals = (products: readonly ProductCardVM[], limit: number = ARRIVALS): ProductCardVM[] => products.slice(0, limit);

/** Products with at least one review, best rated first, then the most reviewed. */
export function reviewedProducts(products: readonly ProductCardVM[], limit: number): ProductCardVM[] {
  return products
    .filter((product) => (product.rating?.count ?? 0) > 0)
    .sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0) || (b.rating?.count ?? 0) - (a.rating?.count ?? 0))
    .slice(0, limit);
}

/** The best rated products that are not already in the arrivals row; empty unless a whole row of four can be filled. */
export function customerFavourites(products: readonly ProductCardVM[]): ProductCardVM[] {
  const shown = new Set(newArrivals(products).map((product) => product.id));
  const rest = reviewedProducts(products.filter((product) => !shown.has(product.id)), FAVOURITES);
  return rest.length === FAVOURITES ? rest : [];
}

/** Pictured products the two rows have not shown, for the "About" picture pair; the last ones first, which are the furthest from the top of the page. */
export function unseenProducts(products: readonly ProductCardVM[]): ProductCardVM[] {
  const shown = new Set([...newArrivals(products), ...customerFavourites(products)].map((product) => product.id));
  const seen = new Set<string>();
  return [...products]
    .reverse()
    .filter((product) => !shown.has(product.id) && product.image !== null && product.hoverImage !== undefined && !seen.has(product.image.url) && Boolean(seen.add(product.image.url)));
}

/** The review to quote for one product: the highest rating, then the newest. Null when none is good enough or has words. */
export function quoteOf(reviews: readonly StorefrontReview[]): StorefrontReview | null {
  const good = reviews.filter((review) => review.rating >= QUOTE_MIN_RATING && review.body.trim() !== "");
  return good.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}

/** The products with a real discount that can still be bought, in the list's order. */
export const onSaleProducts = (products: readonly ProductCardVM[], limit: number): ProductCardVM[] =>
  products.filter((product) => product.compareAt !== null && product.discountPercent > 0 && product.availability !== "out_of_stock").slice(0, limit);

/**
 * The product with the largest discount that can be bought now: the only source of an "Up to N% off" line. Null when nothing is discounted, so the line is
 * never written without a real, current discount behind it. Ties keep the list's order.
 */
export function biggestDiscount(products: readonly ProductCardVM[]): ProductCardVM | null {
  return onSaleProducts(products, products.length).reduce<ProductCardVM | null>((best, product) => (best === null || product.discountPercent > best.discountPercent ? product : best), null);
}
