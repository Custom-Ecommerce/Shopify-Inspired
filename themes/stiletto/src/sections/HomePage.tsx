import type { NormalizedCategory, NormalizedProduct } from "../model";
import type { HeroProps } from "../types/components/hero/Hero";
import type { AnnouncementData } from "../types/components/navbar/AnnouncementBar";
import type { SearchDrawerData } from "../types/components/navbar/SearchDrawer";
import type { CartDrawerData } from "../types/components/navbar/CartDrawer";
import type { NavItem } from "../types/components/navbar/NavItem";
import type { PhilosophyProps } from "../types/components/misc/Philosophy";
import type { VideoStoryProps } from "../types/components/misc/VideoStory";
import type { TestimonialsProps } from "../types/components/misc/Testimonials";
import type { FeatureItem } from "../types/components/misc/Features";
import type { FooterConfig } from "../types/components/footer/Footer";
import type { ProductShowcaseBanner } from "../types/components/showcase/ProductShowcase";
import {
  CategoryCarousel,
  FeaturedEdit,
  Header,
  Hero,
  Marquee,
  Philosophy,
  ProductShowcase,
  Testimonials,
  VideoStory,
  Features,
  Footer,
} from "../components";
import { productMatchesCategory } from "../shared/lib/productCategoryMatch";
import { paths } from "../adapters/paths";
import { EmptyShelves } from "../components/misc/EmptyShelves";

// ============================================================================
// HomePage — Stiletto theme's home page composition.
// ----------------------------------------------------------------------------
// Extracted from `apps/store-undergarments/app/page.tsx` (Phase 6). This is
// the theme's opinion of how its own components are laid out and sequenced
// for the storefront homepage; the *data* powering it is still 100% owned by
// the consuming app (fetched server-side, passed in as props). Keeping data
// fetching in the app and composition in the theme is what lets a second
// theme implement its own `HomePage` with a totally different layout while
// reusing the exact same app-level data contract.
// ============================================================================

export interface HomePageProps {
  categories: NormalizedCategory[];
  products: NormalizedProduct[];
  navConfig: {
    announcement?: AnnouncementData;
    brand: { name: string; href: string; logo?: string };
    menuLogo?: string;
    navLinks: NavItem[];
    searchDrawer?: SearchDrawerData;
    cartDrawer?: CartDrawerData;
  };
  homeConfig: {
    hero: HeroProps;
    marquee: string[];
    philosophy: PhilosophyProps | null;
    videoStory: VideoStoryProps | null;
  };
  testimonials: TestimonialsProps;
  featuresConfig: FeatureItem[];
  footerConfig: FooterConfig;
  productShowcase: {
    banner: ProductShowcaseBanner | null;
  };
  /** Sprint 7 (S7-B7): the sections the seller switched on. Absent means all on (the theme demo and older callers). */
  sections?: { featured: boolean; categories: boolean; reviews: boolean; blog: boolean };
  /** S11-B9d1: the products the seller marked to feature. */
  picks?: NormalizedProduct[];
}

export function HomePage({
  categories,
  products,
  navConfig,
  homeConfig,
  testimonials,
  featuresConfig,
  footerConfig,
  productShowcase,
  sections,
  picks = [],
}: HomePageProps) {
  const { hero, marquee, philosophy, videoStory } = homeConfig;
  // Only tabs with something in them; a category with no product of its own gets no tab.
  const featuredTabs = [
    ...(picks.length > 0 ? [{ label: "Featured", products: picks }] : []),
    ...categories.map((cat) => ({ label: cat.title, products: products.filter((p) => productMatchesCategory(p, cat)) })),
  ].filter((tab) => tab.products.length > 0);
  const show = { featured: true, categories: true, reviews: true, ...sections };

  return (
    <div className="min-h-screen bg-[var(--brand-background)]">
      <Header
        announcement={navConfig.announcement}
        brand={navConfig.brand}
        navLinks={navConfig.navLinks}
        categories={categories}
        searchDrawerData={navConfig.searchDrawer}
        cartDrawerData={navConfig.cartDrawer}
        menuLogo={navConfig.menuLogo}
      />

      <main className="relative w-full">
        <Hero {...hero} />
        <Marquee messages={marquee} />
        {philosophy ? <Philosophy {...philosophy} /> : null}

        <div className="w-full h-4 md:h-5 bg-[var(--separator-bg)] border-t border-[var(--separator-border)]" />

        {/* S11-VERIFY: a section with nothing to show is left out (D-130), and a store with no products says so plainly. */}
        {products.length === 0 ? <EmptyShelves /> : null}

        {show.categories && categories.length > 0 && <CategoryCarousel title="Shop by Category" items={categories} />}

        {productShowcase.banner || products.length > 0 ? <ProductShowcase banner={productShowcase.banner} products={products} /> : null}

        <div className="w-full h-4 md:h-5 bg-[var(--separator-bg)] border-t border-[var(--separator-border)]" />

        {show.featured && featuredTabs.length > 0 && (
          <>
          <FeaturedEdit
            title="Featured Products"
            buttonText="View All"
            buttonLink={paths.catalog}
            tabs={featuredTabs}
          />

          <div className="w-full h-4 md:h-5 bg-[var(--separator-bg)] border-t border-[var(--separator-border)]" />
          </>
        )}

        {show.reviews && <Testimonials {...testimonials} />}
        {videoStory ? <VideoStory {...videoStory} /> : null}
        <Features data={featuresConfig} />
        <Footer config={footerConfig} />
      </main>
    </div>
  );
}
