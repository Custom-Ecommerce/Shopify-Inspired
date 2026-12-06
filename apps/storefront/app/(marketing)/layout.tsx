import React from 'react';
import { SiteHeader } from '@/components/marketing/layout/site-header';
import { SiteFooter } from '@/components/marketing/layout/site-footer';
import { AppProviders } from '@/context/app-providers';
// Sprint 15a: the four platform themes (amber-minimal, caffeine, candyland, claude). Loaded for the marketing routes only; a seller's store never gets this CSS,
// and its <html data-theme> is its own slug, so nothing here can reach it.
import '@markaz/design-tokens/css/themes.css';

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  // S11-B9d1: the platform's light/dark provider (next-themes) belongs to the marketing site only. On a seller's store it wrote the DEVICE's mode on <html>
  // before the store's own choice; there the theme scope owns the mode (components/theme-scope.tsx).
  return (
    <AppProviders>
    <div className="min-h-screen flex flex-col antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
    </AppProviders>
  );
}
