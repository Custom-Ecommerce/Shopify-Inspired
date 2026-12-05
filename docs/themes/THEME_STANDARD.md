# Theme Standard v1 (Sprint 11, D-127)

Every new storefront theme follows this standard (the first Milli and Noor were REJECTED by the owner on 2026-11-28; the new Milli, a Horizon layout, is in the Theme Lab: docs/themes/milli/). Stiletto is the existing theme and keeps its
own look; where it differs, this document says so. The checks named in each section fail a theme that breaks a rule, so the rules cannot drift.

| Checked by | What it guards |
| --- | --- |
| `packages/contracts/test/theme-tokens.test.ts` | the token checker itself (missing dark set, missing accents, failed contrast all fail) |
| `packages/storefront-data/test/theme-registration.check.ts` | every theme: registration in all places, demo fixtures in the live shape, ONE token file, AA, no colour literal elsewhere |
| `packages/storefront-data/test/order-confirmation.check.ts` | the one shared copy of the shopper order logic |
| `packages/contracts/test/theme-config.test.ts` | colour mode, accent presets, per-theme token map, the mode stylesheet |

## 1. A theme is presentation only

- A theme renders the typed view-model props it receives (`ThemeModule` in `@markaz/storefront-theme-kit`, page props in
  `packages/storefront-data/src/view-models/pages.ts`). It never calls `fetch` and never reads cookies, headers, env or a database.
- Browser data comes only from `@markaz/storefront-data/client` hooks (`useCart`, `useCartQuote`, `useOrderLookup`, `useOrderTracking`,
  `useFavourites`, `useContactForm`, `useColorMode`).
