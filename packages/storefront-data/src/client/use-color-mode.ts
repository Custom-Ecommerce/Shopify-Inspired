"use client";

import { useCallback, useEffect, useState } from "react";
import type { ThemeColorMode } from "@markaz/contracts/theme-config";
import { applyDrawnColorMode, colorModeCookie, drawnColorMode, readColorModeCookie } from "../domain/color-mode";

/*
 * Sprint 11 (S11-B3, FIX NOW B): the shopper's light/dark toggle, for themes that have dark mode. The choice is kept in a cookie on the store's host, so the
 * next page is drawn in it on the server before paint (ThemeScope); this hook only changes html[data-mode] at once and writes the cookie.
 */

export interface UseColorModeResult {
  /** What the shopper chose (light, dark or system); `fallback` until the browser has read the cookie. */
  mode: ThemeColorMode;
  /** The mode the page is drawn in now. */
  drawn: "light" | "dark";
  setMode: (mode: ThemeColorMode) => void;
}

const prefersDark = (): boolean => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;

/** `fallback` is the store's own mode (the seller's choice), used when the shopper never chose. */
export function useColorMode(fallback: ThemeColorMode = "light"): UseColorModeResult {
  const [mode, setModeState] = useState<ThemeColorMode>(fallback);
  const [drawn, setDrawn] = useState<"light" | "dark">(fallback === "dark" ? "dark" : "light");

  useEffect(() => {
    const saved = readColorModeCookie(document.cookie) ?? fallback;
    setModeState(saved);
    setDrawn(drawnColorMode(saved, prefersDark()));
  }, [fallback]);

  const setMode = useCallback((next: ThemeColorMode) => {
    const value = drawnColorMode(next, prefersDark());
    applyDrawnColorMode(document.documentElement, value);
    try {
      document.cookie = colorModeCookie(next);
    } catch {
      /* not kept: the next page uses the store's own mode */
    }
    setModeState(next);
    setDrawn(value);
  }, []);

  return { mode, drawn, setMode };
}
