import type { Metadata, Viewport } from "next";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/seo";

/**
 * Sprint 15 phase 3: the metadata every page inherits. It used to live in app/layout.tsx; the marketing site and the sellers' stores now each have their own root
 * layout (the marketing pages are static and must not read the request, a store's markup must stay exactly as it was), and both take it from here.
 */
export const rootMetadata: Metadata = {
  metadataBase: SITE_URL,
  // S11-B9d1: the platform's icon is named here (a file in public/) and not by the app-folder convention, so a store's own icon can replace it.
  icons: { icon: "/favicon.ico" },
  title: {
    default: `${BRAND.name}: Sell online in Pakistan`,
    template: `%s | ${BRAND.name}`,
  },
  description: "Markazify helps Pakistani sellers open an online store with Cash on Delivery, prices in rupees and storefronts built for phones.",
};

export const rootViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};
