import { storePaths, type MockFixtures, type StorefrontProductDetail } from "@markaz/storefront-data";
import type { ThemeDemo } from "@markaz/storefront-theme-kit";

/*
 * Noor's own demo: a small jewellery and fragrance house in the live wire shape, with our own local photographs (apps/storefront/public/theme-assets/noor;
 * sources and licences in docs/themes/noor/ASSETS.md). Demo content only: a live store shows its own pictures from the data layer.
 */

const CATEGORIES = {
  jewellery: { id: "noor_c1", slug: "jewellery", name: "Jewellery" },
  bridal: { id: "noor_c2", slug: "bridal", name: "Bridal" },
  fragrance: { id: "noor_c3", slug: "fragrance", name: "Fragrance" },
  wear: { id: "noor_c4", slug: "occasion-wear", name: "Occasion wear" },
} as const;

/** title, category, price, price before the sale, the pictures */
const GOODS: Array<[string, keyof typeof CATEGORIES, number, number | null, readonly string[]]> = [
  ["Garnet Heart Locket", "jewellery", 8500, null, ["locket"]],
  ["Blue Stone Necklace", "jewellery", 12500, 14900, ["necklace-blue", "necklace-bib"]],
  ["Gold Signet Ring", "jewellery", 6400, null, ["ring-signet", "ring-gold"]],
  ["Bridal Red Lehenga", "bridal", 85000, null, ["bridal-red", "bridal-red-near"]],
  ["Bridal Bouquet Box", "bridal", 4200, null, ["bouquet"]],
  ["Amber Attar, 12 ml", "fragrance", 2600, null, ["flask-amber"]],
  ["Flower Water Pair", "fragrance", 3200, 3900, ["bottles-flowers"]],
  ["Black Chiffon Suit", "wear", 11900, null, ["suit-black", "suit-black-near"]],
];

const photo = (name: string): string => "/theme-assets/noor/photos/" + name + "-800.webp";

const products: StorefrontProductDetail[] = GOODS.map(([title, key, price, compareAtPrice, pictures], index) => {
  const id = "noor_p" + (index + 1);
  const category = CATEGORIES[key];
  const images = pictures.map((name, view) => ({ id: id + "_img" + (view + 1), url: photo(name), alt: title + " picture " + (view + 1) }));
  const sizes = key === "wear" ? ["S", "M", "L"] : [];
  return {
    id,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    currency: "PKR",
    price,
    compareAtPrice,
    stockStatus: "in_stock",
    defaultVariantId: id + "_v1",
    hasVariants: sizes.length > 0,
    primaryImage: { url: images[0]!.url, alt: images[0]!.alt },
    categories: [{ ...category }],
    avgRating: 0,
    reviewCount: 0,
    options: sizes.length > 0 ? [{ name: "Size", values: sizes }] : [],
    variants: (sizes.length > 0 ? sizes : ["Default"]).map((size, n) => ({
      id: id + "_v" + (n + 1),
      title: size,
      price,
      compareAtPrice,
      availability: "in_stock",
      onlyLeft: null,
      optionValues: sizes.length > 0 ? [size] : [],
      imageId: null,
    })),
    description: title + ". Made to be kept.",
    highlights: ["Cash on delivery", "7 day exchange"],
    images,
    videos: [],
    seo: { title: null, description: null, imageUrl: null },
    tags: [category.slug],
    categorySlugs: [category.slug],
    deliveryCharge: 250,
  };
});

const fixtures: MockFixtures = { products, reviews: {}, articles: [], pages: [], delivery: { freeOver: 5000 } };

export const demo: ThemeDemo = {
  fixtures,
  store: {
    name: "Noor",
    logoUrl: null,
    announcement: "Cash on delivery across Pakistan",
    currency: "PKR",
    locale: "en-PK",
    description: "Jewellery, attar and occasion wear, chosen in small numbers.",
    // No banner of its own: the theme's default hero clip shows.
    bannerUrl: null,
    deliveryEstimate: "2 to 4 working days",
    freeDeliveryOver: 5000,
    themeConfig: null,
  },
  nav: { links: [{ label: "Products", href: storePaths.catalog }, { label: "Track order", href: storePaths.track() }] },
  footer: { links: [{ label: "Track order", href: storePaths.track() }, { label: "Cart", href: storePaths.cart }], copyright: "© 2026 Noor" },
};
