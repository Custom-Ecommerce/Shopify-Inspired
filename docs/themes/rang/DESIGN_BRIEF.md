# Rang design brief (gate 1)

Rang (رنگ, "colour") is a layout replica of the Shopify **Impulse** theme (paid, by Archetype Themes), built to our [Theme Standard](../THEME_STANDARD.md).
Status: **approved at gate 1** (2026-11-29, answers in section 9); built in the Theme Lab in S11-B7 phase 2. Tokens:
[tokens.css](../../../themes/rang/src/styles/tokens.css), accents: [accents.json](accents.json), pictures: [ASSETS.md](ASSETS.md), home data:
[HOME_SECTIONS_DATA_MAP.md](HOME_SECTIONS_DATA_MAP.md).

## 0. Reference and legal rule

- Looked at: `themes.shopify.com/themes/impulse` and its demo `impulse-theme-fashion.myshopify.com` on 2026-11-29 at 1280, 768 and 375. The presets Dune,
  Terrain and Apothecary (`-apparel`, `-sports`, `-jewelry`) were checked for the header, quick view and a sticky add to cart. Nothing was blocked.
- Screenshots: `sprint-11-prompts/reports/impulse-refs/` (local, ignored by git). They show Archetype's and Shopify's demo content: reference only.
- We copy layout, structure, proportions and behaviour only. No Liquid, CSS or JS, no photos, text, logos or icons, and not the demo's fonts (Host Grotesk,
  Fustat).

### What the demo does

| Behaviour | Seen | Rang |
| --- | --- | --- |
| Header | Utility row, then logo centred between two nav halves; clear over the hero, solid and sticky after scrolling; the announcement bar sticks too (desktop) | Same; the announcement scrolls away (more room on phones) |
| Announcement | Rotates between messages, with a pause button | Same, from stored facts only |
| Mega menu | Full width; picture over each column, then its links | Same, one column per category |
| Mobile menu | Left drawer; rows with a divider and an expand arrow; picture tiles under the opened group; social grid | Same |
| Card hover | Second picture; a "Quick view" bar across the picture's foot | Same |
| Quick view | Wide window: thumbnails, picture, name, price, text, add to cart. The demos ship it with the button hidden; it was shown in our browser only, to see it | Built; a bottom sheet on touch |
| Sticky add to cart | **None of the four demos has one** | Our own (the batch asks for it) |
| Filters | Left drawer at every width, groups that open | Same |
| Search | Bar drops from the top; two columns: collections and products; "View more" | Same, plus recent searches |
| Cart | Right drawer with quantity, note, subtotal, a terms tick, check out | Same without the note and tick (section 6) |
| Product | Thumbnails down the left, picture, info; phone: swipe with neighbours peeking, name and price centred; collapsible rows | Same |
| Motion | Sections and pictures fade in on scroll; slideshows in the hero and announcement | Quieter (section 3) |
| Home hero | Full picture with dots on shoppable "+" points | One picture; product chips instead of points (no point data) |

## 1. The idea in one line

A white shop with **dyed blocks**: every big tile is a picture standing on a solid foot of colour that carries its name. Loud in the blocks, calm everywhere
else: product grids stay white with plain type.

