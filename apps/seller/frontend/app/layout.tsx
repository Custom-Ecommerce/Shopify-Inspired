import type { Metadata } from "next";
import { fontPreloads } from "@markaz/design-tokens";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { resolveHtmlTheme } from "@/lib/platform-theme";
import { cn } from "@/lib/utils";
import "./globals.css";

/**
 * Sprint 15a: the look is chosen on the SERVER, so the first paint is already right (no flash of another theme):
 *   <html data-theme="caffeine" class="dark">   user cookie (mz-theme) > the platform default an admin chose > amber-minimal
 * The colours, radius and shadows of each theme, and (phase 5, a separate choice: <html data-font>, cookie mz-font) the five font pairings, live in
 * packages/design-tokens; the font files are self-hosted and served from /mz-fonts/.
 * Light and dark are still next-themes' job (class on <html>); the server only writes `dark` for an explicit "dark" choice, so that one has no flash either.
 */
export const metadata: Metadata = {
  title: { default: "Markazify Seller Portal", template: "%s | Markazify" },
  description: "Manage your store on the Markazify platform.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { theme, dark, font, motion, platform } = await resolveHtmlTheme();
  return (
    <html
      lang="en"
      data-theme={theme}
      data-platform-theme={platform.theme}
      data-font={font}
      data-platform-font={platform.font}
      data-motion={motion ?? undefined}
      className={cn("font-sans", dark && "dark")}
      suppressHydrationWarning
    >
      <head>
        {/* Only the active pairing's two main files; the others are never requested. */}
        {fontPreloads(font).map((href) => (
          <link key={href} rel="preload" as="font" type="font/woff2" href={href} crossOrigin="anonymous" />
        ))}
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
