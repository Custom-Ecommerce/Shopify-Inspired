# Stiletto notes

Stiletto is the first theme and the fallback for a store whose theme cannot be shown, so **its default light look does not change**. Since D-129 it also has a
dark mode and accent colours.

## Colours

- One file: [tokens.css](../../../themes/stiletto/src/styles/tokens.css). `:root` is light (the old colours written as `oklch()`, same to the pixel), `:root.dark`
  is dark. No component writes a colour of its own.
- Dark keeps the bold contrast: a warm near-black page, bone ink, the black bands (announcement, marquee, menu, footer) still pure black, primary buttons
  bone with dark words. The words and buttons on pictures and videos are the same in both modes (`--on-media-*`).
- Names that matter: `--cta*` are the actions (what an accent recolours), `--ink-solid` is black used as ink on a page, `--surface-inverse` is a black band,
  `--paper` / `--panel` are the white pages and boxes. The `--st-*` steps are the greys, greens and reds of the order, tracking and review screens.

## Accents

Seven, in [accents.json](accents.json) and `THEME_APPEARANCE.stiletto.accentTokens`: emerald, teal, sky, indigo, rose, maroon, amber (plus `default`, black).
An accent changes the buttons, the cart badge, the selected states, links in product cards and the focus ring. The button inside the black order summary uses
the accent's dark-mode pair in both modes, so it stays readable on black.

## Seller colours (Sprint 7) and dark mode

The two colours a seller can type (`primaryColor`, `accentColor`) were chosen against a white page. They apply in **light mode only**; in dark mode the dark
palette and the accent are used.

## Mode

`colorMode` (the seller's default) and the `markaz_color_mode` cookie (the shopper's own choice) work as for every theme. The shopper's switch is the sun /
moon icon in the header (from 768 px; on the home page from 1180 px, because the menu links share that row) and a row in the menu (phone). The checkout,
tracking and review screens have their own bars and no switch.

The storefront host also runs `next-themes`, which marks `<html>` dark from the device. `ThemeScopeApply` keeps the `dark` class equal to the store's own
`data-mode`, so a light store stays light on a dark phone.

## Known limits

- The two built-in hero films are the same in both modes.
- The seller dashboard has no control for `colorMode` or `accentPreset` yet; they are set through the store settings API.
