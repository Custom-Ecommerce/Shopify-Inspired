# Milli polish plan (S11-B6b)

Goal: Milli looks and behaves like a premium theme, the same in every pixel. The structure from S11-B6 stays; this batch refines it.

Reviewed before writing: lab at `/preview/milli`, 1280 and 375, light. Rounds and results are in `S11-B6b_REPORT.txt`.

## 0. Direction

- **Subject:** a Pakistani shop selling cloth, shawls, khussa, home goods and pantry goods. Shoppers are mostly on a phone and pay cash on delivery.
- **One memorable thing:** the hero (moving fabric, large carved-roman headline). Everything else stays quiet.
- **One craft nod:** the free-delivery bar is drawn as a running stitch. It is functional, not decoration.
- **Not used:** cream-and-terracotta, all-caps eyebrows, arrows on links, entrance animations on every section.

### Type

| Role | Family | Why |
| --- | --- | --- |
| Display, page and section titles | Marcellus 400 | Roman, carved-letter shapes; reads as a shop sign rather than a tech product |
| Everything else | Manrope 400 / 500 / 600 / 700 | Open, calm, clear figures for rupee prices |
| Urdu body / headings | Noto Naskh Arabic / Noto Nastaliq Urdu | Downloaded only when Urdu letters are on the page |

**Font change from the approved brief.** The brief (gate 1, question 6) approved Inter and Bricolage Grotesque. S11-B6b replaced them with Marcellus and
Manrope, and the owner kept that choice in S11-B6c (2026-11-28). Reasons: the approved pair was copied from the Horizon demo, so it was not Milli's own;
neither file was actually loaded in the lab; Marcellus gives the shop a voice of its own and Manrope has clear figures for prices. All through `next/font`
(self-hosted, `display: swap`). Preload is off: with preload on, Next would fetch every theme's fonts on every page, which breaks "only the active
theme's files load".

### Colour

White page so photographs are true; warm-neutral surfaces and ink; ink is the default action colour; seven seller accents replace it.

| Level | Token | Use |
| --- | --- | --- |
| Surface 0 / 1 / 2 | `background` / `surface` / `muted` | page / section bands and summary panels / wells, skeletons |
| Text 1 / 2 / 3 | `foreground` / `subtle` / `muted-foreground` | titles / body / help and meta |
| Lines | `border` (decorative), `input` (3:1, edges of controls) | |
| Meaning | `sale`, `success`, `warning`, `destructive` | price cuts / done and free / low stock / errors |

### Scales (all in `tokens.css` and `milli.css`, no stray literals in components)

- Type: `display`, `h1`, `h2`, `h3`, `h4`, `body`, `small`, `caption`, `price`, `price-lg`, `button`, each with line height, spacing and weight.
- Space: 4px base; section rhythm 48 (phone) / 96 (desktop) through one `m-section` utility.
- Radius: 4 (badges), 8 (fields), 12 (buttons, panels), 20 (modals, sheets), full. Pictures stay square.
- Elevation: `e1` sticky chrome, `e2` menus and floating buttons, `e3` drawers and modals.
- Motion: 150 / 220 / 300ms, ease-out; off under reduced motion.
- Layers: header, sticky bar, overlay, drawer, popover, toast.
- Widths: page 1440, prose 680, form 560.

## 1. Principles and where they apply

| Principle | Applied |
| --- | --- |
| Fitts | every target at least 44px; Add to cart, Check out, Place order and filter "See items" sit at the thumb on phones |
| Hick | filters and sort behind one button on phones; long galleries show 6 first; details, delivery and returns are folded |
| Jakob | bag top right, heart on cards, filter chips, sticky buy bar, order summary beside checkout |
| Consistency | one button set, one field set, one badge set, one price block, one section header, one empty state |
| Visibility of status | cart count, free-delivery bar, checkout sections, tracking timeline, "checking" on codes, skeletons |
| Immediate feedback | toast on save and remove, drawer on add, button spinners, inline errors |
| Prevention and recovery | sold-out values struck and named, stepper limits, errors say what to do, retry on failures, undo on favourites |
| Recognition over recall | recent searches, recently viewed, thumbnails, chosen option named beside its label, filter chips |
| Hierarchy | one filled button per view; the rest outline, ghost or text |
| Proximity and rhythm | related fields grouped in sections; one spacing scale |
| F-pattern | titles and prices left aligned; card information in the same order everywhere |
| Accessibility | skip link, focus trap and return, Esc, labels, live regions, 3:1 control edges, 68-character reading measure, reduced motion |
| Pakistan | `Money.formatted` only; cash on delivery shown from the store's real setting; delivery time, free-delivery amount and WhatsApp from store data; logical (start/end) spacing and `dir="auto"` |

Trust cues are only shown when the store's data says they are true. Milli never invents a returns promise: the returns row appears only when the store
links a returns page.

## 2. Components

