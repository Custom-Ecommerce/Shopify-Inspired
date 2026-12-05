export interface HeroProps {
  /** S11-B9d2: a film only from the sample (the Theme Lab). A store has its own picture, or none: then the colour block. */
  videoSrc?: string;
  posterImage?: string;
  title: string;
  /** Sprint 7 (S7-B7): a seller's own title, rendered as a plain text node. When set it replaces `title`, which is the theme's own markup. */
  titleText?: string;
  /** Sprint 7 (S7-B7): the seller's hero picture (a URL of their own media). When set it replaces the background video. */
  imageSrc?: string;
  /** S11-B9d1: the seller's own phone picture; only with imageSrc. */
  imageSrcMobile?: string;
  subHeading: string;
  buttonText: string;
  buttonLink: string;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
}
