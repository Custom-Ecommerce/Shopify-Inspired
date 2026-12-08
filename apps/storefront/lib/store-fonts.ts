import { Poppins, Roboto_Mono } from "next/font/google";

// S11-B9d1: no preload. The sellers' stores draw with their own theme's faces; the platform's faces are fetched only by a page that uses them.
export const fontSans = Poppins({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  preload: false,
});

export const fontMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  preload: false,
});
