# Noor pixel audit (S11-B8 phase 3, 2026-11-30)

Measured with `getBoundingClientRect` and computed style: Prestige on its public Strass demo (Couture where marked) and Noor in the Theme Lab, at 1280, 768
and 375. Layout and proportions only. Values are px, `1280 / 768 / 375`; `h` height, `w` width. "Kept" = Noor differs on purpose (list at the end).

| Component | Prestige | Noor before | Noor now |
| --- | --- | --- | --- |
| Announcement h | 40 / 37 / 37 | 40 / 40 / 40 | 44 / 44 / 44 (kept: 44px arrows) |
| Header h | 62 / 62 / 54 | 72 / 64 / 56 | **64 / 64 / 56** |
| Header side padding | 48 / 32 / 20 | 48 / 24 / 20 | **48 / 32 / 19** |
| Header icons | - / 24 / 22 | 20 | **24 / 24 / 22** |
| Menu button | icon only | 63x44 with word | unchanged (kept: the word "Menu") |
| Logo / wordmark h | 14 / 14 / 12 | 24 / 24 / 20 | **20 / 20 / 16** (w 93 / 93 / 74 against 95 / 95 / 80) |
| Hero h | 760 / 988 / 776 | 760 / 920 / 772 | **756 / 980 / 768** (screen minus the 44px strip) |
| Hero words | middle left | bottom left | **middle left** |
| Section title | 24 / 21 / 18, caps | 48 / 38 / 30 | unchanged (kept) |
| Product title | 19 / 18 / 16 | 34 / 29 / 26, centred | **left aligned**; size kept |
| Body | 13 | 15 | unchanged (kept) |
| Button h | 43 | 48 | **44** (kept at 44: tap target) |
| Field h | 44 | 48 | **44** |
| Button radius | 0 | 0 | 0 |
| Catalog grid columns | 4 / 3 / 2 | 4 / 3 / 2 | 4 / 3 / 2 |
| Catalog card picture | 287x359 / 229x287 / 175x219 | 287x359 / 229x287 / 164x204 | **287x359 / 229x287 / 175x219** |
| Grid side margin | 48 / 32 / 10 | 48 / 32 / 20 | **48 / 32 / 10** |
| Grid column gap | 12 / 8 / 5 | 12 / 8 / 8 | **12 / 8 / 5** |
| Grid row gap | 38 / 29 / 21 | 48 / 32 / 24 | **40 / 28 / 20** |
| Picture to name | about 20 | 16 | **20** |
| Card name, price | 11 caps | 15 / 14, 14 / 14 | unchanged (kept) |
| Product columns | pictures 640, info 456 at x 732 | 640, 456 at 732, centred text | 640, 456 at 732, **left aligned** |
| Info top padding | 48 | 48 | 48 |
| Gallery on a tablet | one picture, 704 | two across, 369 | **one picture, 672, next peeking** (kept: the peek) |
| Gallery on a phone | one picture, 335, 20px margin | 330, flush left | **323, 20px margin, next peeking** |
| Swatch | 28, underlined | 40 circle in 48 | **28 circle in 44** (kept round, ring instead of underline) |
| Size choice | underlined text | text, underline only when chosen | **every size on a hair line, chosen on a dark one** |
| Accordion row h | 59 | 56 | **60** |
| Menu drawer w | 400 / 400 / 345 | 400 / 400 / 345 | same |
| Filter drawer w | 400 / 400 / 345 | 400 / 400 / 345 | same |
| Cart drawer w | 450 / 450 / 345 | 448 / 448 / 345 | same (448 = 28rem) |
| Cart line picture | about 78x98 | 80x100 | same |
| Footer h (1280) | 509 | 843 | unchanged (kept: the large store name) |

## Deliberate differences

1. Body 15px and headings about double the reference (approved at gate 1); sentence case, no spaced capitals.
2. Every control at least 44x44 (so the announcement strip is 44, buttons 44 not 43).
3. The word "Menu" beside the icon.
4. Names and prices on cards at 14 to 15px.
5. Round swatches with a ring; Noor's only round things besides counts and the heart.
6. A quantity stepper beside "Add to cart" (quantity is our feature; Strass has none).
7. Our features: quick view, favourites, WhatsApp, cash on delivery line, free-delivery line, light and dark, accents.
8. The footer ends with the store's name set very large.
9. Collection banner shows two pictures side by side from 768px (a seller's photos are usually portrait; one stretched across would be soft and cut).
10. Article covers are held to 1024px wide, not full bleed, for the same reason.
11. Data we do not have, so not built: slideshow, scrolling words, countdown, social grid, hotspots, newsletter, country selector.
