# Noor design brief (gate 1)

Noor (نور, "light") is theme 4: a layout replica of the Shopify **Prestige** theme (paid, by Maestrooo), built to our [Theme Standard](../THEME_STANDARD.md).
Status: **approved at gate 1** (2026-11-29, answers in section 10); built in the Theme Lab in S11-B8 phase 2 (section 11). Tokens:
[tokens.css](../../../themes/noor/src/styles/tokens.css), accents: [accents.json](accents.json), pictures: [ASSETS.md](ASSETS.md), home data:
[HOME_SECTIONS_DATA_MAP.md](HOME_SECTIONS_DATA_MAP.md).

## 0. Reference and legal rule

- Looked at on 2026-11-29: `themes.shopify.com/themes/prestige` and its public demos `prestige-theme-strass2` (jewellery, the main reference, closest to
  Noor's shops), `prestige-theme-couture` (visible menu and mega menu), with a glance at `-vogue` and `-signature`. Edge through Playwright at 1280, 768 and 375.
- Nothing blocked us. The demos' newsletter popup and privacy banner were hidden with a style in our own browser (nothing accepted); one ring was added to
  the demo cart to see the drawer. No account, no purchase.
- Screenshots and measured values: `sprint-11-prompts/reports/prestige-refs/` (local, ignored by git). They show Maestrooo's and Shopify's demo content:
  reference only.
- We copy layout, structure, proportions and behaviour only. No Liquid, CSS or JS, no photos, text, logos or icons, and none of the demos' fonts (Red Rose,
  Geist, Jost, Poppins, GT Standard) or colours.

### What the demos do

| Behaviour | Seen | Noor |
| --- | --- | --- |
| Header | Announcement strip with arrows; menu button left, wordmark centred, "Search / Cart (0)" right as words; clear and white over the hero, solid after scrolling; stays on screen (strip too) | Same; the strip scrolls away on phones |
| Menu | Left drawer at every width; a second panel opens beside it with links and one large picture. Couture instead shows links and a full-width mega menu with two pictures | Drawer with the picture panel (question 2) |
| Hero | Full screen, small line, headline, text link, slide dots | Same without slides (one stored picture) |
| Home | Statement, picture mosaic, scrolling words, tall collection panels, product row, dark editorial slides, shop the look, countdown, journal, quote, social grid, service icons, dark footer | See the [data map](HOME_SECTIONS_DATA_MAP.md), section 2 |
| Collection | Picture banner with title and text under the clear header; bar with grid switch, count, "Sort by", "Filter" (right drawer); a wide promo tile inside the grid; editorial band and three collections after it | Same |
| Card | 4:5 picture, second picture on hover, centred name and price, "+" quick add | Same |
| Quick view | None | None |
| Product | Pictures fill the left half (one large, then two across); info column on the right stays in view; swatches, underlined sizes; "Pairs well with"; folding rows; a bar with picture, price and button appears under the header; editorial blocks; "You may also like" | Same, from our data |
| Cart | Right drawer: line, "Complete with" slider, note, "Checkout · total". Cart page: a table, total, shipping estimator | Same without the note and estimator |
| Search | Field drops under the header, page dims; tabs "Products" and "Collections", rows, "View all results" | Same, plus recent searches |
| Motion | Header 0.2 s; button background wipe 0.45 s; card pictures cross-fade 0.1 s; parallax on some pictures; scrolling words; slideshows | Much less (section 3) |

### Measured, and what Noor takes (px; Prestige = Strass unless said)

