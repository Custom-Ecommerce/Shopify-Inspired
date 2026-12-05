import type { AnnouncementData } from "./components/navbar/AnnouncementBar";
import type { FeatureItem } from "./components/misc/Features";
import type { TestimonialsProps } from "./components/misc/Testimonials";

/**
 * S11-B9d2: the theme's SAMPLE sections (its film, banner words, story, promises), for design review only. The data is in src/demo/sample.ts, which only
 * the Theme Lab imports and hands to the theme as `store.themeSample`. A live store has none, so none of it is in the storefront.
 */
export interface StilettoSample {
  announcement: AnnouncementData;
  hero: { videoSrc: string; posterImage: string; title: string; subHeading: string; buttonText: string; secondaryButtonText: string };
  marquee: string[];
  philosophy: { heading: string; title: string; buttonText: string; buttonLink: string };
  videoStory: { videoSrc: string; title: string; buttonText: string; buttonLink: string };
  testimonials: TestimonialsProps;
  features: FeatureItem[];
  showcase: { label: string; title: string; subtitle: string; image: string; primaryBtnText: string; primaryBtnLink: string };
  footer: { newsletter: { heading: string; buttonText: string }; social: Array<{ platform: "facebook" | "instagram" | "twitter" | "site"; href: string }> };
  shippingDetails: string[];
  feedbackImages: string[];
}