The one memorable thing is the **dyed foot**. Tiles take the four block colours in a fixed order (haldi, firozi, rani, neel), so a shopper can find a category
by its colour in the menu, on the home page and in Collections. Text never sits on a photo under a grey shade (Milli's way).

## 2. How Rang differs from Milli and Stiletto

| | Rang | Milli (Horizon) | Stiletto |
| --- | --- | --- | --- |
| Mood | Bazaar colour: bold, bright, promotional | Quiet gallery; the picture is the design | Dark-ink editorial |
| Header | Announcement, utility row, **logo centred**, nav split both sides, clear over the hero | Logo left, nav left, always solid, shrinks | Logo left, category nav centre, monochrome |
| Hero | Picture with a colour block carrying headline and button | Headline centred on the picture, white button | Large condensed capitals on a full-bleed picture |
| Tiles | Picture on a dyed foot | Name on the picture over a scrim | Soft cards in sideways rows |
| Product card | Rounded 14px picture, haldi sale pill, "Quick view" bar | Square picture, round quick add button, arrows | Soft-rounded card, heart |
| Home rows | **5** across, sideways with a peek | 4 across grid | One sideways row per category |
| Headings | Bricolage Grotesque 800, tight | Marcellus (serif) | Bebas Neue capitals |
| Body | Figtree | Manrope | Space Mono |
| Buttons | Pills, sentence case | 14px rounded rectangles | Square, outlined, spaced capitals |
| Colour | Rani pink plus three block colours; indigo ink | Near-black on white and warm grey | Black on off-white |
| Filters | Left drawer | Dropdowns in a bar | - |
| Footer | Solid indigo block | Light, quiet | - |

## 3. System

### Colour

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--background` | white | deep indigo night |
| Ink | `--foreground` | indigo `oklch(0.25 0.09 277)` | near white |
| Action (accent changes it) | `--primary`, `--ring` | rani pink `oklch(0.53 0.215 355)` | light rani `oklch(0.75 0.165 355)` |
| Block 1: offers, sale badge | `--block-1` | turmeric yellow | softer yellow |
| Block 2: service, banners | `--block-2` | turquoise | softer turquoise |
| Block 3: hero, highlights | `--block-3` | rani pink | light rani |
| Block 4: footer, reviews | `--block-4` | indigo | deeper indigo |
| Behind pictures | `--media` | pale lavender grey | indigo grey |

The names above are the default accent's. **Every accent has its own set of four blocks** (gate 1, answer 4), listed with it in
[accents.json](accents.json), so choosing an accent changes the whole look together. Block 3 is the accent itself. Each block has one text colour and is used
with it only; the token checker refuses an accent without its four blocks or with text under 4.5:1.

Checked with the Theme Standard checker (`themeTokenProblems` on these two files): **no problems**. Extra pairs the checker does not know were computed too.

| Pair (minimum) | Light | Dark |
| --- | --- | --- |
| foreground / background (4.5) | 16.32 | 16.56 |
| card text / card (4.5) | 16.32 | 15.37 |
| popover text / popover (4.5) | 16.32 | 14.49 |
| primary text / primary (4.5) | 5.79 | 7.92 |
| secondary text / secondary (4.5) | 14.19 | 13.32 |
| muted text / background (4.5) | 6.33 | 8.27 |
| muted text / muted (4.5) | 5.67 | 7.22 |
| accent text / accent surface (4.5) | 13.75 | 12.88 |
| destructive text / destructive (4.5) | 5.93 | 7.52 |
| ring and primary / background (3) | 5.96 | 7.98 |
| haldi text / haldi (4.5) | 10.39 | 10.73 |
| neel text / neel (4.5) | 11.80 | 13.10 |
| firozi text / firozi (4.5) | 10.76 | 9.86 |
| success, warning, destructive as text / background (4.5) | 5.70 or more | 7.49 or more |
| field edge / background (3) | 3.67 | 3.91 |

| Accent (text on it, 4.5 / against page, 3) | Light | Dark |
| --- | --- | --- |
| emerald | 4.97 / 5.12 | 10.83 / 10.95 |
| teal | 5.07 / 5.21 | 11.37 / 11.58 |
| sky | 5.10 / 5.25 | 9.67 / 9.71 |
| indigo | 7.34 / 7.56 | 8.36 / 8.34 |
| rose | 5.29 / 5.45 | 7.96 / 7.92 |
| maroon | 8.95 / 9.21 | 7.60 / 7.56 |
| amber | 4.96 / 5.11 | 10.37 / 10.93 |

Seven accents plus `default` (rani).

### Type

**Bricolage Grotesque** (headings, prices on the product page) and **Figtree** (everything else), both OFL on Google Fonts, loaded with `next/font`
(variables `--font-rang-display`, `--font-rang-body`, preload off), so only a Rang page fetches them. Urdu: Noto Nastaliq Urdu (headings, line-height 1.9)
and Noto Naskh Arabic (body, 1.8), `dir="auto"` wherever a seller or shopper types. Sentence case everywhere; no all-capital labels.

| Role | 375 | 768 | 1280 | Weight / line |
| --- | --- | --- | --- | --- |
| Hero headline | 38 | 52 | 68 | 800 / 1.02, -0.02em |
| Page title | 32 | 40 | 48 | 800 / 1.05 |
| Section title | 26 | 30 | 36 | 800 / 1.1 |
| Product title | 28 | 32 | 36 | 700 / 1.1 |
| Tile name | 18 | 22 | 28 | 700 / 1.15 |
| Body, nav | 15 | 15 | 16 | 400 / 1.6 (nav 600) |
| Card title / price | 14 / 15 | 14 / 15 | 15 / 16 | 500 / 700 |
| Caption | 13 | 13 | 13 | 400 |
| Inputs | 16 | 16 | 16 | 400 (no zoom on phones) |

### Space and shape

- Content up to 1440; side margin 16 (375), 24 (768), 40 (1280). Section gap 40 / 56 / 72. Steps 4, 8, 12, 16, 24, 32, 48, 72.
- Radius: blocks and tiles 20; pictures 14; fields 12; buttons, pills, chips, badges full; drawers 0 (bottom sheets 20 on top).
- Buttons 48 high (52 for add to cart); every control at least 44 x 44.
- Shadows only on floating layers (menus, windows, drawers, sticky bar).

### Grids

| Grid | 375 | 768 | 1280 | Gap |
| --- | --- | --- | --- | --- |
| Home product rows (sideways) | 2.2 in view | 3.2 | 5 | 8 / 16 / 20 |
| Catalog, collection, search, favourites | 2 | 3 | 4 | 8 col 24 row / 16 / 20 col 32 row |
| Category tiles | 2 | 2 | 4 | 8 / 16 / 20 |
| Offer blocks | 1 | 2 | 2 | 8 / 16 / 20 |
| Collections | 2 | 3 | 4 | as category tiles |
| Journal | 1 | 2 | 3 | 24 |
| Recommended, recently viewed | 2 | 4 | 4 | as catalog |

Product pictures 3:4 (the demo uses 2:3; 3:4 crops phone photos less). Category tiles 3:4 picture on a 72 foot.

### Motion

- One page-load moment, on the home page: the hero block rises 16px and fades in (420 ms). No fade-on-scroll for sections.
- Pictures fade in when they arrive (250 ms). Card hover: crossfade to the second picture (250 ms), quick view bar slides up (180 ms). Tile hover: the
  picture grows 4% inside its frame (400 ms). Header turns solid in 200 ms. Menus 150 ms, drawers and sheets 280 ms, sticky bar slides up 200 ms.
- The announcement changes every 5 s and has a pause button. Hover or focus pauses it.
- `prefers-reduced-motion`: no movement, no rotation (first message only, with previous and next), no video autoplay (the poster).

## 4. Chrome (Layout)

Props `store`, `nav`, `footer`, `chrome` (`wantsChrome: true`), `mode`, `lang`, `dir`.

```
1280  [ Cash on delivery        <  >  || ]                      announcement (primary)
      About  Returns  Journal                     o o o  WhatsApp   utility row (scrolls away)
      [search]   Shop v  Lawn  Khussa     LOGO     About  Journal  Track   [heart] [bag]
375   [menu]  [search]            LOGO                    [bag]
```

- **Announcement:** `themeConfig.announcementText` else `store.announcement`, then cash on delivery, delivery time, free-delivery amount; only those that
  exist. Off with `announcementEnabled`.
- **Header (1024+):** left half "Shop" and the first two categories; right half up to three `nav.links`. Utility row: `footer.links` (up to four), social,
  WhatsApp. Clear over the home hero when there is a picture (with a shade for contrast), solid elsewhere and after 40px. Below 1024: menu and search left,
  logo centred, bag right; favourites move into the menu. Logo: `store.logoUrl`, else the name.
- **Mega menu:** up to five columns: a category tile (dyed foot), its first three product names from `chrome.products`, "All <name>".
- **Mobile menu:** left drawer 90%: Shop (opens in place, with tiles), `nav.links`, favourites, track order, pages, social, light/dark.
- **Search:** bar from the top. Empty: recent searches (`useRecentSearches`) and categories. Typing: matching categories and up to four products from
  `chrome.products`, "View all results". Full screen on phones.
- **Cart drawer:** 440 wide (full on phones). Free-delivery bar (`freeDeliveryProgress`), lines with stepper and remove, discount code row, subtotal,
  "Delivery and tax at checkout", "Check out", "View cart". Opens on add to cart.
- **Footer:** neel block. 1280: Shop (categories), Help (track, cart, pages), Contact (`store.contact`), About (description, WhatsApp button). Phone:
  folding rows. Then social, light/dark, `footer.copyright`.

Shared pieces: ProductCard, Tile (dyed foot), Block (haldi, firozi, rani, neel), Price (`price.formatted`, "From", struck `compareAt.formatted`), Badge
(sold out, -N%, only a few left), Button, Stepper, OptionPill, Swatch, Drawer, Sheet, Dialog, Accordion, Skeleton, Empty and Error blocks.

## 5. The 17 pages

Every page has loading (skeletons at final size), empty, error and sold-out states, in light and dark. Money only through `Money.formatted`.

**1. Home** (`featured`, `categories`, `products`, `articles`): see the [data map](HOME_SECTIONS_DATA_MAP.md).

```
1280  [=================== hero picture / clip ===================]
      [ [dyed block: headline, text, Shop all] ]      [chip][chip][chip]
      [tile][tile][tile][tile]                         category tiles on dyed feet
      New arrivals            [p][p][p][p][p]
      [ haldi: Up to N% off   ][ neel: Free delivery ] offer blocks
      On sale                 [p][p][p][p][p]
      [ picture half | colour half: category spotlight ]
      [ neel band: three buyer quotes ]
      [ About the store: words | picture ]
      [ more categories: 4 small, 2 large ]
      From the journal        [a][a][a]
      [ firozi band: delivery, payment, returns, WhatsApp ]
375   picture, then the dyed block under it (not on it); rows swipe; tiles 2 x 2
```

**2. Catalog** (`data`): a firozi banner with "All products" and the free-delivery fact when there is one. Bar: "Filter" (left drawer), count, "Sort".
Filters: category, price (from, to), availability, on sale. `?sale=1` opens with "On sale" ticked. Sort: newest, price up, price down, A to Z, biggest
discount, top rated. 24, then "Show more". Unavailable: error block with retry. No match: "Clear filters".

**3. Product** (`slug`, `product?`, `reviews?`): 1280: thumbnails 88 down the left, picture, info column 480 that sticks. 375: swipe with the next picture
peeking, dots, name and price centred. Info: name, rating, price, option pills (colour as picture swatches when every value has one), stock line, stepper and
full-width "Add to cart", "Ask on WhatsApp" (when the store has a number), delivery line, rows: Description (open), Highlights, Delivery and payment, Returns (when the store has the page).
Videos under the pictures. Then reviews (`showReviews`), "You may also like" (same category), "Recently viewed" (`useRecentlyViewed`).
**Sticky add to cart** at every width once the main button leaves the screen: thumbnail, name, price, chosen options ("Choose options" scrolls to them),
button. It hides while the footer is on screen.

**4. Search** (`query`, `results`): centred field; the catalog's bar and grid. Empty query: recent searches and category tiles. No results: say so, then
popular products.

**5. Cart**: centred title, "Continue shopping". Lines left, summary on a tinted block right (below on phones): discount code, subtotal, delivery, tax,
total, "Check out", blocked reason. Under it "Recently viewed" and "Popular picks". Empty state with category tiles.

**6. Checkout** (`useCheckoutFlow`, `validateCheckout`, `useCheckoutStartEvent`): three numbered steps on one page (Contact, Delivery, Payment: a real
order of work). Summary on a tinted block, sticky at 1280, a folding row at the top on phones. Order note under Delivery. "Place order".

**7. OrderConfirmation** (`useConfirmedOrder`, `useOrderLookup`): a primary block with "Order placed" and the number, then what happens next, lines, totals
(`orderTotalRows`), track and WhatsApp. "Ask" state: phone form.

**8. OrderTracking** (`useOrderTracking`): number and phone, then a status line that goes down the page, each reached step filled.

**9. Content** (`title`, `body`, `content?`, `slug?`): title, reading column 680. Contact: store banner (if set) above, form (name, email, phone, message,
consent) beside the store's contact facts. About: ends with a firozi contact block.

**10. NotFound**: big "404", one line, "Continue shopping", "Popular picks".

**11. Unavailable** (`message?`, `retryHref?`, `onRetry?`): centred block with "Try again". No product data.

**12. Collections** (`categories`): tiles on dyed feet with the product count.

**13. Collection** (`slug`, `category`, `products`): a banner in the category's block colour with name and description, its picture in the right third; then
the catalog's bar (without Category) and grid.

**14. Feedback** (`useReviewRequest`): order number and phone, eligible products as cards, stars, title, text, send.

**15. Favourites** (`useFavouriteProducts`): the catalog grid with a filled heart to remove. Empty state with "Shop all".

**16. Blog** (`articles`, `page`, `totalPages`): cards 3 across: cover 3:2, date, title, excerpt. No cover: a haldi block with the title. Paging.

**17. BlogPost** (`article`): wide cover, centred date and title, reading column 680, tags, back link.

## 6. Data: what is reused, missing or skipped

**Reused, not copied** (already shared in `@markaz/storefront-data`): `hoverImage` (second picture), `useRecentlyViewed`, `useRecentSearches`,
`freeDeliveryProgress`, `useBrowserProduct` (quick view), `useProductReviews`, `useFavourites`, `useCart`, `useCartQuote`, `useCartCheck`, `useColorMode`,
the checkout and order logic. No dashboard, seller backend, contract or database change.

Milli also holds pure rules in its own package that Rang needs: filters and sort (`lib/catalog.ts`), newest and best-rated rows and the review to quote
(`lib/home.ts`), variant swatches (`lib/swatch.ts`), and which trust facts exist (`components/trust.tsx`). A theme must not import another theme: see
question 2.

| Impulse has | Our data | Rang |
| --- | --- | --- |
| Shoppable hero points | no positions | Up to three product chips in the hero's corner |
| Several hero slides | one hero picture | One |
| Free promo tiles | no promo fields | Offer blocks from facts: biggest discount, free delivery |
| Collection banner picture | category has name, description, a picture from its first product | Colour banner with that picture at one side |
| Sub-categories in menu | categories are flat | One column per category, with product names |
| Video section | no home video field | The default hero clip only |
| "New" badge | cards carry no date | None |
| Size chart, order note in cart, terms tick | none | Skip (the note is in checkout) |
| Newsletter, popup, currency, account, store finder, countdown | none | Skip |
| Server-side suggestions | no search API | Filter the catalogue in the browser |

## 7. Fonts, pictures and video

Fonts: section 3. Nothing is downloaded in this phase. In the build, files are compressed and stored in `apps/storefront/public/theme-assets/rang/` (only a
Rang page asks for them) and listed in `docs/themes/rang/ASSETS.md`. They are demo and default content; a seller's own pictures replace them.

**Unsplash and Pexels:** on 2026-11-29 Unsplash refused automated browsing (HTTP 403) and Pexels had earlier shown a bot check; neither was worked around.
So new candidates come from open libraries, and the clothing comes from pictures already recorded for Milli.

### Video (Mixkit Stock Video Free License, https://mixkit.co/license/ ; Mixkit names no author)

| Use | Clip | Page |
| --- | --- | --- |
| Default hero | Sewing needle stitching orange fabric, 1080x720, 0:05 | https://mixkit.co/free-stock-video/closeup-of-a-sewing-needle-stitching-an-orange-fabric-51012/ |
| Spare | Pink fabric moving in the wind, listed 720x1080, 0:20 | https://mixkit.co/free-stock-video/pink-fabric-moving-in-the-wind-40233/ |
| Spare | Fruit and vegetable stand, 1080x720, 0:25 (people in view) | https://mixkit.co/free-stock-video/slow-motion-video-of-a-fruit-and-veggie-stand-991/ |

### Colour goods (CC0, found through Openverse; each looked at as a thumbnail)

| Shows | Page | Author |
| --- | --- | --- |
| Striped woven cloth rolls | https://www.rawpixel.com/image/5913436/free-colorful-fabric-public-domain-cc0-photo | not stated |
| Coloured bangles | https://stocksnap.io/photo/jewelery-bangles-WBAXSZSZTE | Bob Richards |
| Gold bangles | https://www.rawpixel.com/image/11515808/gold-bangle-bracelets-fashion-accessory | not stated |
| Spice sacks | https://www.rawpixel.com/image/5927278/photo-image-public-domain-free-colorful | not stated |
| Bright spice powders | https://www.rawpixel.com/image/5921616/photo-image-public-domain-food-free | not stated |
| Embroidered pointed shoes | https://www.rawpixel.com/image/7651905/photo-image-vintage-art-gold | not stated |
| Beaded handbag | https://www.rawpixel.com/image/5967074/woman-fashion-handbag | not stated |
| Clay pots | https://www.rawpixel.com/image/5922287/clay-pots-free-public-domain-cc0-photo | not stated |
| Marigolds | https://stocksnap.io/photo/flower-decoration-WPONJJTPTX | Vintage RS |
| Thread spools | https://stocksnap.io/photo/thread-spools-OT78IG5U1C | Patryk Dziejma |
| Cup of tea | https://stocksnap.io/photo/tea-cup-0ZS74TCOME | Andrew E Weber |

### Clothing and footwear (Unsplash License, recorded with authors in [Milli's ASSETS.md](../milli/ASSETS.md))

| Shows | Page | Author |
| --- | --- | --- |
| Red embroidered suit | https://unsplash.com/photos/rJirD6eI26I | https://unsplash.com/@shireenlakdawala1 |
| Aqua kameez | https://unsplash.com/photos/O3YKa1jtcYg | https://unsplash.com/@shireenlakdawala1 |
| Orange kameez with dupatta | https://unsplash.com/photos/TP9IdIX6QR8 | https://unsplash.com/@muneebmalhotra |
| Pink printed kurta set | https://unsplash.com/photos/kN3tHdXDDrs | https://unsplash.com/@shahenazindia |
| Pale green kurta | https://unsplash.com/photos/hEuVOYuq1l4 | https://unsplash.com/@firangiyarn |
| Floral shawl | https://unsplash.com/photos/0bYWYJcEf-s | https://unsplash.com/@yanbi |
| Red khussa | https://unsplash.com/photos/Nk6_V77BwwY | https://unsplash.com/@farhanchohan |

The licences do not cover people, brands or artworks shown for endorsement, so these stay demo content.

## 8. Build notes (after approval)

Package `themes/rang` (`@markaz/theme-rang`), shadcn/ui on the tokens, Tailwind v4; lab first (`/preview/rang`), the storefront registration places of
Theme Standard section 10 when the theme is connected. `THEME_APPEARANCE.rang`: shadcn, light and dark, the eight accent ids, `accentTokens` from
`accents.json`. 375 first.

## 9. Open questions (suggested answer first)

1. **Sticky add to cart:** Impulse's demos have none. Build ours at every width? **Yes.**
2. **Shared rules:** move Milli's filters, home rows, swatch and trust-fact rules into `storefront-data` so there is one copy? Milli changes only its
   imports. **Yes, first step of the build.**
3. **Rang and Noor:** is Rang the third theme in place of Noor in the tracker and sprint prompts? **Yes: slug `rang`, Noor is dropped.**
4. **Colour:** rani pink as Rang's own colour, with haldi, neel and firozi fixed whatever accent a seller picks? **Yes.**
5. **Offer blocks:** may Rang write "Up to N% off" from the catalogue's biggest current discount? **Yes: it is arithmetic on real prices.**
6. **Hero:** one picture with up to three product chips, instead of slides and shoppable points? **Yes.**
7. **Fonts:** Bricolage Grotesque and Figtree? **Yes.**
8. **Pictures:** is open-library (CC0) goods plus Milli's recorded clothing pictures acceptable, or will you supply Unsplash or Pexels picks yourself?
   **Use the mix; swap later if a picture looks weak.**
9. **Milli:** its gate 2 round 2 review is still open. Does moving on to Rang mean Milli is approved? **Treat it as approved and send changes any time.**

**Answered at gate 1 (2026-11-29):** 1 yes. 2 yes (done: the rules now live in `@markaz/storefront-data`). 3 yes: Rang is theme 3; Prestige comes later
as theme 4; the name Noor stays free. 4 yes, with each accent defining its own four blocks. 5 yes, only from real current discounts. 6, 7 yes. 8 yes, with
different pictures or crops from Milli. 9 Milli is approved.

## 10. As built (phase 2): where it differs from the text above

- Picture sources: clothing is new, tighter crops of Milli's recorded pictures plus open-library cloth; see [ASSETS.md](ASSETS.md) (the clothing table in
  section 7 was the plan).
- The category spotlight shows another product's picture than the category's tile, when there is one.
- "More to explore" lays two or three left-over categories across the whole row.

## 11. Polish round 1 (2026-11-29): where it differs from the text above

[POLISH_PLAN.md](POLISH_PLAN.md) wins over this brief. In short: dark-mode blocks are deep with light words (block 3 is then a deeper shade of the accent,
not the button colour itself); product titles have their own smaller step; WhatsApp is a quiet link under Add to cart; look-up pages put a dyed panel beside
the form; the home page never repeats a picture between sections when there is another to use; pictures were all replaced ([ASSETS.md](ASSETS.md)).

