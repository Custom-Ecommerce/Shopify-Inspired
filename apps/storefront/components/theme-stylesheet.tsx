"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/*
 * S11-B9d1: only the active theme's stylesheet is loaded. The storefront's server code can load any of the themes, so a theme's own CSS import would
 * put every theme's stylesheet on every store page. Each sheet therefore sits in its own lazy chunk (Next links only the chunk that is rendered), and a
 * theme's `import "./styles/<slug>.css"` is replaced by an empty file in next.config.mjs. This is the one place the storefront takes a theme's CSS from
 * (the Theme Lab does the same in its own components/theme-stylesheet.tsx).
 */
const SHEETS: Record<string, ComponentType> = {
  stiletto: dynamic(() => import("./theme-css/stiletto")),
  milli: dynamic(() => import("./theme-css/milli")),
  rang: dynamic(() => import("./theme-css/rang")),
  noor: dynamic(() => import("./theme-css/noor")),
};

export function ThemeStylesheet({ slug }: { slug: string }) {
  const Sheet = SHEETS[slug] ?? SHEETS.stiletto!;
  return <Sheet />;
}
