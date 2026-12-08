import type { Metadata } from "next";
import { fontPreloads } from "@markaz/design-tokens";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { resolveHtmlTheme } from "@/lib/platform-theme";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Markazify Admin", template: "%s | Markazify Admin" },
  description: "Operator console for the Markazify platform.",
  robots: { index: false, follow: false },
};

/**
 * Sprint 15a: <html data-theme="..."> is written on the server (user cookie mz-theme > the platform default > amber-minimal), so there is no flash of
 * another theme. The font pairing (data-font, cookie mz-font > platform default > classic) is written the same way. Both live in packages/design-tokens.
 */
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
