import type { CategoryVM, ProductCardVM } from "@markaz/storefront-data";

/*
 * The home page's picture ledger. A category has no picture of its own unless the seller uploaded a banner (else it is its first product's picture), so one
 * photo could stand in a row, in its category tile, in the spotlight and again beside "About". Each section takes pictures the sections above have not
 * used. Pure: it only chooses among pictures the store already has, and falls back to what it was given when there is no other.
 */
export type Picture = { url: string; alt: string };

export function pictureLedger(products: readonly ProductCardVM[], shownAbove: readonly ProductCardVM[]) {
  const used = new Set<string>(shownAbove.flatMap((product) => (product.image ? [product.image.url] : [])));
  const ofProducts = new Set<string>(products.flatMap((product) => (product.image ? [product.image.url] : [])));

  /** A picture of this category that has not been shown: product by product in the list's own order, its first picture then its second. */
  function unused(category: CategoryVM): Picture | null {
    const held = products.filter((product) => (product.categories ?? []).some((entry) => entry.id === category.id));
    for (const product of held) {
      for (const picture of [product.image, product.hoverImage ?? null]) {
        if (picture && !used.has(picture.url)) return { url: picture.url, alt: category.name };
      }
    }
    return null;
  }

  return {
    /** The category with the picture to draw: the seller's banner always; otherwise one not yet shown, when there is one. */
    category(category: CategoryVM): CategoryVM {
      const own = category.image;
      const banner = own !== null && !ofProducts.has(own.url);
      const picture = banner || !own ? own : (unused(category) ?? own);
      if (picture) used.add(picture.url);
      return picture === own ? category : { ...category, image: picture };
    },
    /** Up to two products with pictures nobody has shown yet, for a picture pair. Fewer than two: none. */
    pair(): ProductCardVM[] {
      const picks: ProductCardVM[] = [];
      for (const product of [...products].reverse()) {
        const picture = product.image && !used.has(product.image.url) ? product.image : product.hoverImage && !used.has(product.hoverImage.url) ? product.hoverImage : null;
        if (!picture) continue;
        used.add(picture.url);
        picks.push({ ...product, image: picture });
        if (picks.length === 2) return picks;
      }
      return [];
    },
  };
}
