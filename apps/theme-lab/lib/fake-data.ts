import { parseContent } from "@markaz/platform-kit/content-markdown";
import type { FooterVM, MockFixtures, NavVM, StoreVM, StorefrontOrder, StorefrontProductDetail, StorefrontReview } from "@markaz/storefront-data";
import { storePaths } from "@markaz/storefront-data";
import { placeholderImage } from "./images";
import { rng } from "./seeded";

/*
 * Sprint 11 (S11-B4, EP-35.US03.T03): the Theme Lab's seeded fake data, in the EXISTING MockFixtures shape (the same shape a theme's demo uses and the
 * fixture contract check validates with the live wire schemas). A fixed seed gives the same catalogue on every run. It carries the edge cases a theme must
 * survive: very long names, sale prices, sold out and low stock, one to ten images and no image, many variants, Urdu text, large and small rupee amounts.
 * Pictures are generated SVG data URIs: nothing is fetched.
 */

const CATEGORIES = [
  { id: "cat_lawn", slug: "lawn", name: "Lawn" },
  { id: "cat_kurta", slug: "kurta", name: "Kurta" },
  { id: "cat_shawl", slug: "shawls", name: "Shawls" },
  { id: "cat_shoes", slug: "khussa", name: "Khussa" },
  { id: "cat_home", slug: "home", name: "Home and decor" },
  { id: "cat_food", slug: "grocery", name: "Grocery" },
] as const;

const NAMES: Record<(typeof CATEGORIES)[number]["slug"], readonly string[]> = {
  lawn: ["Gulnar Lawn 3 Piece", "Sehra Printed Lawn", "Chikankari Lawn Suit", "Bahar Digital Print", "Mehak Embroidered Lawn", "Noor Jahan Lawn"],
  kurta: ["Classic White Kurta", "Indigo Block Print Kurta", "Wash and Wear Kameez", "Eid Silk Kurta", "Ajrak Collar Kurta", "Linen Kurta Pajama"],
  shawls: ["Pashmina Shawl", "Kashmiri Embroidered Shawl", "Wool Dupatta", "Swati Shawl", "Jamawar Stole"],
  khussa: ["Multani Khussa", "Gold Thread Khussa", "Peshawari Chappal", "Tilla Kolhapuri", "Kids Khussa"],
  home: ["Sindhi Rilli Throw", "Hala Tiles Coaster Set", "Blue Pottery Vase", "Truck Art Tray", "Cushion Cover Ajrak", "Copper Karahi"],
  grocery: ["Sindhri Mango Box", "Organic Basmati Rice 5kg", "Himalayan Pink Salt", "Desi Ghee 1kg", "Kashmiri Chai Mix", "Dates Ajwa 500g"],
};

const URDU_NAME = "گل بہار لان سوٹ تین پیس";
const LONG_NAME =
  "Extra Long Product Name For Testing: Hand Embroidered Chikankari Lawn Three Piece Suit With Chiffon Dupatta And Printed Trouser For Summer Weddings";

const SIZES = ["XS", "S", "M", "L", "XL"];
const COLOURS = ["Maroon", "Bottle green", "Mustard", "Ivory", "Navy", "Teal", "Rust"];
/** What each colour looks like in its own picture (demo data). */
const COLOUR_FILL: Record<string, string> = { Maroon: "#6e2330", "Bottle green": "#1f4d3a", Mustard: "#c09322", Ivory: "#d8cfb8", Navy: "#232f55", Teal: "#17696b", Rust: "#a4502c" };

export interface LabCatalogue {
  fixtures: MockFixtures;
  store: StoreVM;
  nav: NavVM;
  footer: FooterVM;
  /** A sample cart (product id, variant id, quantity), for a theme's cart and checkout pages. */
  cartLines: Array<{ productId: string; variantId: string; qty: number }>;
  /** Sample orders as an order page reads them (StorefrontOrder), from pending to delivered, COD and card. */
  orders: StorefrontOrder[];
}

const slugOf = (title: string, index: number): string =>
  (title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "product") + "-" + (index + 1);

