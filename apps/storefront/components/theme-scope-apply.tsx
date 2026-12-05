"use client";

import { useLayoutEffect } from "react";
import type { ThemeColorMode } from "@markaz/storefront-data";
import { applyDrawnColorMode, drawnColorMode } from "@markaz/storefront-data";

/**
 * Applies the same scope as ThemeScope's inline script, from React. A store page that calls notFound() is rendered in the
 * browser, where an inline script React inserts never runs: without this the 404 page had none of the theme's styles.
 * S11-B3: it also sets html[data-mode] from the mode the server resolved (the shopper's cookie already counted there). A toggle on the page sets the
 * attribute itself (useColorMode), and this effect does not run again on a client navigation, so it never undoes the toggle.
 */
export function ThemeScopeApply({ slug, classes, mode = "light" }: { slug: string; classes: string[]; mode?: ThemeColorMode }) {
  const joined = classes.join(" ");
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-theme", slug);
    html.classList.add(...joined.split(" ").filter(Boolean));
    const prefersDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyDrawnColorMode(html, drawnColorMode(mode, prefersDark));
    // D-129: the platform's next-themes also writes the `dark` class on <html>, from the DEVICE. A theme's `:root.dark` colours must follow the store's own
    // data-mode (set above and by the shopper's switch), so the class is put back whenever someone else changes it.
    const keep = () => {
      const dark = html.getAttribute("data-mode") === "dark";
      if (html.classList.contains("dark") !== dark) html.classList.toggle("dark", dark);
    };
    keep();
    const observer = new MutationObserver(keep);
    observer.observe(html, { attributes: true, attributeFilter: ["class", "data-mode"] });
    return () => observer.disconnect();
  }, [slug, joined, mode]);
  return null;
}
