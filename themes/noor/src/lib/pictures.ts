import type { CategoryVM, ProductCardVM } from "@markaz/storefront-data";

/*
 * The home page's picture ledger. A category has no picture of its own unless the seller uploaded a banner (else it is its first product's picture), so one
 * photo could stand in the mosaic, on its collection panel, in the spotlight and again behind the visit card. Each section takes pictures the sections above
 * have not used. Pure: it only chooses among pictures the store already has, and falls back to what it was given when there is no other.
 */
export type Picture = { url: string; alt: string };

export function pictureLedger(products: readonly ProductCardVM[], shownAbove: readonly ProductCardVM[]) {
  const used = new Set<string>(shownAbove.flatMap((product) => (product.image ? [product.image.url] : [])));
  const ofProducts = new Set<string>(products.flatMap((product) => (product.image ? [product.image.url] : [])));

  /** A picture of this category that has not been shown: every product's first picture before anyone's second (seconds are often close-ups or backs). */
  function unused(category: CategoryVM): Picture | null {
    const held = products.filter((product) => (product.categories ?? []).some((entry) => entry.id === category.id));
    for (const picture of [...held.map((product) => product.image), ...held.map((product) => product.hoverImage ?? null)]) {
      if (picture && !used.has(picture.url)) return { url: picture.url, alt: category.name };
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
    /** One picture nobody has shown yet, from the end of the shelf (the oldest). Null when every picture has been used. */
    spare(): Picture | null {
      for (const product of [...products].reverse()) {
        for (const picture of [product.hoverImage ?? null, product.image]) {
          if (picture && !used.has(picture.url)) {
            used.add(picture.url);
            return picture;
          }
        }
      }
      return null;
    },
    /** Another picture of one category, not yet shown; null when it has no other. */
    another(category: CategoryVM): Picture | null {
      const picture = unused(category);
      if (picture) used.add(picture.url);
      return picture;
    },
  };
}