function product(index: number, r: ReturnType<typeof rng>, overrides: Partial<{ title: string; images: number; sale: boolean; stock: "in_stock" | "low_stock" | "out_of_stock"; variants: "none" | "size" | "size-colour" | "many"; price: number }> = {}): StorefrontProductDetail {
  const category = CATEGORIES[index % CATEGORIES.length]!;
  const title = overrides.title ?? r.pick(NAMES[category.slug]);
  const id = "lab_p" + String(index + 1).padStart(3, "0");
  const slug = slugOf(title, index);
  const price = overrides.price ?? r.int(4, 120) * 100 - 1;
  const sale = overrides.sale ?? r.chance(0.3);
  const compareAtPrice = sale ? Math.round((price * (1.2 + r.next() * 0.5)) / 100) * 100 - 1 : null;
  const stockStatus = overrides.stock ?? (r.chance(0.1) ? "low_stock" : "in_stock");
  const imageCount = overrides.images ?? r.int(1, 10);
  const hue = (index * 47) % 360;
  const kind = overrides.variants ?? (category.slug === "lawn" || category.slug === "kurta" ? "size-colour" : category.slug === "khussa" ? "size" : "none");
  const colourNames = kind === "many" ? COLOURS : kind === "size-colour" ? COLOURS.slice(0, 3) : [];
  // The first pictures are one per colour (so a theme can draw picture swatches); the rest are other views.
  const images = Array.from({ length: imageCount }, (_, n) => {
    const colour = colourNames[n];
    const label = title + " " + (colour ? (n === 1 ? 2 : 1) : n + 1);
    return { id: id + "_img" + (n + 1), url: placeholderImage(label, hue, "portrait", colour ? COLOUR_FILL[colour] : undefined), alt: title + " picture " + (n + 1) };
  });

  const options: StorefrontProductDetail["options"] = [];
  let combos: string[][] = [[]];
  if (kind === "size" || kind === "size-colour" || kind === "many") {
    const sizes = kind === "many" ? SIZES : SIZES.slice(1, 4);
    options.push({ name: "Size", values: sizes });
    combos = sizes.map((size) => [size]);
  }
  if (kind === "size-colour" || kind === "many") {
    options.push({ name: "Colour", values: [...colourNames] });
    combos = combos.flatMap((combo) => colourNames.map((colour) => [...combo, colour]));
  }
  const variants: StorefrontProductDetail["variants"] =
    options.length === 0
      ? [{ id: id + "_default", title: "Default", price, compareAtPrice, availability: stockStatus, optionValues: [], imageId: null }]
      : combos.map((values, n) => ({
          id: id + "_v" + (n + 1),
          title: values.join(" / "),
          price,
          compareAtPrice,
          availability: stockStatus === "out_of_stock" ? "out_of_stock" : n % 7 === 6 ? "out_of_stock" : n % 5 === 4 ? "low_stock" : "in_stock",
          onlyLeft: n % 5 === 4 ? 2 : null,
          optionValues: values,
          // A colour's variants point at that colour's picture, when the product has enough pictures.
          imageId: images[colourNames.indexOf(values[values.length - 1]!)]?.id ?? null,
        }));

  return {
    id,
    slug,
    title,
    currency: "PKR",
    price,
    compareAtPrice,
    stockStatus,
    defaultVariantId: variants[0]!.id,
    hasVariants: options.length > 0,
    primaryImage: images[0] ? { url: images[0].url, alt: images[0].alt } : null,
    categories: [{ ...category }],
    avgRating: 0,
    reviewCount: 0,
    options,
    variants,
    description: title + ". Made in Pakistan. Soft fabric, true to size, easy care. یہ پروڈکٹ پاکستان میں تیار کی گئی ہے۔",
    highlights: ["Free delivery over Rs. 5,000", "Cash on delivery", "7 day exchange"],
    images,
    videos: [],
    seo: { title: null, description: null, imageUrl: null },
    tags: [category.slug, sale ? "sale" : "new"],
    categorySlugs: [category.slug],
    deliveryCharge: price >= 5000 ? 0 : 250,
  };
}

