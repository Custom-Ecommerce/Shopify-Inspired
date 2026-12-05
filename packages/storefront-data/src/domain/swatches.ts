import type { ProductDetailVM } from "../view-models/product-detail";

/*
 * Picture swatches. Our data has no colour values, so a colour option is drawn with the picture each value's variant points at. Only when EVERY value has
 * its own picture; otherwise null and the option is drawn as text pills.
 */
export function swatchPictures(product: Pick<ProductDetailVM, "options" | "variants" | "gallery">, optionIndex: number): Map<string, string> | null {
  const option = product.options[optionIndex];
  if (!option || !/colou?r|رنگ/i.test(option.name)) return null;
  const pictures = new Map<string, string>();
  for (const value of option.values) {
    const variant = product.variants.find((item) => item.optionValues[optionIndex] === value && item.imageId !== null);
    const url = variant ? product.gallery.find((image) => image.id === variant.imageId)?.url : undefined;
    if (!url) return null;
    pictures.set(value, url);
  }
  return new Set(pictures.values()).size === pictures.size ? pictures : null;
}

/** The gallery with the chosen variant's picture first. */
export function galleryFor<T extends { id: string | null }>(gallery: readonly T[], imageId: string | null): T[] {
  const chosen = imageId === null ? undefined : gallery.find((image) => image.id === imageId);
  return chosen ? [chosen, ...gallery.filter((image) => image !== chosen)] : [...gallery];
}
