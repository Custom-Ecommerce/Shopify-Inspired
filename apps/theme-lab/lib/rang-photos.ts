/*
 * S11-B7: Rang's demo pictures on the lab catalogue. Only the Rang preview uses this, so another theme's pages never load a Rang file. The files are local
 * (apps/theme-lab/public/theme-assets/rang, listed with their licences in docs/themes/rang/ASSETS.md); nothing remote. The catalogue's shape and edge cases
 * are kept: the product with no picture stays without one, long and Urdu names stay, only the picture addresses change.
 */
import type { StorefrontProductDetail } from "@markaz/storefront-data";
import type { LabCatalogue } from "./fake-data";

const url = (name: string): string => "/theme-assets/rang/photos/" + name + "-800.webp";

/** Lawn is shown as cloth (unstitched is how much of it is sold) and made up, taken in turn so a grid does not repeat. */
const LAWN: readonly string[] = ["cloth-pink", "cloth-green", "cloth-print", "worn-orange", "cloth-blue", "cloth-embroidered", "cloth-swatches", "worn-cream"];

/** Goods are matched by name: a vase must show a vase. A name that comes twice in the catalogue takes its next picture. */
const BY_TITLE: Record<string, readonly string[]> = {
  "Classic White Kurta": ["cuff-white"],
  "Indigo Block Print Kurta": ["cloth-blue", "cloth-print"],
  "Wash and Wear Kameez": ["worn-shirt", "cuff-white"],
  "Eid Silk Kurta": ["cloth-suzani", "cuff-white"],
  "Ajrak Collar Kurta": ["cloth-embroidered", "cloth-print"],
  "Linen Kurta Pajama": ["cloth-swatches", "worn-shirt"],
  "Pashmina Shawl": ["scarf-plaid", "worn-shawl"],
  "Kashmiri Embroidered Shawl": ["worn-shawl", "cloth-suzani"],
  "Wool Dupatta": ["scarf-plaid", "cloth-print"],
  "Swati Shawl": ["cloth-pink", "scarf-plaid"],
  "Jamawar Stole": ["cloth-embroidered", "cloth-suzani"],
  "Multani Khussa": ["khussa-pair", "khussa-wall"],
  "Gold Thread Khussa": ["khussa-wall", "khussa-pair"],
  "Peshawari Chappal": ["khussa-wall", "khussa-pair"],
  "Tilla Kolhapuri": ["khussa-pair", "khussa-wall"],
  "Kids Khussa": ["khussa-wall", "khussa-pair"],
  "Sindhi Rilli Throw": ["quilt"],
  "Hala Tiles Coaster Set": ["bowls"],
  "Blue Pottery Vase": ["vase-blue", "vase-tulips"],
  "Truck Art Tray": ["spice-tray"],
  "Cushion Cover Ajrak": ["cloth-embroidered", "cloth-blue"],
  "Copper Karahi": ["copper-pots", "kettle"],
  "Sindhri Mango Box": ["mango-tree"],
  "Organic Basmati Rice 5kg": ["grain-spoon"],
  "Himalayan Pink Salt": ["salt-jar"],
  "Desi Ghee 1kg": ["ghee-jar"],
  "Kashmiri Chai Mix": ["chai-pour"],
  "Dates Ajwa 500g": ["dates"],
  "Sold Out Bridal Lehenga": ["worn-cream"],
  "Pocket Money Keychain": ["keys"],
  // The long-name and Urdu-name test products are lawn suits, whatever category slot the seeded catalogue gave them.
  "گل بہار لان سوٹ تین پیس": ["cloth-green"],
  "Extra Long Product Name For Testing: Hand Embroidered Chikankari Lawn Three Piece Suit With Chiffon Dupatta And Printed Trouser For Summer Weddings": ["cloth-print"],
};

