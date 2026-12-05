# Rang pixel audit (round 2, 2026-11-29)

Measured with `getBoundingClientRect` and computed style: Impulse on its public demo (`impulse-theme-fashion.myshopify.com`, layout and proportions only) and
Rang in the Theme Lab, at 1280, 768 and 375. `h` = height, `w` = width, sizes in px. "Kept" = Rang differs on purpose; the reason is in the row.
Where a size below differs from the type and space tables of [DESIGN_BRIEF.md](DESIGN_BRIEF.md), this file wins.

## Header and navigation

| Component | Rang before | Impulse (target) | Rang now |
| --- | --- | --- | --- |
| Header height 1280 | 72 | 99 | **96** (72 from 1024 to 1279) |
| Header height 375 / 768 | 56 | 59 | 56 (kept: 8-point step) |
| Utility row h | 45 | 31 | **33**; links keep a 44 target that overlaps the row |
| Announcement h 1280 | 44 | 37 | 44 (kept: its previous / next / pause buttons are 44) |
| Logo w x h, 1280 / 375 | 107x32 / 94x28 | 110x19 / 90x15 | unchanged: same width; Rang's mark is taller (letters on dyed feet) |
| Nav link size / weight | 14 / 600 | 14 / 500 | **14 / 500** |
| Header icons | 20, stroke 2 | 28 box, stroke 1 | **24, stroke 1.5** |
| Icon target | 44x44 | 52x43 | 44x44 (kept) |
| Side margin 1280 / 375 | 40 / 16 | 40 / 17 | 40 / 16 |

## Type

| Role | Before 1280 / 375 | Impulse | Now 1280 / 375 |
| --- | --- | --- | --- |
| Hero headline | 68 / 38 | 60 / 30 | **60 / 32** |
| Section title | 34.4 / 26 | 36 / 31 | **36 / 28** (28 so "View all" stays on the same line) |
| Title above the offer and spotlight blocks | 68 / 38 | - | **48 / 32** (page-title step) |
| Product title | 33 / 24 | 36 / 31 | **36 / 28** |
| Product price | 28 / 800 | 18 / 400 | **22 / 800** (kept bolder: the price decides a cash-on-delivery order) |
| Recommendation headings | 34 / 26 | 27 / 26 | **section-3 step (26 / 18)** |
| Card title | 14 / 500 | 16 / 400, phone 12 | **15 from 1280, 14 below** (12 is too small to read on a phone) |
| Fold row title | 17 / 700 | 13 caps | **15 / 700** (sentence case kept) |
| Footer column title | 25 / 800 | 13 caps | **15 / 700** |

## Controls

| Component | Before | Impulse | Now |
| --- | --- | --- | --- |
| Primary button h | 52 | 42 to 46 | **48** (`--spacing-control`) |
| Add to cart h | 52 | 46 / 44 | **48** |
| Hero button | 160x52 | 142x42 | **144x48** |
| Quantity stepper h | 52 | 24 | **48** (44 buttons) |
| Fields, search box | 52 | 44 | **48** |
| Filter and sort | 48 | 44 | **44** (`--spacing-tap`) |
| Cart "Check out" | 52 | 42 / 36 | **48** |
| Option pill | 48 | 36 | 48 (kept: tap target) |
| Fold row h | 56 | 46 / 40 | **48** |
| Radius | pill buttons, 12 fields | pill buttons | unchanged |

## Cards, grids, rhythm

| Component | Before | Impulse | Now |
| --- | --- | --- | --- |
| Card picture ratio | 3:4 | 2:3 | 3:4 (kept: crops phone photos less) |
| Card width 1280 | 224 | 222 | 221 |
| Picture to title | 10 | about 12 | **12** |
| Title to price | 2 | 5 | **4** |
| Row gap, home rows 375 / 1280 | 8 / 20 | 17 / 22 | **16 / 24** |
| Grid gap, listing 1280 | 20 | 22 | **24** |
| Grid row gap | 24 | 30 | **32** |
| Badge h 1280 / 375 | 24 | 28 / 22 | **28 / 24**; the phone low-stock badge reads "Few left" so it clears the heart |
| Heading to content, 375 / 1280 | 20 / 28 | 30 / 50 | **32 / 48** |
| Section to section | 40 / 72 | 40 / 75 | unchanged |

## Product page and cart drawer

| Component | Before | Impulse | Now |
| --- | --- | --- | --- |
| Columns 1280 | picture + 480 | 50 / 50, 45 gutter | **50 / 50, 44 gutter** |
| Thumbnail column | 88, gap 12 | 80, gap 15 | **80, gap 16** |
| Drawer width | 440 | 450 (350 on a phone) | **448**; full width on a phone (kept) |
| Line picture | 80x107 | 100x100 | **96x128** |
| Line name | 17 / 700 | 14 | **15 / 600** |

## Lines and states

- One icon weight everywhere: `--icon-stroke: 1.5` (ticks stay heavy with `r-heavy`). The per-icon stroke numbers are gone.
- Hover, active (`scale 0.98`), focus (2px `--ring`, `currentColor` on blocks) and disabled states were checked and kept.
- Block colours: every filled or outlined button on a block uses that block's own two colours as classes; no inline colour style is left.
- Inline styles left are widths from data only (progress bars, half stars).

## Found by the pass and fixed

| Problem | Fix |
| --- | --- |
| "Track order" twice in the phone menu, the footer and top bar plus header | each page is linked once per area |
| Quick view thumbnails ran past the picture on a phone | column height matches the picture |
| Two wide "More to explore" tiles were drawn at 1.8 times their pixels | they ask for the 800 file |
| The hero chips repeated the first three "New arrivals" | on wide screens the row starts after them |
| "On sale" repeated products from the rows above | it takes only what is not already shown |
| "Free delivery" and the delivery time said three times on the home page | the block says free delivery; the band says the time |
| Two filled buttons side by side in the offer row | the second is outlined |
| An empty store still offered "Start shopping" | offers hide until there is something to buy |

## Checks after the fixes (Theme Lab)

- Tap targets under 44 on 13 pages at 375: none. Text under AA at 375 light, 1280 dark, emerald dark, amber, maroon: none.
- Keyboard: skip link first; cart and search keep focus inside, close on Escape and give focus back; mega menu opens on focus, closes on Escape; phone menu
  the same. No control without a name on the home page.
- Reduced motion: no video, no running animation; the announcement offers previous and next.
- No hydration warning at 375, 768, 1280. Fonts loaded: Figtree, Bricolage Grotesque, Noto Naskh Arabic. No Milli or Stiletto file requested.
- Pictures: none drawn above its pixels on desktop. See [ASSETS.md](ASSETS.md) for the one soft picture on phones and the wanted photos.
