import React from "react";
import { DEFAULT_THEME_ID } from "@markaz/design-tokens";
import { AppProviders } from "@/context/app-providers";
import { FONT_VARIABLE_CLASSES } from "@/lib/fonts";
import { loadPlatformTheme } from "@/lib/platform-theme";
import { rootMetadata, rootViewport } from "@/lib/root-metadata";
import { themeBootScript } from "@/lib/theme-boot";
import "../globals.css";
// Sprint 15a: the four platform themes (amber-minimal, caffeine, candyland, claude). Loaded for the marketing routes only; a seller's store never gets this CSS,
// and its <html data-theme> is its own slug, so nothing here can reach it.
import "@markaz/design-tokens/css/themes.css";
import "./marketing.css";

export const metadata = rootMetadata;
export const viewport = rootViewport;

/**
 * Sprint 15 phase 3: the ROOT layout of the marketing site. It reads nothing from the request (no headers(), no cookies()), so the pages under it are static and
 * refresh on a timer or when an admin publishes. <html> carries the PLATFORM's default theme (the admin's choice, else amber-minimal); a visitor's own theme
 * (the cookie mz-theme) is applied by the blocking script in <head> before the first paint (lib/theme-boot.ts), so nobody sees the wrong theme first.
 * S11-B9d1: the platform's light/dark provider (next-themes) belongs to the marketing site only; a seller's store has its own (components/theme-scope.tsx).
 */
export default async function MarketingRootLayout({ children }: { children: React.ReactNode }) {
  const theme = await loadPlatformTheme().catch(() => DEFAULT_THEME_ID);
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning className={FONT_VARIABLE_CLASSES}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-primary-ink/15 selection:text-primary-ink">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
