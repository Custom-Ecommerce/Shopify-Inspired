/*
 * Theme fonts in the lab, through next/font as in the storefront (apps/storefront/lib/theme-fonts-milli.ts is the same declaration): Next downloads them
 * once while compiling and serves them itself, so a page never calls a font host and never depends on a font installed on the machine.
 * preload is off on purpose: a preload link would fetch a theme's files on every theme's page. A file is fetched only when the active theme draws with it
 * (the Urdu faces only when Urdu letters are on the page). adjustFontFallback is off so the local fallback face cannot take the Urdu letters.
 * Imported by the preview layout only, never by lib/themes.ts (the lab's checks read that file outside Next).
 */
import { Bodoni_Moda, Bricolage_Grotesque, Figtree, Hanken_Grotesk, Manrope, Marcellus, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";

const milliBody = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-milli-body", display: "swap", preload: false, adjustFontFallback: false });
const milliDisplay = Marcellus({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-milli-display", display: "swap", preload: false, adjustFontFallback: false });
const milliUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-milli-urdu", display: "swap", preload: false, adjustFontFallback: false });
const milliUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-milli-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

const rangBody = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-rang-body", display: "swap", preload: false, adjustFontFallback: false });
const rangDisplay = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-rang-display", display: "swap", preload: false, adjustFontFallback: false });
const rangUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-rang-urdu", display: "swap", preload: false, adjustFontFallback: false });
const rangUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-rang-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

const noorBody = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-noor-body", display: "swap", preload: false, adjustFontFallback: false });
const noorDisplay = Bodoni_Moda({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-noor-display", display: "swap", preload: false, adjustFontFallback: false });
const noorUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-noor-urdu", display: "swap", preload: false, adjustFontFallback: false });
const noorUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-noor-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

/** Font variable classes put on <html> for a theme. A theme not listed uses the local stacks in lib/themes.ts. */
export const labThemeFontClasses: Record<string, string[]> = {
  milli: [milliBody.variable, milliDisplay.variable, milliUrdu.variable, milliUrduDisplay.variable],
  rang: [rangBody.variable, rangDisplay.variable, rangUrdu.variable, rangUrduDisplay.variable],
  noor: [noorBody.variable, noorDisplay.variable, noorUrdu.variable, noorUrduDisplay.variable],
};
