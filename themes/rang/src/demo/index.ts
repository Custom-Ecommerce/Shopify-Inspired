import { storePaths, type MockFixtures, type StorefrontProductDetail } from "@markaz/storefront-data";
import type { ThemeDemo } from "@markaz/storefront-theme-kit";

/*
 * Rang's own demo: a small colourful shop in the live wire shape, with our own local photographs (apps/storefront/public/theme-assets/rang; sources and
 * licences in docs/themes/rang/ASSETS.md). Demo content only: a live store shows its own pictures from the data layer.
 */

const CATEGORIES = {
  cloth: { id: "rang_c1", slug: "cloth", name: "Cloth" },
  shoes: { id: "rang_c2", slug: "khussa", name: "Khussa" },
  home: { id: "rang_c3", slug: "home", name: "Home" },
  pantry: { id: "rang_c4", slug: "pantry", name: "Pantry" },
} as const;

/** title, category, price, price before the sale, the pictures */
const GOODS: Array<[string, keyof typeof CATEGORIES, number, number | null, readonly string[]]> = [
  ["Silk Dupatta Fabric", "cloth", 2499, 3299, ["cloth-pink", "cloth-pink-near"]],
  ["Blue Print Lawn, Unstitched", "cloth", 3999, null, ["cloth-blue", "cloth-blue-near"]],
  ["Gold Thread Khussa", "shoes", 3499, null, ["khussa-pair", "khussa-wall"]],
  ["Sindhi Rilli Throw", "home", 6999, 8499, ["quilt"]],
  ["Blue Pottery Vase", "home", 2499, null, ["vase-blue"]],
  ["Painted Serving Bowls", "home", 899, null, ["bowls"]],
  ["Chai Mix", "pantry", 650, null, ["chai-pour", "chai-pour-near"]],
  ["Ajwa Dates", "pantry", 1499, 1799, ["dates"]],
];

const photo = (name: string): string => "/theme-assets/rang/photos/" + name + "-800.webp";

const products: StorefrontProductDetail[] = GOODS.map(([title, key, price, compareAtPrice, pictures], index) => {
  const id = "rang_p" + (index + 1);
  const category = CATEGORIES[key];
  const images = pictures.map((name, view) => ({ id: id + "_img" + (view + 1), url: photo(name), alt: title + " picture " + (view + 1) }));
  const sizes = key === "shoes" ? ["38", "39", "40", "41"] : [];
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
    name: "Rang",
    logoUrl: null,
    announcement: "Cash on delivery across Pakistan",
    currency: "PKR",
    locale: "en-PK",
    description: "Cloth, shoes and things for the home, full of colour.",
    // No banner of its own: the theme's default hero clip shows.
    bannerUrl: null,
    deliveryEstimate: "2 to 4 working days",
    freeDeliveryOver: 5000,
    themeConfig: null,
  },
  nav: { links: [{ label: "Products", href: storePaths.catalog }, { label: "Track order", href: storePaths.track() }] },
  footer: { links: [{ label: "Track order", href: storePaths.track() }, { label: "Cart", href: storePaths.cart }], copyright: "© 2026 Rang" },
};