| Part | Prestige 1280 / 768 / 375 | Noor 1280 / 768 / 375 |
| --- | --- | --- |
| Announcement height | 40 / 37 / 37 (Couture 44) | 40 / 40 / 40 (44 px arrow targets) |
| Header height | 62 / 62 / 54 (Couture 87) | 72 / 64 / 56 |
| Side margin | 48 / 32 / 20 | 48 / 32 / 20 |
| Hero height | screen minus the strip (760 at 800) | same, at least 560, at most 920 |
| Section title | 24 / 21 / 18, caps, spaced 0.05em | **48 / 38 / 30**, sentence case, serif |
| Product title | 19 / 18 / 16 | **34 / 30 / 26** |
| Body | 13 | **15 / 15 / 15** (13 is too small to read) |
| Button height, radius | 43, 0 | 48, 0 (every control at least 44) |
| Field height | 44 | 48 |
| Grid columns, catalog | 4 / 3 / 2 | 4 / 3 / 2 |
| Grid gap, row gap | 12, 38 / 8, 29 / 5, 21 | 12, 48 / 8, 32 / 8, 24 |
| Card picture | 287x359 (4:5) | 4:5 |
| Product page columns | pictures 640 (half), info 456 | half / 456 |
| Menu, filter drawer width | 400 / 400 / 345 | 400 / 400 / 345 |
| Cart drawer width | 450 / 450 / 345 | 448 / 448 / 345 |

## 1. The idea in one line

A quiet house with very large type: pictures run to the edges, the header is only words floating on them, thin lines separate things, and one zari bronze marks
what can be done.

The one memorable thing is the **type**: very large Bodoni headlines with hair-thin strokes, in sentence case, with a lot of empty page around them.
Everything else is deliberately plain: no coloured blocks, no rounded cards, no badges beyond "Sale" and "Sold out", no shadows on the page.

## 2. How Noor differs from Stiletto, Milli and Rang

| | Noor (Prestige) | Stiletto | Milli (Horizon) | Rang (Impulse) |
| --- | --- | --- | --- | --- |
| Mood | Quiet luxury, editorial | Loud fashion editorial | Quiet gallery, everyday | Bazaar colour, promotional |
| Header | Menu button, centred wordmark, words on the right; clear over pictures | Logo left, nav centre | Logo left, nav left, shrinks | Utility row, split nav |
| Desktop menu | Drawer with a picture panel | Links | Mega menu | Mega menu in columns |
| Hero | Full screen, small headline block low left, text link | Huge condensed capitals, video | Headline centred, white button | Colour block with chips |
| Headings | Bodoni Moda, very large, sentence case | Condensed capitals | Marcellus | Bricolage 800 |
| Body | Hanken Grotesk | Space Mono | Manrope | Figtree |
| Corners | Square everywhere | Soft cards | Square pictures, 14 px controls | Rounded 14 to 20, pills |
| Buttons | Square, solid or hair-line; many actions are underlined text | Square, spaced capitals | Rounded rectangles | Pills |
| Colour | Pearl, kajal ink, zari bronze | Black on off-white | Black on white and grey | Rani pink and three blocks |
| Product card | Centred name and price, "+" | Left aligned, heart | Left aligned, round quick add | Dyed pill, "Quick view" bar |
| Lines | Hair lines are the structure | Few | Almost none | Blocks instead |
| Motion | One slow entrance, slow cross-fades | Marquee, film | Header shrink | Slides and rises |

## 3. System

