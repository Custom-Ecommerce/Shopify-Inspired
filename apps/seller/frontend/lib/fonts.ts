import localFont from "next/font/local";

/**
 * Self-hosted theme fonts (Sprint 15a). Latin subset, font-display swap, files in packages/design-tokens/fonts. Each one only sets a CSS variable; a theme
 * picks it up in its own override file (amber-minimal: Inter + JetBrains Mono, candyland: Poppins + Roboto Mono, the others use the system stack).
 * Only Inter is preloaded (the default theme). The rest are declared but a browser downloads a face only when text really uses it, so a user of another
 * theme never fetches Poppins.
 */
const inter = localFont({
  src: "../../../../packages/design-tokens/fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  preload: true,
});

const jetbrainsMono = localFont({
  src: "../../../../packages/design-tokens/fonts/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-jetbrains-mono",
  preload: false,
});

const poppins = localFont({
  src: [
    { path: "../../../../packages/design-tokens/fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../packages/design-tokens/fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../packages/design-tokens/fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../../../packages/design-tokens/fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
  preload: false,
});

const robotoMono = localFont({
  src: "../../../../packages/design-tokens/fonts/roboto-mono-latin-wght-normal.woff2",
  weight: "100 700",
  display: "swap",
  variable: "--font-roboto-mono",
  preload: false,
});

/** The classes for <html>: they define the four font variables the themes refer to. */
export const FONT_VARIABLE_CLASSES = [inter.variable, jetbrainsMono.variable, poppins.variable, robotoMono.variable].join(" ");
