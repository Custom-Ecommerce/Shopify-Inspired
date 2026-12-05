import { Bebas_Neue, Space_Mono } from "next/font/google";
import { milliFontClasses } from "./theme-fonts-milli";
import { noorFontClasses } from "./theme-fonts-noor";
import { rangFontClasses } from "./theme-fonts-rang";

// Stiletto's fonts, the same faces the original app's root layout loaded. S11-B9d1: preload is off for every theme, so one theme's files are never
// fetched on another theme's page (a preload link is written for a whole route, not for the active theme).
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--custom-heading", display: "swap", preload: false });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--custom-sans", display: "swap", preload: false });

/** Font variable classes per scoped theme. Applied to <html> by ThemeScope so portalled drawers resolve them too. */
export const themeFonts: Record<string, string> = {
  stiletto: [bebas.variable, spaceMono.variable].join(" "),
  milli: milliFontClasses,
  rang: rangFontClasses,
  noor: noorFontClasses,
};

/** The utility classes the original <html> element carried. */
export const themeHtmlClasses: Record<string, string> = {
  stiletto: "h-full antialiased font-sans",
};
