import { storePaths, type MockFixtures, type StorefrontProductDetail } from "@markaz/storefront-data";
import type { ThemeDemo } from "@markaz/storefront-theme-kit";

/*
 * Milli's own demo: a small shop in the live wire shape, with our own local photographs (apps/storefront/public/theme-assets/milli; sources and licences in
 * docs/themes/milli/ASSETS.md). Demo content only: a live store shows its own pictures from the data layer.
 */

const CATEGORIES = {
  clothing: { id: "milli_c1", slug: "clothing", name: "Clothing" },
  shawls: { id: "milli_c2", slug: "shawls", name: "Shawls" },
  home: { id: "milli_c3", slug: "home", name: "Home" },
} as const;

/** title, category, price, price before the sale, the two pictures */
const GOODS: Array<[string, keyof typeof CATEGORIES, number, number | null, readonly [string, string]]> = [
  ["Indigo Cotton Kurta", "clothing", 3499, null, ["kurta-navy", "kurta-navy-detail"]],
  ["Sage Embroidered Lawn Suit", "clothing", 4999, 6499, ["lawn-green", "lawn-green-back"]],
  ["Mustard Lawn Suit", "clothing", 3999, null, ["lawn-orange", "lawn-orange-detail"]],
  ["Black Embroidered Shawl", "shawls", 5499, null, ["shawl-black", "shawl-black-full"]],
  ["Oat Wool Stole", "shawls", 1999, 2499, ["shawl-beige", "shawl-beige-detail"]],
  ["Floral Fringed Shawl", "shawls", 8999, null, ["shawl-floral", "shawl-floral-detail"]],
  ["Blue Pottery Vase", "home", 2499, null, ["pottery-vase", "pottery-jar"]],
  ["Painted Serving Plate", "home", 1799, null, ["plate-painted", "tiles-set"]],
];

const photo = (name: string): string => "/theme-assets/milli/photos/" + name + "-800.webp";

const products: StorefrontProductDetail[] = GOODS.map(([title, key, price, compareAtPrice, pictures], index) => {
  const id = "milli_p" + (index + 1);
  const category = CATEGORIES[key];
  const images = pictures.map((name, view) => ({ id: id + "_img" + (view + 1), url: photo(name), alt: title + " picture " + (view + 1) }));
  const sizes = key === "clothing" ? ["Small", "Medium", "Large"] : [];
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
    description: title + ". Made in Pakistan.",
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
    name: "Milli",
    logoUrl: null,
    announcement: "Cash on delivery across Pakistan",
    currency: "PKR",
    locale: "en-PK",
    description: "Clothes and home goods, made by hand.",
    // No banner of its own: the theme's default hero clip shows.
    bannerUrl: null,
    deliveryEstimate: "2 to 4 working days",
    freeDeliveryOver: 5000,
    themeConfig: null,
  },
  nav: { links: [{ label: "Products", href: storePaths.catalog }, { label: "Track order", href: storePaths.track() }] },
  footer: { links: [{ label: "Track order", href: storePaths.track() }, { label: "Cart", href: storePaths.cart }], copyright: "© 2026 Milli" },
};