### Colour

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--background` | pearl `oklch(0.987 0.003 325)` | plum black `oklch(0.165 0.014 325)` |
| Ink | `--foreground` | kajal `oklch(0.235 0.022 325)` | `oklch(0.94 0.008 325)` |
| Action (accent changes it) | `--primary`, `--ring` | zari bronze `oklch(0.455 0.072 75)` | champagne `oklch(0.82 0.072 82)` |
| Behind pictures | `--media` | pale mauve grey | deep plum grey |
| Dark editorial band, footer | `--inverse` | `oklch(0.255 0.03 325)` | `oklch(0.235 0.03 325)` |
| Hair lines | `--border` | `oklch(0.895 0.008 325)` | `oklch(0.3 0.018 325)` |
| Sale price and label | `--sale` | deep anar red | soft red |

Seven accents plus `default` (zari), in [accents.json](accents.json). They are deliberately muted so any of them still reads as one calm colour.

Checked with the Theme Standard checker (`themeTokenProblems` on these two files): **no problems**. Pairs the checker does not know were computed too.
Sample of palette and font pairs: `sprint-11-prompts/reports/noor-palette-sample.png` (local).

| Pair (minimum) | Light | Dark |
| --- | --- | --- |
| foreground / background (4.5) | 16.15 | 16.16 |
| card text / card (4.5) | 16.15 | 15.35 |
| popover text / popover (4.5) | 16.68 | 14.72 |
| primary text / primary (4.5) | 7.16 | 10.56 |
| primary and ring, also as link text / background (4.5) | 7.09 | 11.02 |
| secondary text / secondary (4.5) | 14.56 | 13.27 |
| muted text / background, muted, media, surface (4.5) | 5.43 or more | 6.82 or more |
| accent text / accent surface (4.5) | 14.25 | 12.70 |
| destructive text / destructive (4.5) | 6.36 | 7.27 |
| inverse text, inverse muted / inverse (4.5) | 14.36, 8.47 | 14.50, 8.20 |
| sale text, sale label (4.5) | 7.12, 7.18 | 7.91, 7.77 |
| success, warning, destructive as text / background (4.5) | 5.69 or more | 7.30 or more |
| field edge / background (3) | 3.53 | 3.86 |
| star / background (3) | 3.57 | 10.26 |

| Accent (text on it, 4.5 / against page, 3) | Light | Dark |
| --- | --- | --- |
| emerald | 7.58 / 7.50 | 10.70 / 11.06 |
| teal | 7.34 / 7.26 | 10.64 / 10.99 |
| sky | 6.87 / 6.80 | 10.16 / 10.45 |
| indigo | 10.41 / 10.31 | 9.66 / 9.87 |
| rose | 6.70 / 6.65 | 9.66 / 10.01 |
| maroon | 11.56 / 11.47 | 8.81 / 8.96 |
| amber | 6.29 / 6.24 | 10.44 / 10.86 |

Text on pictures (header, hero, panels) sits on `--media-scrim`, a shade from the edge the words are on; it is checked on real pictures during the build.

### Type

**Bodoni Moda** (headings, prices on the product page; optical size follows the size) and **Hanken Grotesk** (everything else), both OFL on Google Fonts,
loaded with `next/font` (variables `--font-noor-display`, `--font-noor-body`, preload off), so only a Noor page fetches them. Urdu: Noto Nastaliq Urdu
(headings, line-height 1.9) and Noto Naskh Arabic (body, 1.8), `dir="auto"` wherever a seller or shopper types. Sentence case everywhere; no spaced capitals
except a store's own name as it writes it. Bodoni is never set under 22 px (its thin strokes disappear).

| Role | 375 | 768 | 1280 | Weight / line / spacing |
| --- | --- | --- | --- | --- |
| Hero headline | 40 | 56 | 76 | Bodoni 400 / 1.04 / -0.01em |
| Page title | 34 | 44 | 56 | 400 / 1.08 |
| Section title | 30 | 38 | 48 | 400 / 1.12 |
| Product title | 26 | 30 | 34 | 400 / 1.2 |
| Statement, quote | 24 | 28 | 34 | 400 / 1.35 |
| Product price | 20 | 20 | 22 | Bodoni 500 |
| Body, menu, buttons | 15 | 15 | 15 | Hanken 400 / 1.65 (buttons 500) |
| Card name / price | 14 / 14 | 14 / 14 | 15 / 14 | 500 / 400, centred |
| Small line, caption | 13 | 13 | 13 | 400 |
| Inputs | 16 | 16 | 16 | 400 (no zoom on phones) |

### Space and shape

- Full width; side margin 20 / 32 / 48. Reading column 640. Section gap 64 / 88 / 120 (this is the whitespace). Steps 4, 8, 12, 16, 24, 32, 48, 64, 88, 120.
- Radius 0 everywhere (`--radius: 0rem`); only swatches and the favourite button are round.
- Lines 1 px, `--border`. No shadow on the page; one soft shadow on floating layers.
- Targets at least 44 x 44; buttons and fields 48.

### Grids

| Grid | 375 | 768 | 1280 | Gap (375 / 768 / 1280) |
| --- | --- | --- | --- | --- |
| Catalog, collection, search, favourites | 2 (switch: 1) | 3 | 4 (switch: 3) | 8 col, 24 row / 8, 32 / 12, 48 |
| Home product rows (sideways, arrows) | 1.6 in view | 3.2 | 4 | 8 / 8 / 12 |
| Mosaic (squares) | 2 x 3 (six) | 4 x 2 | 4 x 2 | 8 / 8 / 12 |
| Collection panels | 1, 4:5 | 2, 3:4 | 4, 1:2 full bleed | 0 |
| Collections page | 1 | 2 | 3 | 8 / 8 / 12 |
| Spotlight, editorial halves | 1 | 1 | 2 | 0 |
| Journal | 1 | 3 | 3 | 32 / 12 / 24 |
| Service row | 1 | 2 | 4 | hair lines |
| Recommended, recently viewed | 1.6 sideways | 3.2 | 4 | 8 / 8 / 12 |

### Motion

- One page-load moment, home only: the hero picture eases from 104% to 100% and the words fade in (900 ms). Nothing animates on scroll. No parallax, no
  scrolling words, no automatic slides.
- Card: cross-fade to the second picture (400 ms). Panels and mosaic: the picture grows 3% (600 ms). Underlined links draw their line (200 ms).
- Header turns solid in 200 ms. Menu, filters and cart slide in 320 ms; search drops 200 ms; the buy bar slides 200 ms.
- Announcement and quotes change only by their arrows.
- `prefers-reduced-motion`: no movement, no cross-fade, no video (its poster).

## 4. Chrome (Layout)

Props `store`, `nav`, `footer`, `chrome` (`wantsChrome: true`), `mode`, `lang`, `dir`.

```
1280  <                    Cash on delivery across Pakistan                    >    strip (inverse)
      [= Menu]   [Search]                  LOGO / Name                 Favourites   Cart (2)
