/* @markaz/storefront:phase1-flat-typography */
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Poppins, Roboto_Mono } from "next/font/google";
import { FONT_VARIABLE_CLASSES } from "@/lib/fonts";
import { resolveHtmlTheme } from "@/lib/platform-theme";
import "./globals.css";

// S11-B9d1: no preload. This layout also wraps the sellers' stores, which draw with their own theme's faces; the platform's faces are fetched only by a page
// that uses them.
const fontSans = Poppins({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
  preload: false,
});

const fontMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  // S11-B9d1: the platform's icon is named here (a file in public/) and not by the app-folder convention, so a store's own icon can replace it.
  icons: { icon: "/favicon.ico" },
  title: {
    default: `${BRAND.name}: Sell online in Pakistan`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Markazify helps Pakistani sellers open an online store with Cash on Delivery, prices in rupees and storefronts built for phones.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Sprint 15a: the middleware marks a request for the platform's own host (the marketing site) with x-markaz-kind. Only then does <html> carry a platform theme
  // (data-theme: the user's cookie, else the admin's default, else amber-minimal) and the self-hosted theme fonts. Every other request, a seller's store above all,
  // gets exactly the markup it always had.
  const isMarketing = (await headers()).get("x-markaz-kind") === "marketing";
  if (isMarketing) {
    const { theme, dark } = await resolveHtmlTheme();
    return (
      <html lang="en" data-theme={theme} suppressHydrationWarning className={dark ? `${FONT_VARIABLE_CLASSES} dark` : FONT_VARIABLE_CLASSES}>
        <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-primary-ink/15 selection:text-primary-ink">
          {children}
        </body>
      </html>
    );
  }
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontMono.variable}`}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-primary/15 selection:text-primary">
        {children}
      </body>
    </html>
  );
}
