/*
 * S11-B8: Noor's demo boutique on the lab catalogue. Only the Noor preview uses this, so another theme's pages never load a Noor file. The files are local
 * (apps/theme-lab/public/theme-assets/noor, listed with their licences in docs/themes/noor/ASSETS.md); nothing remote. The catalogue's shape and edge cases
 * are kept (ids, slugs, prices, stock, options, the product with no picture, the long and Urdu names); the names and pictures become a boutique's, so a
 * jewellery theme is not judged on groceries.
 */
import { parseContent } from "@markaz/platform-kit/content-markdown";
import type { StorefrontProductDetail } from "@markaz/storefront-data";
import type { LabCatalogue } from "./fake-data";

const url = (name: string): string => "/theme-assets/noor/photos/" + name + "-800.webp";

const CATEGORY_NAMES: Record<string, string> = { lawn: "Occasion wear", kurta: "Bridal", shawls: "Shawls", khussa: "Jewellery", home: "Fragrance", grocery: "Gifts" };

/** The lab's title -> the boutique's title and its pictures. A title that comes twice in the catalogue takes its next picture first. */
const BY_TITLE: Record<string, [string, readonly string[]]> = {
  "Gulnar Lawn 3 Piece": ["Black Chiffon Suit", ["suit-black", "suit-black-near"]],
  "Sehra Printed Lawn": ["Powder Grey Formal", ["suit-grey", "suit-grey-near"]],
  "Chikankari Lawn Suit": ["Cream Organza Suit", ["suit-cream"]],
  "Bahar Digital Print": ["Amber Silk Suit", ["suit-orange", "suit-orange-near"]],
  "Mehak Embroidered Lawn": ["Plum Velvet Suit", ["suit-plum", "suit-black-near"]],
  "Noor Jahan Lawn": ["Aqua Festive Kurta", ["suit-aqua"]],
  "Classic White Kurta": ["Ivory Groom Kurta", ["kurta-white"]],
  "Indigo Block Print Kurta": ["Navy Nikah Kurta", ["kurta-navy", "kurta-white"]],
  "Wash and Wear Kameez": ["Mehndi Green Suit", ["suit-green"]],
  "Eid Silk Kurta": ["Barat Red Ensemble", ["suit-red", "suit-red-near"]],
  "Ajrak Collar Kurta": ["Bridal Henna Set", ["henna-bride", "gold-dress"]],
  "Linen Kurta Pajama": ["Walima Veil Set", ["veil-window", "bouquet"]],
  "Pashmina Shawl": ["Pashmina Wrap", ["shawl-beige", "shawl-knit"]],
  "Kashmiri Embroidered Shawl": ["Embroidered Black Shawl", ["shawl-black"]],
  "Wool Dupatta": ["Knitted Ivory Cape", ["shawl-knit"]],
  "Swati Shawl": ["Floral Velvet Shawl", ["shawl-floral-near"]],
  "Jamawar Stole": ["Jamawar Stole", ["shawl-floral-near"]],
  "Multani Khussa": ["Garnet Heart Locket", ["locket"]],
  "Gold Thread Khussa": ["Blue Stone Necklace", ["necklace-blue"]],
  "Peshawari Chappal": ["Gold Signet Ring", ["ring-signet", "ring-gold", "ring-snake"]],
  "Tilla Kolhapuri": ["Layered Gold Chains", ["chains-gold", "chains-marble", "necklace-gold", "necklace-green"]],
  "Kids Khussa": ["Crystal Bridal Set", ["diamond-set", "necklace-bib", "earring-worn", "ring-stack"]],
  "Sindhi Rilli Throw": ["Amber Attar", ["flask-amber", "flask-porcelain"]],
  // The newest pieces of this shelf give the collection its cover, so they are scent bottles and the candles sit further down.
  "Hala Tiles Coaster Set": ["Amber Scented Candle", ["candle-jar"]],
  "Blue Pottery Vase": ["Scented Votive Candle", ["candle-glass"]],
  "Truck Art Tray": ["Porcelain Scent Flask", ["flask-porcelain", "flask-amber"]],
  "Cushion Cover Ajrak": ["Flower Water Pair", ["bottles-flowers"]],
  "Copper Karahi": ["Sapphire Scent Bottle", ["bottle-blue"]],
  "Sindhri Mango Box": ["Flower Keepsake Box", ["flower-box", "flower-jars"]],
  "Organic Basmati Rice 5kg": ["Rose Book Gift", ["roses-books", "rose-cream"]],
  "Himalayan Pink Salt": ["Jewel Casket", ["jewel-box", "locket"]],
  "Desi Ghee 1kg": ["Candlestick Pair", ["candlesticks"]],
  "Kashmiri Chai Mix": ["Flowers in Glass", ["flower-jars"]],
  "Dates Ajwa 500g": ["Cream Rose Box", ["rose-cream", "flower-box"]],
  "Sold Out Bridal Lehenga": ["Sold Out Bridal Lehenga", ["bridal-red", "bridal-red-near"]],
  // The home page's visit card takes the last unused picture: a hand with a bracelet and a ring suits it.
  "Pocket Money Keychain": ["Gold Charm Bracelet", ["bracelet-marble", "hands-ring"]],
  // The long-name and Urdu-name test products keep their names.
  "گل بہار لان سوٹ تین پیس": ["گل بہار لان سوٹ تین پیس", ["suit-green"]],
  "Extra Long Product Name For Testing: Hand Embroidered Chikankari Lawn Three Piece Suit With Chiffon Dupatta And Printed Trouser For Summer Weddings": [
    "Extra Long Product Name For Testing: Hand Embroidered Chikankari Lawn Three Piece Suit With Chiffon Dupatta And Printed Trouser For Summer Weddings",
    ["suit-cream"],
  ],
};

