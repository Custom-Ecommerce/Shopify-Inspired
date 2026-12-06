import localFont from "next/font/local";

/**
 * Self-hosted platform theme fonts for the MARKETING routes only (Sprint 15a). Seller stores keep their own faces (components/theme-scope.tsx, lib/theme-fonts.ts)
 * and never get these classes. Same files and variables as the seller portal; only Inter is preloaded.
 */
const inter = localFont({
  src: "../../../packages/design-tokens/fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  preload: true,
});

const jetbrainsMono = localFont({
  src: "../../../packages/design-tokens/fonts/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-jetbrains-mono",
  preload: false,
});

const poppins = localFont({
  src: [
    { path: "../../../packages/design-tokens/fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../packages/design-tokens/fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../packages/design-tokens/fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../../packages/design-tokens/fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
  preload: false,
});

const robotoMono = localFont({
  src: "../../../packages/design-tokens/fonts/roboto-mono-latin-wght-normal.woff2",
  weight: "100 700",
  display: "swap",
  variable: "--font-roboto-mono",
  preload: false,
});

export const FONT_VARIABLE_CLASSES = [inter.variable, jetbrainsMono.variable, poppins.variable, robotoMono.variable].join(" ");