- Shopper order logic has ONE copy, in `@markaz/storefront-data/client`. A theme uses it and does not re-implement it:
  - checkout: `useCheckoutFlow({ shippingCity, navigate })`. The theme keeps only its form boxes and focus handling, checks the form with
    `validateCheckout` and calls `place(values, paymentMethod)`.
  - confirmation: `useConfirmedOrder(orderId)` (read with the tab's token, card-payment poll) and `useOrderLookup` for "ask".
  - words and rows: `paymentSummary`, `whatHappensNext`, `orderTotalRows`, `checkoutFailureMessage`.
  - the tab's last order: `rememberLastOrder` / `readLastOrder` (key `markaz:last-order:v1`).

## 2. Money and dates

- Money is shown ONLY through the view models: `Money.formatted` (for example `quote.total.formatted`, `tax.amount.formatted`, the `value` of
  `orderTotalRows(order)` without a formatter). A new theme never builds an `"Rs."` string, never calls `toLocaleString` or `Intl.NumberFormat` on
  an amount and never adds prices up: totals, tax and delivery come from the server.
- Dates come from the view-model values (`formatPublishedDate` for content). The theme does not format dates itself.
- Stiletto keeps its existing `"Rs. 1,299"` look through its own formatter; that exception is Stiletto's only.

## 3. Components and styling

- shadcn/ui components on Tailwind v4, themed ONLY through CSS variables. Components use the semantic utilities (`bg-background`,
  `text-foreground`, `bg-primary`, `border-border`, `ring-ring`, ...), never a literal colour.
- The theme's stylesheet lives in `themes/<slug>/src/styles/` and is scoped to `html[data-theme="<slug>"]` by
  `apps/storefront/postcss/scope-theme.cjs`, in the storefront and in the Theme Lab alike.
- Radius and shadows are tokens too (`--radius`, `--shadow-sm`, `--shadow-md`); components use the matching utilities.

## 4. Tokens: ONE file, oklch, a light set and a dark set

- Every colour of the theme is in ONE file: `themes/<slug>/src/styles/tokens.css`. No colour (hex, `rgb()`, `hsl()`, `oklch()`) is written
  anywhere else in the theme (a check scans every component and page; the demo fixtures are data and are exempt).
- The file has exactly two blocks, in the shape tweakcn exports and imports:

  ```css
  :root {      /* light */
    --background: oklch(...); --foreground: oklch(...); /* ... every token below ... */
  }
  :root.dark { /* dark: the same names */
    --background: oklch(...); /* ... */
  }
  ```

  `.dark` (as tweakcn writes it) is read as well; the scope plugin turns `:root.dark` into `html[data-theme="<slug>"].dark`.
- Required in BOTH sets: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`,
  `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `destructive`,
  `destructive-foreground`, `border`, `input`, `ring`, `radius`, `font-sans`, `font-heading`, `shadow-sm`, `shadow-md`. Colour tokens are
  `oklch()` values. A theme may add its own extra tokens (an ornament colour, for example) in the same file, in both sets.
- Contrast (WCAG AA, checked in light AND dark): text pairs at least 4.5:1 (foreground on background, card, popover; each `*-foreground` on its
  surface; muted-foreground on background and on muted); UI at least 3:1 (ring and primary against the background). Borders are decorative and
  are not used as the only sign of state (focus uses `ring`).
- tweakcn is a DESIGN-TIME tool only. To tune a theme: copy its `tokens.css` blocks into tweakcn, adjust visually, export, paste the two blocks
  back, run the checks. tweakcn is never installed, imported or loaded at runtime.

## 5. Light and dark mode

- A new theme has both modes. `THEME_APPEARANCE` in `packages/contracts/src/theme-config.ts` lists them (`modes: ["light", "dark"]`).
- The seller chooses the default in the theme config: `colorMode` = `light`, `dark` or `system` (default `light`), validated by the schema.
- The shopper may toggle it (`useColorMode().setMode`). The choice is kept in the `markaz_color_mode` cookie on the store's host and applied
  on the SERVER: the tenant layout resolves the mode (`resolveColorMode`: the cookie, else the seller's choice) and `ThemeScope` sets
  `html[data-mode]` and the `dark` class before first paint. Only for `system` does the inline script look at the device. There is no flash.
- Do not use `next-themes` or a theme-local mode switch; use the shared hook.
- Stiletto has both modes since D-129 (it was light only). Its default light look is unchanged, and a seller's two typed colours apply in light mode only
  (see [stiletto/NOTES.md](stiletto/NOTES.md)).
- The storefront host's `next-themes` marks `<html>` dark from the device. `ThemeScopeApply` keeps the `dark` class equal to the store's `data-mode`, so a
  theme's `:root.dark` block never applies to a store drawn light.

## 6. Accents

- A theme offers 6 to 8 accents from the shared ids (`THEME_ACCENT_PRESETS`: emerald, teal, sky, indigo, rose, maroon, amber) plus `default`
  (its own primary). It lists them in `THEME_APPEARANCE.accents` and gives each a tuned oklch pair per mode in `accentTokens`
  (`{ light: { primary, primaryForeground }, dark: { ... } }`). Every pair is AA-checked like the core tokens.
- The seller chooses `accentPreset` in the theme config (validated against the list). An accent overrides `--primary`,
  `--primary-foreground`, `--ring` (and the sidebar and chart-1 twins) per mode, through `themeModeStyleSheet`: one rule per mode under
  `html[data-theme][data-mode]`, built only from the theme's fixed table. A seller never types a colour for a shadcn-token theme.
- The theme is built on these variables so an accent recolours buttons, links, focus rings and highlights, and nothing else.
- Stiletto keeps its own variable names for the seller's two colours (`tokens: "stiletto"`), and its accents also set its action variables (`--cta*`, the
  cart badge). Its tokens are checked like every theme with a dark mode.
- A theme with colour blocks (Rang) is the exception: each accent also lists four `blocks` (background and text colour per mode), which become
  `--block-1` .. `--block-4` and their `-foreground`; the token file holds the default accent's set. The token check requires all four for every accent.

## 7. Fonts

- Fonts load through `next/font` in the storefront (`apps/storefront/lib/theme-fonts.ts`, registered per theme) and reach the theme as the
  `--font-sans` and `--font-heading` tokens. The Theme Lab declares the same faces with `next/font` for a theme
  that has them (`apps/theme-lab/lib/theme-fonts.ts`; Next downloads them once while compiling, a page calls no font host); otherwise local fallbacks.
  Preload is off, so only the active theme's files are fetched.
- Every stack ends with a safe Urdu fallback for mixed text: `"Noto Nastaliq Urdu"` for display, `"Noto Naskh Arabic"` for body, then
  `system-ui, sans-serif`. Urdu text gets `dir="auto"` where a seller or shopper can type it (names, reviews, posts).
- The seller's font choice (`fontFamily`: theme, system, serif, rounded, mono) maps to the fixed stacks; `theme` keeps the theme's own pair.

## 8. Motion

- `prefers-reduced-motion: reduce` turns off every non-essential animation (transforms, parallax, auto-playing carousels); state changes stay
  but become instant.
- At most one orchestrated page-load moment per page; hover and focus feedback stays under 200 ms. No motion carries meaning on its own.

## 9. Pictures

- Pictures come from the view models (the store's own media) or are local files of the theme package. A theme ships no hard-coded remote picture
  or video (no Cloudinary, Unsplash or other URL in its own content). The Theme Lab makes no network call, so a remote file shows up there.
  Stiletto still has two built-in hero videos on Cloudinary (carried: Stiletto is not changed).
- Every picture has a defined aspect ratio (no layout shift) and an empty state that looks intentional (no broken image icon).

## 10. Registration (all places)

A theme slug must appear in every place below; the registration check fails on a missing or an extra entry:

1. `packages/platform-kit/src/themes/manifest.ts` (`installed: true`, `tier: "free"`: every theme is on every plan)
2. `apps/storefront/lib/themes.ts` `LOADERS`
3. `apps/storefront/components/themed-state.tsx` `STATES` (the theme's own Unavailable and NotFound pages)
4. `apps/storefront/lib/theme-fonts.ts` `themeFonts` (and `themeHtmlClasses`)
5. `apps/storefront/next.config.mjs` `transpilePackages`
6. `apps/storefront/package.json` dependencies
7. `packages/contracts/src/theme-config.ts` `THEME_APPEARANCE` (tokens `shadcn`, modes, accents, accentTokens)
8. The Theme Lab: `apps/theme-lab/lib/themes.ts` and `lib/theme-slugs.ts`

The package is `themes/<slug>`, named `@markaz/theme-<slug>`, with a `test` script.

## 11. Demo catalogue

The demo lives in `themes/<slug>/src/demo/index.ts` and exports `demo` (`ThemeDemo`). Its `fixtures` must pass `mockFixturesProblems` (the live
wire schemas), so the Theme Lab and the demo host show exactly the shapes a live store gets.

## 12. Pages a theme provides

`Layout` (header, footer, chrome), `Home`, `Catalog`, `Product`, `Search`, `Collections`, `Collection`, `Content` (with the contact form on the
contact page), `Blog`, `BlogPost`, `Cart`, `Checkout`, `Favourites`, `OrderConfirmation`, `OrderTracking`, `Feedback`, `NotFound`, `Unavailable`
(also used by the error boundary). There is no shopper account page. Each page handles its empty, error and loading states.
