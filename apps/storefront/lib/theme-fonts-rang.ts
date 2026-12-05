/*
 * Rang's fonts for the storefront (connected in S11-B9d1 through lib/theme-fonts.ts).
 * preload is off so one theme's files are never fetched on another theme's page; adjustFontFallback is off so a local fallback face cannot take the Urdu
 * letters. The Theme Lab declares the same four faces in its own lib/theme-fonts.ts.
 */
import { Bricolage_Grotesque, Figtree, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";

const rangBody = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-rang-body", display: "swap", preload: false, adjustFontFallback: false });
const rangDisplay = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-rang-display", display: "swap", preload: false, adjustFontFallback: false });
const rangUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-rang-urdu", display: "swap", preload: false, adjustFontFallback: false });
const rangUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-rang-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

export const rangFontClasses = [rangBody.variable, rangDisplay.variable, rangUrdu.variable, rangUrduDisplay.variable].join(" ");