375   [=]  [search]                          LOGO                             [heart] [bag]
```

- **Announcement:** `themeConfig.announcementText` else `store.announcement`, then the `storeFacts`; arrows only when there are two or more. Off with
  `announcementEnabled`.
- **Header:** clear with white words over the home hero and a collection banner (only when there is a picture, with a shade); solid pearl with a hair line
  elsewhere and after 40 px. Stays on screen. Logo: `store.logoUrl`, else the name in Bodoni. A logo that cannot be read in white on the hero turns the
  header solid instead.
- **Menu drawer** (left): "Shop" (opens the second panel: categories, "All products", and the picture of the category under the pointer or focus), up to four
  `nav.links`, favourites, track order, pages, WhatsApp, light/dark. On phones the second panel replaces the first, with "Back".
- **Search:** field under the header, page dimmed. Empty: recent searches and categories. Typing: tabs "Products" and "Collections", rows from
  `chrome.products` (`matchProducts`), "View all results".
- **Cart drawer** (right): free-delivery line (`freeDeliveryProgress`), lines (picture, name, price, chosen options, stepper, "Remove"), "Pairs well with"
  one at a time, "Delivery and tax at checkout", a full-width "Check out · {subtotal.formatted}". Opens on add to cart.
- **Footer** (inverse): categories ("Shop"), `footer.links`, `store.contact`, `store.description`, social, light/dark, `footer.copyright`, and the store's
  name very large in Bodoni across the foot. Phones: folding rows.

Shared pieces: ProductCard, Panel (picture with words), Price (`price.formatted`, "From", struck `compareAt.formatted`), Button (solid, hair line, text),
Stepper, Swatch, SizeRow (underlined choice), Drawer, Accordion, Row (sideways with arrows), Skeleton, Empty and Error blocks.

## 5. The 17 pages

Every page has loading (quiet blocks at final size), empty, error and sold-out states, in light and dark. Money only through `Money.formatted`.

**1. Home** (`featured`, `categories`, `products`, `articles`): the [data map](HOME_SECTIONS_DATA_MAP.md).

```
1280  [========================= full-screen picture =========================]
      [  Small line (the hero subtitle, when set)                            ]
      [  Headline, very large                                                ]
      [  Shop all                                                            ]
                       store's own words, centred, large
      [sq][sq][sq][sq]                                              mosaic
      [sq][sq][sq][sq]
      [panel][panel][panel][panel]                        tall, edge to edge
                                   New in
      [p][p][p][p]  < >
      [ picture half            | dark half: category name, text, link ]
      [ large picture      | up to three products with "+" ]       the set
      [ journal x3 ]   [ one quote, dark ]   [ visit card on a picture ]
      [ delivery | payment | returns | WhatsApp ]                  hair lines
