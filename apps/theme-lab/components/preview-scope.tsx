"use client";

import { useLayoutEffect } from "react";
import type { ThemeColorMode } from "@markaz/storefront-data";
import { applyDrawnColorMode, drawnColorMode } from "@markaz/storefront-data";

/** The same scope as the inline script, from React, for pages rendered in the browser (a not-found page), as the storefront's ThemeScopeApply. */
export function PreviewScope({ slug, classes, mode }: { slug: string; classes: string[]; mode: ThemeColorMode }) {
  const joined = classes.join(" ");
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-theme", slug);
    html.classList.add(...joined.split(" ").filter(Boolean));
    const prefersDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyDrawnColorMode(html, drawnColorMode(mode, prefersDark));
  }, [slug, joined, mode]);
  return null;
}
