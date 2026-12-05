export interface BrandDisplayProps {
  brand: {
    name: string;
    href?: string;
    logo?: string;
  };
  menuLogo?: string;
  className?: string;
  /** A small bar (checkout, tracking, review): a smaller mark or one line of the name. */
  compact?: boolean;
}
