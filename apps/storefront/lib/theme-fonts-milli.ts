/*
 * Milli's fonts for the storefront (connected in S11-B9d1 through lib/theme-fonts.ts).
 * preload is off so one theme's files are never fetched on another theme's page; adjustFontFallback is off so a local fallback face cannot take the Urdu
 * letters. The Theme Lab declares the same four faces in its own lib/theme-fonts.ts.
 */
import { Manrope, Marcellus, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";

const milliBody = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-milli-body", display: "swap", preload: false, adjustFontFallback: false });
const milliDisplay = Marcellus({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-milli-display", display: "swap", preload: false, adjustFontFallback: false });
const milliUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-milli-urdu", display: "swap", preload: false, adjustFontFallback: false });
const milliUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-milli-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

export const milliFontClasses = [milliBody.variable, milliDisplay.variable, milliUrdu.variable, milliUrduDisplay.variable].join(" ");
