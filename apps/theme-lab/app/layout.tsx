import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Theme Lab",
  description: "Design and test Markazify themes on seeded fake data. Local only.",
  robots: { index: false, follow: false },
};

/** The lab's root. The shell is at /lab; every other path is a store page rendered by the chosen theme (app/(preview)). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