/** The ten-picture product: one picture for each of its seven colours, then three more views. */
const TEN = ["suit-red", "suit-green", "suit-orange", "suit-cream", "kurta-navy", "suit-aqua", "suit-plum", "suit-red-near", "suit-green-near", "suit-grey"];

/** What each colour option shows: a garment of that colour. */
const COLOUR: Record<string, string> = {
  Maroon: "suit-red",
  "Bottle green": "suit-green",
  Mustard: "suit-orange",
  Ivory: "suit-cream",
  Navy: "kurta-navy",
  Teal: "suit-aqua",
  Rust: "suit-plum",
};

const unique = (names: readonly string[]): string[] => [...new Set(names)];

function renamed(product: StorefrontProductDetail, title: string, names: readonly string[]): StorefrontProductDetail {
  const colourIndex = product.options.findIndex((option) => option.name === "Colour");
  // Only a garment gets a garment picture for each colour; a bottle with colour options keeps its own pictures.
  const garment = /^(suit|kurta|bridal)-/.test(names[0] ?? "");
  const colours = colourIndex >= 0 && garment ? product.options[colourIndex]!.values : [];
  const all = unique([...names, ...colours.flatMap((value) => (COLOUR[value] ? [COLOUR[value] as string] : []))]);
  const images = all.map((name, n) => ({ id: product.id + "_img" + (n + 1), url: url(name), alt: title + " picture " + (n + 1) }));
  const idOf = (name: string | undefined): string | null => (name ? (images[all.indexOf(name)]?.id ?? null) : null);
  return {
    ...product,
    title,
    images,
    primaryImage: images[0] ? { url: images[0].url, alt: images[0].alt } : null,
    categories: product.categories.map((category) => ({ ...category, name: CATEGORY_NAMES[category.slug] ?? category.name })),
    description: /[\u0600-\u06FF]/.test(title) ? title + "۔ پاکستان میں تیار، احتیاط سے پیک۔" : title + ". Chosen in small numbers and packed by hand in Lahore.",
    variants: product.variants.map((variant) => ({ ...variant, imageId: colourIndex >= 0 && garment ? idOf(COLOUR[variant.optionValues[colourIndex] ?? ""]) : null })),
  };
}

