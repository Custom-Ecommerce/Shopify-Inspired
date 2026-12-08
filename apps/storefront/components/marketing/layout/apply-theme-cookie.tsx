"use client";

import { useTheme } from "next-themes";
import { useLayoutEffect, useRef } from "react";
import { fontBootScript, motionBootScript, themeBootScript } from "@/lib/theme-boot";

/**
 * Sprint 15 phase 4: a 404 (or a page that failed to render) of a static page is drawn by the browser, and a script that React creates in <head> there never runs.
 * Those two screens run the same scripts themselves, once, before they are painted, so the visitor's theme and font pairing (cookies mz-theme and mz-font) are
 * the same as on every other page.
 */
export function ApplyThemeCookie() {
  const { setTheme } = useTheme();
  const done = useRef(false);
  useLayoutEffect(() => {
    if (done.current) return;
    done.current = true;
    const script = document.createElement("script");
    script.textContent = themeBootScript() + ";" + fontBootScript() + ";" + motionBootScript();
    document.head.appendChild(script);
    script.remove();
    // next-themes may have read the stored light/dark before the script wrote it: tell it.
    try {
      const mode = localStorage.getItem("theme");
      if (mode === "light" || mode === "dark") document.documentElement.classList.toggle("dark", mode === "dark");
      if (mode) setTheme(mode);
    } catch {
      // Storage is blocked: the script has already set what it could.
    }
  }, [setTheme]);
  return null;
}