| Component | Problem now | Target | Principles |
| --- | --- | --- | --- |
| Announcement bar | heavy black slab, wraps to two cramped lines on phones | slim bar, caption size, balanced wrap | hierarchy |
| Header | flat, same height always, no sign it floats, small nav | 76 to 60px (64 to 56 phone) on scroll with a hairline and `e1`; underline on current and open item | status, Jakob |
| Mega menu | bare list, jumps in | "All products" first, category list with counts, two picture tiles, 220ms reveal, closes on Esc with focus back | recognition, Hick |
| Mobile menu | 28px links only, no store help | large links with dividers, second level, help block (track, WhatsApp, mode), product strip | Fitts, proximity |
| Search panel | chips and four cards; no history; plain empty | field, recent searches (clearable), category suggestions, popular products; helpful empty state | recognition, recovery |
| Cart drawer | thin lines, no progress, summary floats | roomy lines, stitched free-delivery bar, subtotal, cash on delivery note, full-width button pinned at the bottom | status, Fitts |
| Footer | two thin columns, 12px legal row | brand block, Shop / Help / Contact columns, social buttons, mode switch, legal row | proximity |
| Buttons | one weight; disabled looks broken; no loading | primary, secondary, ghost, icon, link; hover, active press, focus ring, disabled, spinner | feedback, hierarchy |
| Fields | 56px boxes with weak edges; no helper style | 52px, 3:1 edges, label, helper, error with icon, success of discount code; custom select, checkbox, radio | prevention, accessibility |
| Quantity stepper | pale, loose | one bordered control, 44px steps, limits visibly disabled | Fitts, prevention |
| Badges | tiny white pills only | sale, sold out, low stock, preview; one shape, meaning by colour and words | consistency |
| Product card | no heart, no rating, 12px price, crossfade only | 4:5 picture, heart top end, badge top start, quick add, rollover, title (2 lines), rating, price with compare-at | F-pattern, Jakob |
| Swatches and size chips | small ring, struck text hard to read | clear selected ring, diagonal strike for sold out, names for screen readers | status, prevention |
| Filters and sort | text menus; no chips; sheet uses `details` | menus with counts, removable chips, Clear all, accordion sheet with fixed "See N items" | status, Hick |
| Gallery | endless column of crops, plain zoom | grid of up to 6 with "Show all"; phone swipe with counter, dots and thumbnails; full screen with previous, next, arrows, thumbnails, tap to zoom | Hick, recognition |
| Price block | small | large price, struck compare-at, saving percent, tax and delivery note | hierarchy |
| Reviews | flat list | average panel, star bars when all reviews are present, cards, store reply | recognition |
| Accordion | none | details, delivery and payment, returns | progressive disclosure |
| Breadcrumb | none | Home / category / product, and on collections | recovery |
| Load more and pagination | plain | progress line "24 of 40" and button; numbered position on the blog | status |
| Toast | none | bottom, polite live region, one action, 4s | feedback |
| Skeletons | pulse blocks | shimmer in the real layout shape | status |
| Empty states | title and button | icon, title, one line, primary action, optional second action | recovery |

## 3. Pages

| Page | Problem now | Target |
| --- | --- | --- |
| Home | muddy hero, drawings, no trust, thin sections | video or photo hero with filled button; trust strip; featured; category tiles with names on the picture |
| Catalog, collection, search | title then grid | header with count and breadcrumb, toolbar, chips, grid, load more |
| Product | information is a plain stack | breadcrumb, title, rating, price, options, buy, trust list, accordion, reviews, related, recently viewed, sticky bar |
| Cart | gap between lines and summary | free-delivery bar, clean lines, summary card, sticky check out on phones |
| Checkout | one long undivided form | three numbered sections (a real sequence), compact note, payment cards, summary card, trust line |
| Order confirmation | lookup form is bare | success mark, order number, what happens next, lines, totals, address, payment; calmer lookup |
| Tracking | plain list | status headline, timeline with dates, courier card |
| Blog and post | text blocks | editorial list, large lead title, readable measure, share of space for dates and tags |
| Content and contact | centred text | prose measure; contact: store details beside the form |
| Favourites | small "Remove" link | grid with filled hearts, undo toast |
| Review form | long bare form | two sections, large stars with a word for the choice |
| Not found, unavailable | title and button | message, search field (404), actions, products |
| Collections | name below picture | large tiles, name and count |

## 4. Data and assets

- Real photographs and one short hero video, stored with the theme's public assets, listed with source, author and licence in `ASSETS.md`. They are
  demo defaults: a live store's own pictures come through the data layer and replace them.
- Small additive data needed for the free-delivery bar: the store view model gets an optional `freeDeliveryOver` (the storefront API already sends the
  threshold). Money in the bar is worked out in `@markaz/storefront-data`, not in the theme.
- Shared hook `useRecentSearches` (the theme never touches storage itself).

## 5. Open items from S11-B6

1. Hydration warning at 375: hunt with storage filled, fix the cause or report.
2. Lab cart "Delivery: Free" beside a product fee: the demo transport never charges delivery. Fix in the demo transport, opt-in per fixtures.
3. Fonts: `next/font` in the lab and the storefront registry.
4. Only the active theme's files: the lab currently also loads Stiletto's stylesheet on Milli pages. Fix in the lab.

## 6. Rounds

1. Tokens and fonts. 2. Chrome (header, menus, search, drawer, footer). 3. Shared parts and listing pages. 4. Product page. 5. Cart, checkout, orders,
content and states. After each: screenshots at 1280, 768, 375 in light and dark, own critique, fixes.