375   the same, one under another; panels full width; rows swipe
```

**2. Catalog** (`data`): solid header; title and count. Bar: grid switch, count, "Sort", "Filter" (right drawer: category, price, availability, on sale;
"View results"). `?sale=1` opens ticked. Sorts from `SORTS`. 24, then "Show more". A wide tile after the second row leads to a category (its picture and
name). Error: block with retry. No match: "Clear filters".

**3. Product** (`slug`, `product?`, `reviews?`): 1280: pictures fill the left half (first full width, then two across; videos in the grid), info column 456
stays in view. 375: swipe gallery with a progress line. Info: store name, title, price, rating, colour swatches (`swatchPictures`), sizes as underlined
choices, stock line, full-width "Add to cart", "Ask on WhatsApp" as a quiet link, description, "Pairs well with" (`recommendFor`, one at a time), rows:
Highlights, Delivery and payment, Returns (when the page exists). **Buy bar** when the main button leaves the screen: picture, name, price, button; under the
header from 1024, at the bottom on phones; it leaves when the footer arrives. Below: an editorial pair from the product's other pictures, reviews
(`showReviews`), "You may also like", "Recently viewed".

**4. Search** (`query`, `results`): large field with the query; the catalog's bar and grid. Empty query: recent searches and category panels. No results:
say so, then popular products.

**5. Cart**: centred title. A table (product, quantity, total) with hair lines; under it subtotal, delivery, tax, total, discount code, "Check out", the
blocked reason. Then "Recently viewed", "Popular picks", the service row. Empty: "Your cart is empty", "Continue shopping", category panels.

**6. Checkout** (`useCheckoutFlow`, `validateCheckout`, `useCheckoutStartEvent`): its own plain header (name and "Back to cart"). Form left, order summary
right on `--surface` and in view; on phones the summary folds at the top. Contact, Delivery, Payment as headings divided by hair lines; order note under
Delivery. "Place order".

**7. OrderConfirmation** (`useConfirmedOrder`, `useOrderLookup`): "Order placed" large, the number, what happens next, lines, totals (`orderTotalRows`),
"Track order", WhatsApp. "Ask" state: phone form.

**8. OrderTracking** (`useOrderTracking`): number and phone; then the steps on one thin vertical line, reached steps filled.

**9. Content** (`title`, `body`, `content?`, `slug?`): centred title, reading column 640. Contact: form beside the store's contact facts, the banner above
when set. About: the banner full width first.

**10. NotFound**: large "Page not found", one line, "Continue shopping", "Popular picks".

**11. Unavailable** (`message?`, `retryHref?`, `onRetry?`): centred words and "Try again". No product data.

**12. Collections** (`categories`): tall panels with name and "Discover", the count under it.

**13. Collection** (`slug`, `category`, `products`): picture banner (about 60% of the screen) under the clear header with name and description, then the
catalog's bar (without category) and grid; after it up to three other categories, the middle one taller. No picture: a plain title block.

**14. Feedback** (`useReviewRequest`): order number and phone; eligible products as rows; stars, title, text, "Send review".

**15. Favourites** (`useFavouriteProducts`): the catalog grid, a filled heart removes. Empty: "Nothing saved yet", "Shop all".

**16. Blog** (`articles`, `page`, `totalPages`): the newest article large (picture half, words half), then three across: cover 3:2, date, title, excerpt. No
cover: the title on `--surface`. Paging.

**17. BlogPost** (`article`): full-width cover under the clear header, centred date and title, reading column 640, tags, back link.

## 6. Data: reused, missing or skipped

Reused pieces and the Prestige parts without data are listed in the [data map](HOME_SECTIONS_DATA_MAP.md) (sections 2 and 4). **No dashboard, seller backend,
contract or database change.** Outside the home page:

| Prestige has | Our data | Noor |
| --- | --- | --- |
| Quantity of slides, hotspots, countdown | none | not built |
| Order note in the cart | the note is at checkout | not in the cart |
| Shipping estimator | the server's quote knows the delivery | the quote's delivery line |
| "Buy it now" | no separate flow | one button: "Add to cart" |
| Size chart, vendor | none | the store's name where the vendor stands |
| Sub-categories, promo tiles | categories are flat, no promo fields | the grid's wide tile is a category |
| Country and currency, login, newsletter | none | not built |

## 7. Fonts, pictures and video

Fonts: section 3 (both are in `next/font/google`). **Nothing is downloaded into the repository in this phase.** In the build, files are compressed into
`apps/storefront/public/theme-assets/noor/` (only a Noor page asks for them) and listed in `docs/themes/noor/ASSETS.md`. They are demo and default content;
a seller's own pictures replace them. These licences do not cover people, brands or artworks shown for endorsement.

**Video** (Mixkit Stock Video Free License, https://mixkit.co/license/ ; Mixkit names no author). **Check each clip's own page:** several jewellery and
pearl clips there are marked "Restricted License, personal use only" and must not be used. The three below said "commercial or personal use".

| Use | Clip | Page |
| --- | --- | --- |
| Default hero | Light grey satin moving slowly, 1080x720, no people | https://mixkit.co/free-stock-video/bright-gray-fabric-texture-40225/ |
| Spare | Two rings on stone in a beam of light | https://mixkit.co/free-stock-video/engagement-jewelry-5218/ |
| Spare | Two red stones on a dark ground | https://mixkit.co/free-stock-video/jewels-with-red-stones-2865/ |

**Photos** (CC0, found through Openverse, judged from thumbnails only; confirm the licence on the page when downloading). Unsplash and Pexels refused
automated browsing earlier and are not worked around.

| Shows | Page | Author |
| --- | --- | --- |
| Gold rings and bangles on black | https://www.rawpixel.com/image/5965173/gold-jewelry | not stated |
| Gold bracelet, plain ground | https://www.rawpixel.com/image/6028150/photo-image-public-domain-gold-fashion | not stated |
| Gold bracelet with carnelian | https://www.rawpixel.com/image/9183357/gold-bracelet-with-carnelian-stone | The Met |
| Blue stone pendant | https://www.rawpixel.com/image/6032490/photo-image-public-domain-blue-fashion | not stated |
| Diamond ring | https://stocksnap.io/photo/diamond-ring-V6XSRDWN2G | Anne Edgar |
| Ring on a hand | https://stocksnap.io/photo/engagement-ring-6OBGTOXRDW | Matt Bango |
| Fine chain on dark wood | https://stocksnap.io/photo/necklace-chain-B3FWPBJURM | Snufkin |
| Earring worn | https://www.rawpixel.com/image/6038024/photo-image-public-domain-person-fashion | not stated |
| Pearl necklace worn | https://www.rawpixel.com/image/5921011/photo-image-public-domain-person-fashion | not stated |
| Freshwater pearls | https://www.rawpixel.com/image/5914986/image-background-design-public-domain | not stated |
| Pearls, a woman from behind | https://stocksnap.io/photo/woman-pearls-KXF2KEZYIM | Candace McDaniel |
| Small attar bottle | https://stocksnap.io/photo/bottle-perfume-CV6AI5T3K5 | Ahmed Aqtai |
| Perfume bottles and a book | https://www.rawpixel.com/image/5926284/photo-image-book-public-domain-free | not stated |
| Perfume bottles on dark | https://www.rawpixel.com/image/6027555/perfume-bottles-free-public-domain-cc0-photo | not stated |
| Bride's hands with henna and bangles | https://www.rawpixel.com/image/6039732/photo-image-public-domain-hand-celebration | not stated |
| Henna hands | https://stocksnap.io/photo/henna-tattoos-617D5C3D03 | James Douglas |

Clothing for "premium fashion" can come from the Unsplash entries already recorded with authors in [Milli's ASSETS.md](../milli/ASSETS.md), as new crops.
Free libraries are thin on Pakistani bridal wear and kundan jewellery: your own photographs would lift the demo most (question 7).

## 8. Manifest "Best for"

Added to `packages/platform-kit/src/themes/manifest.ts` (`coming_soon`, hidden from sellers, not installed):
**Jewellery, Bridal, Perfume, Premium fashion** and "A quiet, editorial look with large type and full-width pictures, for luxury and boutique shops."
It shows only in the Theme Lab and the seller preview (S11-D).

## 9. Build notes (after approval)

Package `themes/noor` (`@markaz/theme-noor`), shadcn/ui on the tokens, Tailwind v4; lab first (`/preview/noor`), then the storefront registration places of
Theme Standard section 10 when the theme is connected. `tokens.css` moves to `themes/noor/src/styles/`. `THEME_APPEARANCE.noor`: shadcn, light and dark, the
eight accent ids, `accentTokens` from `accents.json`. A text wordmark "NOOR" for the demo only (a store without a logo shows its name). 375 first.

## 10. Open questions (suggested answer first)

1. **Preset:** follow Strass (jewellery) as the main layout, with Couture only where it differs? **Yes.**
2. **Desktop menu:** a "Menu" button with a two-panel drawer and pictures (Strass), or visible links with a mega menu (Couture)? **The drawer**: it keeps the
   header empty over the picture and makes Noor unlike the other three. The word "Menu" stays beside the icon so it is found.
3. **Colour:** zari bronze as Noor's own, champagne in dark mode? **Yes.** The other choice would be a deep fig plum, closer to Rang's family.
4. **Fonts:** Bodoni Moda and Hanken Grotesk? **Yes.**
5. **Dropped parts:** slideshow, scrolling words, countdown, social picture grid, hotspots, "Buy it now"? **Drop all**: we have no data for most, and they
   fight the quiet character.
6. **Type larger than Prestige:** titles about twice the demo's size, body 15 instead of 13? **Yes**: the brief asks for large type, and 13 is hard to read.
7. **Pictures:** open-library CC0 pictures for the demo, or will you supply your own jewellery, bridal and perfume photos? **Start with CC0; yours replace
   them any time.**
8. **The name "Noor" as an address:** registering the theme reserves the label, so `noor.<your domain>` becomes a theme address. If any live store already
   uses the address "noor", it would stop opening. **Please check the database for a store with slug `noor` before this is deployed** (also `milli`, `rang`).

**Answered at gate 1 (2026-11-29):** 1 yes. 2 yes. 3 yes. 4 yes. 5 yes. 6 yes. 7 yes (the owner's own photos replace the CC0 ones if given). 8 yes, with the
slug note: reserve milli, rang, noor and stiletto in the seller's store-address check only if a reserved list exists and no dashboard change is needed; else
report where it goes (see the phase 2 report).

## 11. As built (phase 2): where it differs from the text above

- **Quick view was added** (asked for in phase 2; Prestige has none): the card's "+" opens it, a window on desktop and a bottom sheet on phones. "+" does not
  add to the cart directly.
- Checkout has its own plain header, as written; the footer stays.
- The cart drawer's button shows what the goods cost; with a discount code applied the discount shows above and the button has no amount.
- The tracking steps are round dots on a thin line; swatches are round.
- Pictures: [ASSETS.md](ASSETS.md) is the list (the table in section 7 was the plan). Clothing is new crops of the photos recorded for Milli.


**Polish round 1 (phase 3).** Where this brief and the measured audit differ, [PIXEL_AUDIT.md](PIXEL_AUDIT.md) wins: controls are 44 px (not 48), the header
is 56 px on a phone and 64 px above. The findings and fixes of the round are in [POLISH_PLAN.md](POLISH_PLAN.md).
