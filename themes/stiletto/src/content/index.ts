import { aboutOf, heroPicturesOf, heroWordsOf, storePaths, type CategoryVM, type StoreVM } from "@markaz/storefront-data";
import type { AnnouncementData, CartDrawerData, FooterConfig, HeroProps, NavItem, PhilosophyProps, SearchDrawerData, VideoStoryProps, TestimonialsProps, FeatureItem, ProductShowcaseBanner } from "../types";
import type { NormalizedCategory, StoreData } from "../model";
import { paths } from "../adapters/paths";
import { applyAnnouncementConfig, applyHeroConfig, applyStoreLinks, stilettoThemeView, type StilettoSections } from "./theme-config";

export interface StilettoContent {
  brandName: string;
  navConfig: {
    announcement: AnnouncementData;
    brand: { name: string; href: string; logo?: string };
    menuLogo?: string;
    navLinks: NavItem[];
    searchDrawer: SearchDrawerData;
    cartDrawer: CartDrawerData;
  };
  /** philosophy and videoStory are null when the store has nothing of its own for them: the section is then not drawn. */
  homeConfig: { hero: HeroProps; marquee: string[]; philosophy: PhilosophyProps | null; videoStory: VideoStoryProps | null };
  testimonials: TestimonialsProps;
  featuresConfig: FeatureItem[];
  footerConfig: FooterConfig;
  /** banner is null when no category has a picture of the seller's own: the panel is then not drawn. */
  productShowcase: { banner: ProductShowcaseBanner | null };
  shippingDetails: string[];
  feedbackImages: string[];
  /** Sprint 7 (S7-B7): which home sections the seller switched on (all on by default). */
  sections: StilettoSections;
}

export interface StilettoContentOptions {
  /** Whether the store has anything to sell (the hero's plain button needs it). */
  hasProducts?: boolean;
  /** The first category with a picture the seller uploaded for it, or null. */
  bannerCategory?: CategoryVM | null;
}

/**
 * S11-B9d2 (D-130): everything the theme says on a store, from the STORE's own words and pictures. The theme has no words, pictures or films of its own on a
 * live store: what the store did not write is not said, and the section is left out. The design's samples (src/demo/sample.ts) are used only when the host
 * hands them in as `store.sample`, which only the Theme Lab does.
 */
export function buildStilettoContent(store: StoreData, categories: NormalizedCategory[], storeLinks: Array<{ label: string; href: string }> = [], options: StilettoContentOptions = {}): StilettoContent {
  const sample = store.sample ?? null;
  // Sprint 7 (S7-B7): the seller's theme config, validated again here and defaulted.
  const { config, sections } = stilettoThemeView(store);
  // Only the store's own logo. Without one BrandDisplay writes the store's name (the theme wordmark in the lab).
  const logo = store.logoUrl ?? undefined;
  const menuLogo = logo;
  const announcement: AnnouncementData = store.announcement ? { messages: [store.announcement], showArrows: false } : (sample?.announcement ?? { messages: [], showArrows: false });

  const factsOfStore: Pick<StoreVM, "name" | "tagline" | "themeConfig" | "bannerUrl" | "about" | "description"> = {
    name: store.name,
    tagline: store.tagline ?? null,
    themeConfig: config,
    bannerUrl: store.bannerUrl ?? null,
    about: store.about ?? null,
    description: store.description ?? null,
  };
  const words = heroWordsOf(factsOfStore, options.hasProducts ?? false);
  const pictures = heroPicturesOf(factsOfStore);
  const about = aboutOf(factsOfStore);
  const bannerCategory = options.bannerCategory ?? null;

  const hero: HeroProps = sample
    ? applyHeroConfig({ ...sample.hero, buttonLink: paths.catalog, secondaryButtonLink: categories[0]?.href ?? paths.collections, ...(store.bannerUrl ? { posterImage: store.bannerUrl } : {}) }, config)
    : {
        title: "",
        titleText: words.title,
        subHeading: words.subtitle ?? "",
        buttonText: words.button?.label ?? "",
        buttonLink: words.button?.href ?? "",
        ...(pictures.wide ? { imageSrc: pictures.wide } : {}),
        ...(pictures.phone ? { imageSrcMobile: pictures.phone } : {}),
        ...(categories.length > 0 ? { secondaryButtonText: "Collections", secondaryButtonLink: paths.collections } : {}),
      };

  return {
    brandName: store.name,
    navConfig: {
      announcement: applyAnnouncementConfig(announcement, config),
      brand: { name: store.name, href: paths.home, logo },
      menuLogo,
      navLinks: categories.map((c) => ({ label: c.title, href: c.href, hasMegaMenu: true, image: c.image })),
      searchDrawer: { popularCollections: categories.map((c) => c.title) },
      cartDrawer: { emptyStateLinks: categories.map((c) => ({ label: "SHOP " + c.title.toUpperCase(), href: c.href })) },
    },
    homeConfig: {
      hero,
      marquee: sample?.marquee ?? [],
      philosophy: sample
        ? sample.philosophy
        : about
          ? { heading: about.title, title: "", titleText: about.text, buttonText: store.about?.text ? "Read more" : "", buttonLink: storePaths.page("about") }
          : null,
      videoStory: sample?.videoStory ?? null,
    },
    testimonials: sample?.testimonials ?? { heading: "", quotes: [] },
    featuresConfig: sample?.features ?? [],
    footerConfig: {
      brand: { name: store.name, href: paths.home, logo: menuLogo, description: store.description ?? "" },
      // The sample footer keeps its own look (no contacts block, its social marks and sign-up box); a store's footer is its own facts.
      contact: sample ? undefined : (store.contact ?? { phone: null, whatsapp: null, email: null, address: null, city: null }),
      social: sample ? undefined : store.social,
      storeLinks: sample ? undefined : applyStoreLinks(storeLinks, config),
      newsletter: sample?.footer.newsletter,
      sampleSocial: sample?.footer.social,
      tagline: store.tagline ?? null,
      openingHours: store.openingHours ?? null,
      footerNote: store.footerNote ?? null,
    },
    productShowcase: {
      banner: sample
        ? sample.showcase
        : bannerCategory?.image
          ? { label: "Collection", title: "", titleText: bannerCategory.name, subtitle: bannerCategory.description ?? "", image: bannerCategory.image.url, primaryBtnText: "Shop all", primaryBtnLink: bannerCategory.href }
          : null,
    },
    shippingDetails: sample?.shippingDetails ?? (store.deliveryEstimate ? ["Estimated delivery: " + store.deliveryEstimate + "."] : []),
    feedbackImages: sample?.feedbackImages ?? [],
    sections,
  };
}
