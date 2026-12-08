import React from "react";
import { AppProviders } from "@/context/app-providers";
import { loadPlatformAppearance } from "@/lib/platform-theme";
import { rootMetadata, rootViewport } from "@/lib/root-metadata";
import { fontBootScript, motionBootScript, themeBootScript } from "@/lib/theme-boot";
import "../globals.css";
// Sprint 15a: the four platform themes (amber-minimal, caffeine, candyland, claude). Loaded for the marketing routes only; a seller's store never gets this CSS,
// and its <html data-theme> is its own slug, so nothing here can reach it.
import "@markaz/design-tokens/css/themes.css";
// Phase 5: the five font pairings (the second axis). Marketing only as well; every rule in it needs <html data-font>, which a store never has.
import "@markaz/design-tokens/css/fonts.css";
// Phase 5: the motion tokens and the "less motion" rules, the same as in the portal and the console.
import "@markaz/design-tokens/css/motion.css";
import "./marketing.css";

export const metadata = rootMetadata;
export const viewport = rootViewport;

/**
 * Sprint 15 phase 3: the ROOT layout of the marketing site. It reads nothing from the request (no headers(), no cookies()), so the pages under it are static and
 * refresh on a timer or when an admin publishes. <html> carries the PLATFORM's default theme and font pairing (the admin's choice, else amber-minimal and
 * classic); a visitor's own (the cookies mz-theme and mz-font) are applied by the blocking script in <head> before the first paint (lib/theme-boot.ts), so
 * nobody sees the wrong look first. The same script asks for the active pairing's two main files early; no other pairing's files are requested.
 * S11-B9d1: the platform's light/dark provider (next-themes) belongs to the marketing site only; a seller's store has its own (components/theme-scope.tsx).
 */
export default async function MarketingRootLayout({ children }: { children: React.ReactNode }) {
  const { theme, font } = await loadPlatformAppearance();
  return (
    // data-scroll-behavior: Next keeps its own page changes instant although anchors on the page scroll smoothly (marketing.css).
    <html lang="en" data-theme={theme} data-font={font} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
        <script dangerouslySetInnerHTML={{ __html: fontBootScript() }} />
        <script dangerouslySetInnerHTML={{ __html: motionBootScript() }} />
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-primary-ink/15 selection:text-primary-ink">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
