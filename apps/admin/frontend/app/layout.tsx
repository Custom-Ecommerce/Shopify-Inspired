import type { Metadata } from "next";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { FONT_VARIABLE_CLASSES } from "@/lib/fonts";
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
 * another theme. Colours and fonts live in packages/design-tokens.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { theme, dark, platform } = await resolveHtmlTheme();
  return (
    <html lang="en" data-theme={theme} data-platform-theme={platform} className={cn(FONT_VARIABLE_CLASSES, "font-sans", dark && "dark")} suppressHydrationWarning>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
