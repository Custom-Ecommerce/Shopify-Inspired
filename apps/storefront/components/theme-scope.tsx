import type { ThemeColorMode } from "@markaz/storefront-data";
import { colorModeStatement } from "@markaz/storefront-data";
import { themeFonts, themeHtmlClasses } from "@/lib/theme-fonts";
import { ThemeScopeApply } from "@/components/theme-scope-apply";

/** Themes whose stylesheet is scoped to html[data-theme="<slug>"]. */
export const SCOPED_THEMES: ReadonlySet<string> = new Set(Object.keys(themeFonts));

/**
 * Sets the scope attribute, the theme's font classes and (S11-B3) html[data-mode] plus (S11-B5) the `dark` class on <html> before first paint. <html> is used instead of a wrapper element
 * because Radix portals and body rules live outside any wrapper. Renders nothing for unscoped themes.
 *
 * `mode` is already resolved for the theme (resolveColorMode: the shopper's cookie, else the seller's choice; light for a theme without dark mode). The inline
 * script writes a fixed word; only for `system` does it look at the device, so the first paint is already in the right mode (no flash). `css` is the accent
 * stylesheet of a shadcn-variable theme (themeModeStyleSheet: fixed values only), placed before the content so it applies on first paint too.
 */
export function ThemeScope({ slug, mode = "light", css = "" }: { slug: string; mode?: ThemeColorMode; css?: string }) {
  if (!SCOPED_THEMES.has(slug)) return null;
  const classes = [themeHtmlClasses[slug], themeFonts[slug]].filter(Boolean).join(" ").split(" ").filter(Boolean);
  const code =
    "(function(){var d=document.documentElement;d.setAttribute('data-theme'," +
    JSON.stringify(slug) +
    ");" +
    colorModeStatement(mode) +
    "d.classList.add.apply(d.classList," +
    JSON.stringify(classes) +
    ");})();";
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: code }} />
      {css !== "" && !/[<>]/.test(css) ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      <ThemeScopeApply slug={slug} classes={classes} mode={mode} />
    </>
  );
}
