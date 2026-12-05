/*
 * S11-B6b: Milli's demo photographs on the lab catalogue. Only the Milli preview uses this, so another theme's pages never load a Milli file. The files are
 * local (apps/theme-lab/public/theme-assets/milli, listed with their licences in docs/themes/milli/ASSETS.md); nothing remote. The catalogue's shape and
 * edge cases are kept: the product with no picture stays without one, long and Urdu names stay, only the picture addresses change.
 */
import type { StorefrontProductDetail } from "@markaz/storefront-data";
import type { LabCatalogue } from "./fake-data";

const url = (name: string): string => "/theme-assets/milli/photos/" + name + "-800.webp";

/** Garments are drawn in turn, so a grid does not repeat one photo even when two products share a name. */
const LAWN = ["lawn-red", "lawn-orange", "lawn-white", "lawn-green", "lawn-blue-grey", "lawn-red-floral", "lawn-black", "lawn-pink"];

/** Goods are matched by name: a vase must show a vase. The first picture is the card's, the second its rollover. */
const BY_TITLE: Record<string, readonly string[]> = {
  "Indigo Block Print Kurta": ["kurta-navy", "kurta-navy-detail"],
  "Wash and Wear Kameez": ["kurta-black", "kurta-black-detail"],
  "Eid Silk Kurta": ["kurta-green", "kurta-green-detail"],
  "Linen Kurta Pajama": ["kurta-white-front", "kurta-white-bench"],
  "Pashmina Shawl": ["shawl-beige", "shawl-beige-detail"],
  "Kashmiri Embroidered Shawl": ["shawl-black", "shawl-black-full"],
  "Wool Dupatta": ["shawl-rack", "shawl-cream-knit"],
  "Swati Shawl": ["shawl-plaid", "shawl-plaid-detail"],
  "Jamawar Stole": ["shawl-floral", "shawl-floral-detail"],
  "Multani Khussa": ["khussa-red", "khussa-red-side"],
  "Gold Thread Khussa": ["khussa-red-pair", "khussa-red"],
  "Peshawari Chappal": ["chappal-tan-front", "chappal-tan"],
  "Kids Khussa": ["khussa-red-side", "khussa-red-pair"],
  "Hala Tiles Coaster Set": ["tiles-set", "tiles-painted"],
  "Blue Pottery Vase": ["pottery-vase", "pottery-jar"],
  "Copper Karahi": ["kettle-copper", "pot-brass"],
  "Organic Basmati Rice 5kg": ["rice-grains", "rice-bowl"],
  "Himalayan Pink Salt": ["salt-pink-bowl", "salt-pink-spoon"],
  "Desi Ghee 1kg": ["ghee-jar"],
  "Kashmiri Chai Mix": ["chai-pour", "chai-cups"],
  "Dates Ajwa 500g": ["dates-bowl", "dates-pile"],
  "Sold Out Bridal Lehenga": ["bridal-red", "bridal-red-detail"],
  "Pocket Money Keychain": ["keychain-copper"],
  // The long-name and Urdu-name test products are lawn suits, whatever category slot the seeded catalogue gave them.
  "گل بہار لان سوٹ تین پیس": ["lawn-pink", "lawn-pink-detail"],
  "Extra Long Product Name For Testing: Hand Embroidered Chikankari Lawn Three Piece Suit With Chiffon Dupatta And Printed Trouser For Summer Weddings": ["lawn-printed-white", "lawn-printed-white-detail"],
};

/** What each colour option shows: a real garment of that colour. */
const COLOUR: Record<string, string> = {
  Maroon: "lawn-plum",
  "Bottle green": "lawn-green",
  Mustard: "lawn-orange",
  Ivory: "lawn-cream",
  Navy: "kurta-navy",
  Teal: "lawn-aqua",
  Rust: "lawn-red",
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

const COVERS = ["lawn-red-detail", "plate-painted", "lawn-pink-detail"];

const STORY = "We are a family business from Lahore. Our clothes are stitched by hand, and our home goods come from craftspeople we have known for years. ہاتھ سے بنے کپڑے۔";

export function withMilliPhotos(catalogue: LabCatalogue): LabCatalogue {
  let lawn = 0;
  const products = catalogue.fixtures.products.map((product) => {
    if (product.images.length === 0) return product;
    const category = product.categorySlugs[0];
    if (product.title === "Ten Picture Gallery Suit") return withPictures(product, ["lawn-black", "lawn-black-detail", "lawn-green-back"], true);
    const named = BY_TITLE[product.title];
    if (named) return withPictures(product, named, false);
    if (category === "lawn" || category === "kurta") {
      const main = LAWN[lawn % LAWN.length] as string;
      lawn += 1;
      const second = main === "lawn-green" ? "lawn-green-back" : main + "-detail";
      return withPictures(product, [main, second], category === "lawn");
    }
    return withPictures(product, ["shawl-floral", "shawl-floral-detail"], false);
  });
  // Covers so the journal can be judged with pictures. A live store's cover must be https; these are local files and exist only in this preview.
  const articles = catalogue.fixtures.articles?.map((article, index) => ({ ...article, coverImageUrl: url(COVERS[index % COVERS.length] as string) }));
  return {
    ...catalogue,
    // No banner of its own: the theme's default hero (its demo video) is what a store without one shows. A fuller description, to judge "About".
    store: { ...catalogue.store, bannerUrl: null, description: STORY },
    fixtures: { ...catalogue.fixtures, products, articles },
  };
}
