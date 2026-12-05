import type { ReactNode } from "react";
import { THEME_COLOR_MODE_COOKIE, colorModeStatement, resolveColorMode, themeModeStyleSheet } from "@markaz/storefront-data";
import { cookies } from "next/headers";
import { StorefrontProvider } from "@markaz/storefront-data/client";
import { getThemeEntry } from "@markaz/platform-kit/themes";
import { BestForRow } from "@markaz/storefront-data/best-for-row";
import { HostStrip } from "@markaz/storefront-data/host-strip";
import { loadStoreChrome } from "@markaz/storefront-data/server";
import { labContext } from "@/lib/lab-context";
import { LAB_THEME_FONTS, LAB_THEME_HTML_CLASSES } from "@/lib/themes";
import { labThemeFontClasses } from "@/lib/theme-fonts";
import { PreviewScope } from "@/components/preview-scope";
import { ThemeStylesheet } from "@/components/theme-stylesheet";
import { LabFloatingToggle } from "@/components/lab-floating-toggle";
import { themeAppearanceOf } from "@markaz/contracts/theme-config";
import { LAB_THEMES } from "@/lib/themes";

export const dynamic = "force-dynamic";

/**
 * A store page in the lab: the chosen theme's Layout inside the SAME storefront-data providers the storefront uses (so useCart, useCheckoutFlow and the
 * other hooks work), on the adapter's data. The scope script sets html[data-theme] and html[data-mode] before paint, as ThemeScope does in the storefront.
 */
/** The theme choices the floating toggle offers: every lab theme with the modes and accents it declares. */
function floatingThemes() {
  return Object.entries(LAB_THEMES).map(([slug, entry]) => {
    const appearance = themeAppearanceOf(slug);
    return { slug, label: entry.label, modes: [...appearance.modes], accents: appearance.accents.filter((accent) => accent !== "default") };
  });
}

export default async function PreviewLayout({ children }: { children: ReactNode }) {
  const { settings, adapter, theme, store } = await labContext();
  const slug = settings.theme;
  // As in the storefront: the shopper cookie (the theme's own mode switch) wins over the lab's setting; the lab's controls write both.
  const mode = resolveColorMode(slug, settings.mode, (await cookies()).get(THEME_COLOR_MODE_COOKIE)?.value);
  const css = themeModeStyleSheet(slug, store.themeConfig ?? {}) + (LAB_THEME_FONTS[slug] ? 'html[data-theme="' + slug + '"]{' + LAB_THEME_FONTS[slug] + "}" : "");
  const classes = [...(LAB_THEME_HTML_CLASSES[slug] ?? []), ...(labThemeFontClasses[slug] ?? [])];
  const code =
    "(function(){var d=document.documentElement;d.setAttribute('data-theme'," +
    JSON.stringify(slug) +
    ");" +
    colorModeStatement(mode) +
    "d.classList.add.apply(d.classList," +
    JSON.stringify(classes) +
    ");})();";
  const chrome = theme.wantsChrome ? await loadStoreChrome(adapter.transport) : undefined;
  const Layout = theme.Layout;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: code }} />
      <ThemeStylesheet slug={slug} />
      {css !== "" && !/[<>]/.test(css) ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      <PreviewScope slug={slug} classes={classes} mode={mode} />
      {/* S11-A: the lab's own notice, above the theme and outside it. It covers /preview/<slug> and the /lab frames, which both show these pages. */}
      <HostStrip kind="demo" />
      <StorefrontProvider demoFixtures={adapter.clientFixtures ?? undefined} demoScope={"lab-" + slug + "-" + settings.state}>
        {/* S11-B9d2: the no-hero state is shown as a live store gets it (its own name, not the theme's mark). */}
        <Layout store={store} nav={adapter.catalogue.nav} footer={adapter.catalogue.footer} chrome={chrome} mode={settings.state === "no-hero" ? "live" : "demo"} lang="en" dir="ltr">
          {children}
        </Layout>
      </StorefrontProvider>
      {/* S11-D: the lab's last row, under the theme's footer and outside it. */}
      <BestForRow bestFor={getThemeEntry(slug)?.bestFor} />
      {/* On a phone the floating toggle sits over the end of the page: the words keep to the left of it. Lab only. */}
      <style>{"@media (max-width:640px){body .mz-best-for{padding-right:112px}}"}</style>
      <LabFloatingToggle settings={settings} themes={floatingThemes()} />
    </>
  );
}
