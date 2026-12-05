export interface FooterConfig {
  brand: { name: string; href: string; logo?: string; description?: string };
  /** The store's own contact details and social links (live stores). Missing: the theme's demo footer. */
  contact?: { phone: string | null; whatsapp: string | null; email: string | null; address: string | null; city: string | null };
  social?: { facebook: string | null; instagram: string | null; tiktok: string | null; whatsapp: string | null } | null;
  /** Sprint 7 (S7-B3): links to the store's published pages (footer pages) and its blog. Live stores only. */
  storeLinks?: Array<{ label: string; href: string }>;
  /** S11-B9d1: the seller's own words (live stores). */
  tagline?: string | null;
  openingHours?: string | null;
  footerNote?: string | null;
  /** The sign-up box with its offer: the sample only (a live store has no newsletter, and made no offer). */
  newsletter?: {
    heading: string;
    buttonText: string;
  };
  /** The sample footer's placeholder social marks. Never given for a store. */
  sampleSocial?: Array<{ platform: "facebook" | "instagram" | "twitter" | "site"; href: string }>;
}

export interface FooterProps {
  config: FooterConfig;
}
