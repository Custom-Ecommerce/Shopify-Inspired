"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { LabThemeSlug } from "@/lib/theme-slugs";

/*
 * Only the shown theme's stylesheet is loaded. A server layout that can load several themes would otherwise send every theme's CSS with every page. Here
 * each sheet sits in its own lazy client chunk, and Next links only the chunk that is rendered. A theme's own `import "./styles/<slug>.css"` is replaced
 * by an empty file in next.config.mjs, so this is the one place the lab takes a theme's CSS from.
 */
const SHEETS: Record<LabThemeSlug, ComponentType> = {
  stiletto: dynamic(() => import("./theme-css/stiletto")),
  milli: dynamic(() => import("./theme-css/milli")),
  rang: dynamic(() => import("./theme-css/rang")),
  noor: dynamic(() => import("./theme-css/noor")),
};

export function ThemeStylesheet({ slug }: { slug: string }) {
  const Sheet = SHEETS[slug as LabThemeSlug];
  return Sheet ? <Sheet /> : null;
}
