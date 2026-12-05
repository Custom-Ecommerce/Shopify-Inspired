import type { CatalogPageData } from "./catalog";
import type { ProductDetailVM } from "./product-detail";
import type { ProductCardVM } from "./product-card";
import type { CategoryVM } from "./chrome";
import type { StorefrontProductReviews } from "../transport/types";
import type { ContentTree } from "@markaz/platform-kit/content-markdown";
import type { ArticleCardVM, ArticleVM } from "../domain/content";
import type { StorefrontThemeConfig } from "@markaz/contracts";

/** Shell-level view-models consumed by a theme's Layout (ThemeModule contract v1). */
export interface StoreVM {
  name: string;
  logoUrl: string | null;
  announcement: string | null;
  currency: string;
  locale: string;
  /** Sprint 4 SB-5: what the seller saved in settings. Optional, so a theme or a demo that has none still works. */
  description?: string | null;
  bannerUrl?: string | null;
  contact?: { phone: string | null; whatsapp: string | null; email: string | null; address: string | null; city: string | null };
  social?: { facebook: string | null; instagram: string | null; tiktok: string | null; whatsapp: string | null } | null;
  /** The seller's delivery time text, for example "2 to 4 days". */
  deliveryEstimate?: string | null;
  /** S11-B6b: orders from this many rupees ship free; null or absent when the store has no such offer. A theme shows it only through freeDeliveryProgress. */
  freeDeliveryOver?: number | null;
  /** Sprint 7 (S7-B7): the validated theme config of the store (defaults filled in server-side). Absent for a theme demo and for a theme that has no config: the defaults then apply. */
  themeConfig?: StorefrontThemeConfig | null;
  /** S11-B9d1 (D-130): the seller's own words and pictures. Absent or null: nothing was written, and nothing is shown. Themes read them through domain/store-content. */
  tagline?: string | null;
  about?: { title: string | null; text: string | null; imageUrl: string | null } | null;
  openingHours?: string | null;
  footerNote?: string | null;
  /** The seller's return window in days, or null: none is offered. */
  returnWindowDays?: number | null;
  /** S11-B9d2: ONLY the Theme Lab sets these two, for design review: its own hero film and a theme's sample sections. The storefront never does. */
  heroMedia?: { videoUrl: string; posterUrl: string } | null;
  themeSample?: unknown;
}

export interface NavLinkVM {
  label: string;
  href: string;
}

export interface NavVM {
  links: NavLinkVM[];
}

export interface FooterVM {
  links: NavLinkVM[];
  copyright: string;
}

/** Page props. Where a presenter already existed, its prop shape is kept unchanged. */
export interface HomePageProps {
  featured: ProductCardVM[];
  /** S11-B9d1: the products the seller marked "feature on homepage" (newest first, at most 8). Absent when none is marked. */
  picks?: ProductCardVM[];
  /** Categories and the whole catalogue, for themes that group by category. */
  categories?: CategoryVM[];
  products?: ProductCardVM[];
  /** S11-B6c: the three newest published articles, for a "from the journal" section. Absent when the store has none or they could not be read. */
  articles?: ArticleCardVM[];
}
export interface CatalogPageProps {
  data: CatalogPageData;
}
export interface ProductPageProps {
  slug: string;
  /** Loaded on the server for a live store. Omitted by the demo, which loads it on the client. */
  product?: ProductDetailVM;
  /**
   * Sprint 5 EP-21.US01.T03: the product's approved reviews (first page, newest first) with the average and the count, read on the server under the
   * product's cache tag. Omitted by the demo: a theme then uses useProductReviews, which reads them through the transport.
   */
  reviews?: StorefrontProductReviews | null;
}
export interface SearchPageProps {
  query: string;
  results: ProductCardVM[];
}
export type CartPageProps = Record<string, never>;
export type CheckoutPageProps = Record<string, never>;
export interface OrderConfirmationPageProps {
  orderId: string;
  /**
   * EP-07.US01.T05: a wa.me link to the store's WhatsApp number with a prefilled question about this order, built on the
   * server from the public store data. Absent or null when the store has no WhatsApp number (or for the demo).
   */
  sellerWhatsappLink?: string | null;
}
export interface OrderTrackingPageProps {
  orderId?: string;
}
export interface ContentPageProps {
  title: string;
  /** Plain text: the default copy, or the store's page as plain words (a theme without a tree renderer shows this). */
  body: string;
  /** Sprint 7 (S7-B3): the store's own page as the SAFE TREE. Render it with renderContentTree; when it is absent the page is default copy, shown as `body`. */
  content?: ContentTree;
  /** Sprint 7 (S7-B4): the address of the page (about, contact ...). The contact page shows the store's contact form. */
  slug?: string;
  /** S11-B9d2: the seller's own About picture, on the About page built from their settings. */
  imageUrl?: string | null;
}
/** Sprint 7 (S7-B3): the blog list, published articles newest first. */
export interface BlogPageProps {
  articles: ArticleCardVM[];
  page: number;
  totalPages: number;
}
/** Sprint 7 (S7-B3): one published article, its text as the safe tree. */
export interface ArticlePageProps {
  article: ArticleVM;
}
export type NotFoundPageProps = Record<string, never>;
/** The list lives in the browser, so the page loads it with useFavouriteProducts. */
export type FavouritesPageProps = Record<string, never>;
export interface CollectionsPageProps {
  categories: CategoryVM[];
}
export interface CollectionPageProps {
  slug: string;
  category: CategoryVM;
  products: ProductCardVM[];
}
export interface FeedbackPageProps {
  productSlug?: string;
  orderId?: string;
}
export interface UnavailablePageProps {
  message?: string;
  /** A link back to the page that failed, for server pages. */
  retryHref?: string;
  /** A retry that runs in the browser, for client error boundaries (their reset). */
  onRetry?: () => void;
}
/* @theme-integration-patch:pages */
