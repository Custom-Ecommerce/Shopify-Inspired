/*
 * Noor's fonts for the storefront (connected in S11-B9d1 through lib/theme-fonts.ts).
 * preload is off so one theme's files are never fetched on another theme's page; adjustFontFallback is off so a local fallback face cannot take the Urdu
 * letters. The Theme Lab declares the same four faces in its own lib/theme-fonts.ts.
 */
import { Bodoni_Moda, Hanken_Grotesk, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";

const noorBody = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-noor-body", display: "swap", preload: false, adjustFontFallback: false });
const noorDisplay = Bodoni_Moda({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-noor-display", display: "swap", preload: false, adjustFontFallback: false });
const noorUrdu = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-noor-urdu", display: "swap", preload: false, adjustFontFallback: false });
const noorUrduDisplay = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-noor-urdu-display", display: "swap", preload: false, adjustFontFallback: false });

export const noorFontClasses = [noorBody.variable, noorDisplay.variable, noorUrdu.variable, noorUrduDisplay.variable].join(" ");