const REVIEW_WORDS: Record<string, string> = {
  "Fabric is soft and the colour is exactly like the picture.": "It looks even better in daylight than in the picture.",
  "Delivered in Lahore in two days. Packing was good.": "Delivered in Lahore in two days. The packing was lovely.",
  "Size runs a little small, order one size up.": "A little smaller than I expected, still very pretty.",
  "بہت اچھا کپڑا ہے، رنگ بھی بہت خوبصورت ہے۔": "بہت خوبصورت ہے، پیکنگ بھی بہت اچھی تھی۔",
  "Good value for the price. Will order again for Eid.": "Neat finish and good value. I will order again for Eid.",
};

// Landscape pictures of their own (3:2), so a journal cover is never a cut-down portrait.
const COVERS = ["gold", "attar", "henna"];
const ARTICLES: Array<[string, string]> = [
  ["How to look after gold at home", "Keep each piece apart so nothing scratches.\n\n## Cleaning\n\nWarm water and a **soft cloth** are enough.\n\n- No toothpaste\n- Dry before you store it"],
  ["Choosing attar for a wedding season", "A little goes a long way.\n\nTest on the wrist and give it an hour before you decide."],
  ["عید کے لیے تحفے", "چھوٹا سا تحفہ بھی دل سے دیا جائے تو بڑا ہوتا ہے۔\n\nیہ مضمون اردو متن کی جانچ کے لیے ہے۔"],
];

// One language: a mixed sentence set this large reads broken. Urdu is tried in the product, review and article content.
const STORY = "A small Lahore house for jewellery, attar and occasion wear, chosen piece by piece.";

export function withNoorPhotos(catalogue: LabCatalogue): LabCatalogue {
  const seen = new Map<string, number>();
  // The lab files its long-named suit on the home-goods shelf, which is the scent shelf here; the suit moves to the clothes.
  const clothes = catalogue.fixtures.products.flatMap((product) => product.categories).find((category) => category.slug === "lawn");
  const shelved = catalogue.fixtures.products.map((product) => (clothes && /suit/i.test(product.title) && product.categories.some((category) => category.slug === "home") ? { ...product, categories: [clothes] } : product));
  const products = shelved.map((product) => {
    const categories = product.categories.map((category) => ({ ...category, name: CATEGORY_NAMES[category.slug] ?? category.name }));
    // The product without a picture stays without one.
    if (product.images.length === 0) return { ...product, categories };
    if (product.title === "Ten Picture Gallery Suit") return renamed(product, product.title, TEN);
    const named = BY_TITLE[product.title];
    if (!named) return renamed(product, product.title, ["suit-grey"]);
    const [title, pictures] = named;
    const turn = seen.get(product.title) ?? 0;
    seen.set(product.title, turn + 1);
    const at = turn % pictures.length;
    return renamed(product, title, [...pictures.slice(at), ...pictures.slice(0, at)].slice(0, 4));
  });
  const titles = new Map(products.map((product) => [product.id, product.title]));
  const reviews = Object.fromEntries(Object.entries(catalogue.fixtures.reviews ?? {}).map(([slug, list]) => [slug, list.map((review) => ({ ...review, body: REVIEW_WORDS[review.body] ?? review.body }))]));
  // Covers so the journal can be judged with pictures. A live store's cover must be https; these are local files and exist only in this preview.
  const articles = catalogue.fixtures.articles?.map((article, index) => {
    const [title, words] = ARTICLES[index % ARTICLES.length]!;
    return { ...article, title, excerpt: words.split("\n")[0]!.slice(0, 140), content: parseContent(words), coverImageUrl: "/theme-assets/noor/covers/" + COVERS[index % COVERS.length] + ".webp" };
  });
  const orders = catalogue.orders.map((order) => ({ ...order, items: order.items.map((item) => ({ ...item, title: titles.get(item.productId) ?? item.title })) }));
  return {
    ...catalogue,
    orders,
    // No banner of its own: the theme's default hero (its demo clip) is what a store without one shows.
    store: { ...catalogue.store, bannerUrl: null, description: STORY, announcement: "Cash on delivery all over Pakistan" },
    fixtures: { ...catalogue.fixtures, products, reviews, articles, orders: catalogue.fixtures.orders ? orders : undefined },
  };
}
