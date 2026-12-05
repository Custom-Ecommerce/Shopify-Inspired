import type { NormalizedProduct } from "../../../model";

export interface ProductShowcaseBanner {
  label: string;
  title: string;
  /** The seller's own words (a category name), rendered as text. When set it replaces `title` (the sample's markup). */
  titleText?: string;
  subtitle: string;
  image: string;
  primaryBtnText: string;
  primaryBtnLink: string;
}

export interface ProductShowcaseProps {
  banner: ProductShowcaseBanner | null;
  products: NormalizedProduct[];
}
