# Noor polish, round 1 (S11-B8 phase 3, 2026-11-30)

Seen in the Theme Lab at 1280, 768 and 375, light and dark, with default, emerald, indigo and maroon accents, plus the drawers, filters, quick view,
toasts and validation; and measured (see [PIXEL_AUDIT.md](PIXEL_AUDIT.md)). Test used: does it read as a quiet luxury house, or as a template?

## What already works

The very large Bodoni on a pearl page, hair lines instead of boxes, square corners, one bronze for actions, the dark colophon with the store's name, and
the drawers. Keyboard focus is trapped and returned in every drawer, reduced motion removes the video, no hydration warnings.

## Findings, ranked, and what was done

| # | Severity | Finding | Fix |
| --- | --- | --- | --- |
| 1 | High | White words on pictures fail contrast on bright photos (collection panels 2.1 to 4.2, article header 2.6) | One text shade token (`--scrim-text`); stronger scrims under words |
| 2 | High | Collection banner and article cover stretch a portrait photo across the window: soft, heads cut off | Banner is a pair of pictures from the collection; article cover is a contained 3:2 picture |
| 3 | High | Panels pick leftover close-ups (a back, half a face, a cut necklace) | The ledger takes unused first pictures before second ones; picture sets in the demo are one subject each |
| 4 | High | The visit card's background is a stretched close-up of a cuff | Picture beside the card (never wider than the photo), and a lifestyle picture in the demo |
| 5 | Medium | The statement mixes English and Urdu in one headline and reads broken | Demo store text is one language (Urdu stays in product, review and article content) |
| 6 | Medium | Spotlight is a large empty dark half | Adds the piece count and a framed second picture from the same collection |
| 7 | Medium | "Shop the set" repeats the collection panels' subjects and lists one name twice | Takes a collection the panels do not show, when there is one; one name once |
| 8 | Medium | Product info is centred while its options are left aligned | The whole column is left aligned, as the reference is |
| 9 | Medium | Unselected sizes look like plain text | Every size sits on a hair line; the chosen one on a dark one |
| 10 | Medium | Hero words hug the bottom edge and read as a caption | Words sit in the middle left, as the reference does |
| 11 | Medium | Catalog says "40 products" twice | The count stays in the bar only |
| 12 | Medium | Cash on delivery is easy to miss near the buy buttons | One line under "Check out" in the drawer and on the cart page |
| 13 | Medium | Adding from "Shop the set" or "Pairs well with" gives little feedback | A toast with "View cart" |
| 14 | Medium | Announcement arrows are 40px | 44px |
| 15 | Low | Focus ring is a 1px line, easy to lose | 2px |
| 16 | Low | The inactive grid-size icon is too faint in dark | Full muted colour |
| 17 | Low | Heading levels jump from 1 to 3 on listings and the product page | Added the missing level |
| 18 | Low | The video's pause button comes before the hero words in reading order | Moved after them |
| 19 | Low | Checkout shows breadcrumbs and "Back to cart" | Breadcrumbs removed |
| 20 | Low | A delivered order still says "Order placed, thank you" | The heading follows the order's status |
| 21 | Low | Buttons have no pressed state | Pressed state on buttons, steppers, options and card buttons |
| 22 | Medium | The mosaic, "New in" and "On sale" show the same pieces twice | A picture and a name appear once in the mosaic; the rows below skip what it shows |
| 23 | Medium | "Shop the set: Fragrance" shows a woman in a suit (demo data) | Demo only: colour pictures for garments only; the long-named suit sits with the clothes; candles are named as scented candles |
| 24 | Medium | "View all results" is cut off at the bottom of the search panel on desktop | Pinned under the scrolling list |
| 25 | Low | Menu rows, tabs, toolbar words and hearts give no hover or press answer | Added; disabled controls show the not-allowed cursor |
| 26 | Medium | A product with an even number of pictures leaves an empty square in the desktop gallery | The last picture takes the full width |
| 27 | Low | "You may also like" can show the same picture twice | One recommendation per first picture |
| 28 | Low | Journal cards beside each other do not line up at the top | Aligned to the top |

Pictures: demo sets are one subject each, five unused photos were removed, three landscape journal covers were added ([ASSETS.md](ASSETS.md)). The
museum pieces (locket, rings, flasks, casket) stay the weakest; ASSETS.md lists the files an owner can replace.

## Accents

All seven plus the default pass AA for text in light and dark on the home, product, cart and contact pages (measured in the browser, not only in the token
table). Focus ring and primary stay at 3:1 or more on the page, surface, popover and picture backdrop (token table in the report).
