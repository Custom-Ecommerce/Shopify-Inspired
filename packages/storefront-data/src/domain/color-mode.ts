import { THEME_COLOR_MODE_COOKIE, isThemeColorMode } from "@markaz/contracts/theme-config";
import type { ThemeColorMode } from "@markaz/contracts/theme-config";

/*
 * Sprint 11 (S11-B3, EP-35.US02.T05, FIX NOW B): the light/dark mode on the page. Pure, so the server (ThemeScope), the browser hook and the checks share it.
 * html[data-mode] is "light" or "dark". It is set before first paint by ThemeScope's inline script; only for `system` does the script look at the device.
 */

export { THEME_COLOR_MODE_COOKIE };

/** The shopper's saved choice from a Cookie header (or document.cookie), or null when there is none or it is not one of the modes. */
export function readColorModeCookie(cookieHeader: string | null | undefined): ThemeColorMode | null {
  if (typeof cookieHeader !== "string" || cookieHeader === "") return null;
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== THEME_COLOR_MODE_COOKIE) continue;
    const value = part.slice(index + 1).trim();
    return isThemeColorMode(value) ? value : null;
  }
  return null;
}

/** The Set-Cookie value (document.cookie form) that keeps the shopper's choice for a year on this store's host. Only a valid mode is ever written. */
export function colorModeCookie(mode: ThemeColorMode): string {
  const safe: ThemeColorMode = isThemeColorMode(mode) ? mode : "light";
  return THEME_COLOR_MODE_COOKIE + "=" + safe + "; Path=/; Max-Age=31536000; SameSite=Lax";
}

/**
 * The JavaScript expression of the mode to draw: a fixed "light" / "dark" string, or (only for `system`) the device preference. The mode is one of three fixed
 * words, so nothing from a request is ever put into the script.
 */
export function colorModeExpression(mode: ThemeColorMode): string {
  if (mode === "system") return "(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')";
  return mode === "dark" ? "'dark'" : "'light'";
}

/**
 * The script statement that draws a mode on <html>: data-mode="light|dark" and (S11-B5, the tweakcn token shape) the `dark` class, both from a fixed
 * expression. `d` is document.documentElement in the caller's script.
 */
export function colorModeStatement(mode: ThemeColorMode): string {
  return "var m=" + colorModeExpression(mode) + ";d.setAttribute('data-mode',m);d.classList.toggle('dark',m==='dark');";
}

/** The same on an element from React code (ThemeScopeApply, the lab, the shopper toggle). */
export function applyDrawnColorMode(html: { setAttribute: (name: string, value: string) => void; classList: { toggle: (name: string, force?: boolean) => boolean } }, drawn: "light" | "dark"): void {
  html.setAttribute("data-mode", drawn);
  html.classList.toggle("dark", drawn === "dark");
}

/** The drawn mode in the browser for a chosen one. */
export function drawnColorMode(mode: ThemeColorMode, prefersDark: boolean): "light" | "dark" {
  if (mode === "system") return prefersDark ? "dark" : "light";
  return mode === "dark" ? "dark" : "light";
}