const TEN = ["cloth-pink", "cloth-pink-near", "cloth-green", "cloth-blue", "cloth-print", "cloth-swatches", "worn-orange", "worn-cream", "worn-shawl", "cloth-suzani"];

/** Second framings that exist (a card's rollover). A picture without one stays a single picture. */
const NEAR = new Set<string>(["chai-pour-near", "cloth-blue-near", "cloth-green-near", "cloth-pink-near", "cloth-print-near", "cloth-swatches-near", "honey-jar-near", "khussa-pair-near", "scarf-plaid-near", "worn-cream-near", "worn-orange-near", "worn-shawl-near"]);
const withNear = (name: string): readonly string[] => (NEAR.has(name + "-near") ? [name, name + "-near"] : [name]);

/** What each colour option shows: cloth or a garment of that colour. */
const COLOUR: Record<string, string> = {
  Maroon: "cloth-pink",
  "Bottle green": "cloth-green",
  Mustard: "cloth-suzani",
  Ivory: "worn-cream",
  Navy: "cloth-blue",
  Teal: "scarf-plaid",
  Rust: "worn-orange",
};

const unique = (names: readonly string[]): string[] => [...new Set(names)];

function withPictures(product: StorefrontProductDetail, names: readonly string[], colourSwatches: boolean): StorefrontProductDetail {
  const colourIndex = product.options.findIndex((option) => option.name === "Colour");
  const colours = colourSwatches && colourIndex >= 0 ? product.options[colourIndex]!.values : [];
  const all = unique([...names, ...colours.flatMap((value) => (COLOUR[value] ? [COLOUR[value] as string] : []))]);
  const images = all.map((name, n) => ({ id: product.id + "_img" + (n + 1), url: url(name), alt: product.title + " picture " + (n + 1) }));
  const idOf = (name: string | undefined): string | null => (name ? (images[all.indexOf(name)]?.id ?? null) : null);
  return {
    ...product,
    images,
    primaryImage: images[0] ? { url: images[0].url, alt: images[0].alt } : null,
    // A colour picture only where it is a true picture of that colour; elsewhere the colour is drawn as a text pill.
    variants: product.variants.map((variant) => ({ ...variant, imageId: colours.length > 0 ? idOf(COLOUR[variant.optionValues[colourIndex] ?? ""]) : null })),
  };
}

const COVERS = ["sewing", "spices", "pots-flowers"];

const STORY = "We are a family business from Lahore. Our clothes are stitched by hand, and our home goods come from craftspeople we have known for years. ہاتھ سے بنے کپڑے۔";

export function withRangPhotos(catalogue: LabCatalogue): LabCatalogue {
  let lawn = 0;
  const seen = new Map<string, number>();
  const products = catalogue.fixtures.products.map((product) => {
    if (product.images.length === 0) return product;
    const category = product.categorySlugs[0];
    if (product.title === "Ten Picture Gallery Suit") return withPictures(product, TEN, true);
    const named = BY_TITLE[product.title];
    if (named) {
      const turn = seen.get(product.title) ?? 0;
      seen.set(product.title, turn + 1);
      return withPictures(product, withNear(named[turn % named.length] as string), false);
    }
    if (category === "lawn" || category === "kurta") {
      const main = LAWN[lawn % LAWN.length] as string;
      lawn += 1;
      return withPictures(product, withNear(main), category === "lawn");
    }
    return withPictures(product, ["cloth-swatches"], false);
  });
  // Covers so the journal can be judged with pictures. A live store's cover must be https; these are local files and exist only in this preview.
  const articles = catalogue.fixtures.articles?.map((article, index) => ({ ...article, coverImageUrl: url(COVERS[index % COVERS.length] as string) }));
  return {
    ...catalogue,
    // No banner of its own: the theme's default hero (its demo clip) is what a store without one shows. A fuller description, to judge "About".
    store: { ...catalogue.store, bannerUrl: null, description: STORY },
    fixtures: { ...catalogue.fixtures, products, articles },
  };
}