const REVIEWERS = ["Ayesha K.", "Bilal A.", "Hina R.", "Usman T.", "Sana M.", "Zainab F.", "عائشہ"];
const REVIEW_TEXT = [
  "Fabric is soft and the colour is exactly like the picture.",
  "Delivered in Lahore in two days. Packing was good.",
  "Size runs a little small, order one size up.",
  "بہت اچھا کپڑا ہے، رنگ بھی بہت خوبصورت ہے۔",
  "Good value for the price. Will order again for Eid.",
];

/** The whole lab catalogue for a seed. Pure and deterministic. */
export function generateLabCatalogue(seed: number): LabCatalogue {
  const r = rng(seed);
  const products: StorefrontProductDetail[] = [];
  // 34 ordinary products.
  for (let i = 0; i < 34; i += 1) products.push(product(i, r));
  // The edge cases, at fixed places so a page always has them.
  products.push(product(34, r, { title: LONG_NAME, images: 3, sale: true }));
  products.push(product(35, r, { title: URDU_NAME, images: 2 }));
  products.push(product(36, r, { title: "Sold Out Bridal Lehenga", stock: "out_of_stock", images: 4, sale: true, price: 249999 }));
  products.push(product(37, r, { title: "No Picture Dupatta", images: 0, price: 999 }));
  products.push(product(38, r, { title: "Ten Picture Gallery Suit", images: 10, variants: "many" }));
  products.push(product(39, r, { title: "Pocket Money Keychain", images: 1, price: 99, variants: "none", stock: "low_stock" }));

  const reviews: Record<string, StorefrontReview[]> = {};
  products.forEach((item, index) => {
    if (index % 3 !== 0 || item.stockStatus === "out_of_stock") return;
    const count = r.int(1, 5);
    const list: StorefrontReview[] = Array.from({ length: count }, (_, n) => ({
      id: item.id + "_r" + (n + 1),
      rating: r.int(3, 5),
      title: n === 0 ? "Very nice" : null,
      body: r.pick(REVIEW_TEXT),
      displayName: r.pick(REVIEWERS),
      verified: r.chance(0.7),
      createdAt: new Date(Date.UTC(2026, 9, 1 + ((index + n) % 28))).toISOString(),
      reply: n === 0 && r.chance(0.5) ? { text: "Thank you for your order!", at: new Date(Date.UTC(2026, 9, 2 + (index % 27))).toISOString() } : null,
    }));
    reviews[item.slug] = list;
    item.reviewCount = list.length;
    item.avgRating = Math.round((list.reduce((sum, review) => sum + review.rating, 0) / list.length) * 10) / 10;
  });

  const article = (n: number, title: string, markdown: string) => ({
    id: "lab_a" + n,
    slug: slugOf(title, n),
    title,
    excerpt: markdown.split("\n")[0]!.slice(0, 140),
    // Covers must be https on the live wire; the lab has no network, so articles show the no-cover state.
    coverImageUrl: null,
    tags: ["style", "eid"].slice(0, 1 + (n % 2)),
    publishedAt: new Date(Date.UTC(2026, 10, 1 + n)).toISOString(),
    content: parseContent(markdown),
    seoTitle: null,
    seoDescription: null,
  });
  const articles = [
    article(1, "How to pick lawn for summer", "Choose light colours and breathable cotton.\n\n## Fabric\n\nLawn is a fine cotton. Look for **dense weave** and soft hand feel.\n\n- Pre-wash once\n- Iron on medium"),
    article(2, "Eid shopping guide 2026", "Plan early, order before the rush.\n\nDelivery takes 2 to 4 days in big cities."),
    article(3, "عید کے لیے بہترین لباس", "ہلکے رنگ اور آرام دہ کپڑا منتخب کریں۔\n\nیہ مضمون اردو متن کی جانچ کے لیے ہے۔"),
  ];
  const pages = [
    { slug: "about", title: "About us", content: parseContent("We are a family business from Lahore.\n\nWe make clothes by hand since 1998."), publishedAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-11-01T00:00:00.000Z" },
    { slug: "contact", title: "Contact", content: parseContent("WhatsApp: 0300 1234567\n\nEmail: hello@example.com"), publishedAt: "2026-01-01T00:00:00.000Z", updatedAt: null },
    { slug: "returns", title: "Returns and exchange", content: parseContent("Exchange within 7 days. The item must be unused with its tags."), publishedAt: "2026-01-01T00:00:00.000Z", updatedAt: null },
  ];

  const store: StoreVM = {
    name: "Bazaar Lab",
    logoUrl: null,
    announcement: "Free delivery on orders over Rs. 5,000 · Cash on delivery all over Pakistan",
    currency: "PKR",
    locale: "en-PK",
    description: "Hand-made clothes and home goods from Lahore. ہاتھ سے بنے کپڑے۔",
    bannerUrl: placeholderImage("Bazaar Lab", 18, "wide"),
    contact: { phone: "0300 1234567", whatsapp: "+923001234567", email: "hello@example.com", address: "12 Liberty Market", city: "Lahore" },
    social: { facebook: "https://facebook.com/example", instagram: "https://instagram.com/example", tiktok: null, whatsapp: "+923001234567" },
    deliveryEstimate: "2 to 4 working days",
    freeDeliveryOver: 5000,
    themeConfig: null,
  };
  const nav: NavVM = { links: [{ label: "Products", href: storePaths.catalog }, { label: "Track order", href: storePaths.track() }] };
  const footer: FooterVM = {
    links: [
      { label: "Track order", href: storePaths.track() },
      { label: "Cart", href: storePaths.cart },
      { label: "About us", href: storePaths.page("about") },
      { label: "Journal", href: storePaths.blog },
      { label: "Returns and exchange", href: storePaths.page("returns") },
    ],
    copyright: "© 2026 Bazaar Lab",
  };

  const firstVariant = (p: StorefrontProductDetail) => p.variants[0]!.id;
  const cartLines = [
    { productId: products[0]!.id, variantId: firstVariant(products[0]!), qty: 2 },
    { productId: products[34]!.id, variantId: firstVariant(products[34]!), qty: 1 },
    { productId: products[39]!.id, variantId: firstVariant(products[39]!), qty: 10 },
  ];

  const order = (n: number, status: StorefrontOrder["status"], paymentMethod: StorefrontOrder["paymentMethod"], paymentStatus: StorefrontOrder["paymentStatus"]): StorefrontOrder => {
    const items = [products[n]!, products[n + 1]!].map((p, i) => ({
      productId: p.id,
      variantId: p.variants[0]!.id,
      title: p.title,
      variantTitle: p.variants[0]!.title,
      unitPrice: p.price,
      qty: i + 1,
      lineTotal: p.price * (i + 1),
    }));
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryCharges = subtotal >= 5000 ? 0 : 250;
    const at = new Date(Date.UTC(2026, 10, 20 + (n % 7))).toISOString();
    return {
      orderId: "ORD-LAB" + String(n).padStart(5, "0"),
      status,
      paymentMethod,
      paymentStatus,
      subtotal,
      deliveryCharges,
      discount: 0,
      total: subtotal + deliveryCharges,
      createdAt: at,
      updatedAt: at,
      customerName: n % 2 === 0 ? "Ayesha Khan" : "محمد بلال",
      phone: "+923001234567",
      city: "Lahore",
      address: "House 12, Street 4, Gulberg",
      items,
    };
  };
  const orders = [order(1, "pending", "cod", "unpaid"), order(5, "dispatched", "cod", "unpaid"), order(9, "delivered", "cod", "collected"), order(13, "confirmed", "card", "paid"), order(17, "cancelled", "card", "unpaid")];

  return { fixtures: { products, reviews, articles, pages, delivery: { freeOver: 5000 }, orders }, store, nav, footer, cartLines, orders };
}
