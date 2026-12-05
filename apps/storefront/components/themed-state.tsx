"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { NotFoundPageProps, UnavailablePageProps } from "@markaz/storefront-data";
import { DEFAULT_THEME_SLUG } from "@markaz/platform-kit/themes";
import { NoIndex } from "./no-index";

type States = { Unavailable: ComponentType<UnavailablePageProps>; NotFound: ComponentType<NotFoundPageProps> };

// Error and not-found boundaries are client components, so they cannot await the server registry. Each theme's states load on demand.
const STATES: Record<string, States> = {
  stiletto: {
    Unavailable: dynamic(() => import("@markaz/theme-stiletto").then((m) => m.UnavailablePage)),
    NotFound: dynamic(() => import("@markaz/theme-stiletto").then((m) => m.NotFoundPage)),
  },
  milli: {
    Unavailable: dynamic(() => import("@markaz/theme-milli").then((m) => m.default.pages.Unavailable)),
    NotFound: dynamic(() => import("@markaz/theme-milli").then((m) => m.default.pages.NotFound)),
  },
  rang: {
    Unavailable: dynamic(() => import("@markaz/theme-rang").then((m) => m.default.pages.Unavailable)),
    NotFound: dynamic(() => import("@markaz/theme-rang").then((m) => m.default.pages.NotFound)),
  },
  noor: {
    Unavailable: dynamic(() => import("@markaz/theme-noor").then((m) => m.default.pages.Unavailable)),
    NotFound: dynamic(() => import("@markaz/theme-noor").then((m) => m.default.pages.NotFound)),
  },
};

function statesFor(slug: string): States {
  // S11-B1: an unknown or removed slug gets the fallback theme's states (Stiletto), never a blank boundary.
  return STATES[slug] ?? STATES[DEFAULT_THEME_SLUG]!;
}

export function ThemedUnavailable({ slug, ...props }: UnavailablePageProps & { slug: string }) {
  const { Unavailable } = statesFor(slug);
  return (
    <>
      <NoIndex />
      <Unavailable {...props} />
    </>
  );
}

export function ThemedNotFound({ slug }: { slug: string }) {
  const { NotFound } = statesFor(slug);
  return <NotFound />;
}
