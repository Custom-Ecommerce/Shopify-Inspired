# Milli design brief (gate 1)

Milli is a layout replica of Shopify's free **Horizon** theme, built to our [Theme Standard](../THEME_STANDARD.md). Status: **approved** (design approved at gate 2, 2026-11-29).
Approved 2026-11-28 with all suggested answers; built in S11-B6. Polished in S11-B6b: where type, the header (it now
shrinks on scroll), colour, motion or pictures below differ from [POLISH_PLAN.md](POLISH_PLAN.md), the plan wins. Pictures: [ASSETS.md](ASSETS.md). Tokens: [tokens.css](../../../themes/milli/src/styles/tokens.css), accents: [accents.json](accents.json).

## 0. Reference and legal rule

- Looked at: `theme-horizon-demo.myshopify.com` (listing: themes.shopify.com/themes/horizon/presets/horizon), on 2026-11-28, at 375, 768 and 1280.
- Screenshots: `sprint-11-prompts/reports/horizon-refs/` (local, ignored by git). They contain Shopify's demo photos: reference only, never commit or reuse.
- The Horizon demo menu is flat. `1280-mega-menu.png` comes from the **Dwell** demo (a sibling theme on the same base).
- The Horizon demo has no "recently viewed", no reviews and no dark mode. Those parts are our design.
- We copy layout, structure, proportions and behaviour only. No Liquid, CSS or JS from Shopify, no demo photos, brand text, logos or icons. Our own tokens,
  copy and placeholder pictures; Google Fonts (OFL) only.

## 1. The idea in one line

The product picture is the design: edge-to-edge photos, square corners, almost no borders, one dark button colour, quiet type. Controls are soft (14px radius),
pictures are sharp (0px). Boldness goes in one place: the hero headline and the picture grid.

## 2. System

### Colour
Light: white page, ink text, near-black primary, one warm-grey picture backdrop (`--media`), one cool-grey panel (`--muted`). Dark: deep ink page, near-white
primary. A seller accent replaces `--primary` and `--ring` only. Computed with `themeTokenProblems`: **no problems**.

| Pair (minimum) | Light | Dark |
| --- | --- | --- |
| foreground / background (4.5) | 15.06 | 15.21 |
| card text / card (4.5) | 15.06 | 14.29 |
| popover text / popover (4.5) | 15.06 | 13.66 |
| primary text / primary (4.5) | 18.58 | 17.02 |
| secondary text / secondary (4.5) | 15.18 | 13.62 |
| muted text / background (4.5) | 5.99 | 7.77 |
| muted text / muted (4.5) | 5.45 | 6.72 |
| accent text / accent surface (4.5) | 15.41 | 12.99 |
| destructive text / destructive (4.5) | 5.90 | 7.22 |
| ring and primary / background (3) | 19.12 | 17.15 |

| Accent (text on it, 4.5 / against page, 3) | Light | Dark |
| --- | --- | --- |
| emerald | 5.95 / 6.13 | 10.07 / 10.21 |
| teal | 5.53 / 5.69 | 10.69 / 10.84 |
| sky | 5.75 / 5.92 | 9.73 / 9.82 |
| indigo | 7.39 / 7.60 | 8.13 / 8.16 |
| rose | 6.20 / 6.38 | 8.47 / 8.46 |
| maroon | 9.97 / 10.26 | 7.37 / 7.37 |
| amber | 5.52 / 5.69 | 10.63 / 11.26 |

Seven accents plus `default` (ink). Text over pictures is `--on-media` on a bottom `--media-scrim` gradient strong enough for white text on a white photo.

### Type
Body and headings **Inter**, display **Bricolage Grotesque** (hero and home headline only). Urdu: Noto Naskh Arabic (body), Noto Nastaliq Urdu (headings), with
`dir="auto"` and line-height 1.9 for Nastaliq so letters are not clipped. No all-caps labels.

| Role | 375 | 768 | 1280 | Weight / line |
| --- | --- | --- | --- | --- |
| Hero headline (display) | 48 | 48 | 56 | 700 / 1.0 |
| Page title (Products, Search, Collections, Blog) | 36 | 36 | 48 | 700 / 1.0 |
| Product title | 32 | 32 | 32 | 700 / 1.1 |
| Section title, Cart | 24 | 24 | 24 | 700 / 1.2 |
| Body, card title, nav | 14 | 14 | 14 | 400 / 1.6 |
| Card price | 12 | 12 | 12 | 500 |
| Inputs | 16 on touch (no zoom), 14 desktop | | | 400 |

### Space, shape, layout
- Content width: max 1440; side margin 16 (375), 40 (768, 1280). At 1280 the content is 1200.
- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 72. Section padding 32 (375) / 48 (768+).
- Radius: buttons, option pills, stepper, panels, modals 14; inputs 4; pictures 0; round icon buttons and swatches full.
- Shadows only on floating things (mega menu, filter popover, search modal, quick add button). Cards have no border and no shadow.
- Control heights: primary button 52, option pill 56x46, swatch 34 (44 hit area), icon button 44.

### Grids

| Grid | 375 | 768 | 1280 | Gap (col / row) |
| --- | --- | --- | --- | --- |
| Home featured | 2 | 4 | 4 | 12/12, 12/24, 16/24 |
| Catalog, collection, search (comfortable) | 2 | 2 | 4 | 12/12, 16/24, 16/24 |
| Same, compact toggle | 1 or 2 | 3 | 5 or 6 | 8 / 16 |
| Recommended, recently viewed, 404 | 2 | 4 | 4 | as home |
| Collections list | 2 | 3 | 3 | 12 / 24 |
| Blog | 1 | 1 | 1 featured, then 2 | 36 |

Card picture ratio 4:5 everywhere, `object-fit: cover`. The compact toggle's column counts were not measured on the demo; they are our choice.
Type sizes at 768, spacing steps and control heights are rounded from the screenshots and measurements, not copied from theme settings.

### Motion and hover
- Hover and focus feedback 125 to 200 ms; drawers and modals slide or fade in 250 ms. No page-load animation. `prefers-reduced-motion`: instant.
- Card hover (pointer devices only): crossfade to the second picture (see 5.1), previous/next arrows at the picture's sides, round quick add button bottom
  right (36px, 44 hit area). Keyboard focus shows the same controls. Touch devices: no hover layer; the card is one link.
- Links dim on hover; the active nav item stays full strength while the others fade slightly.

## 3. Layout (chrome)

Props: `store`, `nav`, `footer`, `chrome` (`wantsChrome: true`), `mode`, `lang`, `dir`.

- Built note: a product list now carries an optional `hoverImage` (second picture); a card without it shows the one picture.
- **Announcement bar** (Milli keeps it; the Horizon demo hides it): one centred 12px line on `--primary`, 40 high. `themeConfig.announcementText` else
  `store.announcement`; hidden when `announcementEnabled` is false.
- **Header, sticky always**, solid `--background`, no shrink, no transparency over the hero. 60 high (375), 66 (768+).
  - 768+: logo, then nav links on the left; search, favourites, cart on the right.
  - 375: menu and search left, logo centred, favourites and cart right.
  - Logo: `store.logoUrl`, else `store.name` in 16/700. Cart count badge from `useCart().itemCount`. No account icon (we have no account page).
- **Mega menu (1024+)**: a nav item "Shop" opens a full-width panel under the header on hover, focus or click: category links in a left column
  (`chrome.categories`), up to two picture tiles on the right (300x170, name on a scrim). `nav.links` stay plain links. No categories: no panel.
  Escape and outside click close it.
- **Mobile menu**: left drawer, about 95% width, large links (28px), "Shop" opens a second level with categories and a Back button; a sideways strip of
  product cards sits at the bottom (`chrome.products`, first 6). Focus trapped, scroll locked.
- **Search modal**: centred panel 672 wide, 108 from the top, radius 14; full screen at 375. Input with Clear and Close, then suggestion chips (matching
  category names), then a product grid (4 columns, 2 at 375; up to 8, filtered in the browser from `chrome.products`) and a floating "View all results".
  Enter goes to the Search page.
- **Cart drawer**: right side, 480 wide, full width at 375. "Cart" with a count bubble and a round close button. Line: 66px picture, title, variant, unit
  price, line total at the right, stepper and bin. Bottom: "Discount code" row that opens, estimated total, delivery and tax note, "Check out".
  Data: `useCart`, `useCartQuote`, `cartLineNotice`, `checkoutBlockReason`. All money is `*.formatted`.
- **Footer**: top rule; two columns (stacked at 375). Left: store name and description (Horizon has a newsletter here, see 5.1). Right: phone, WhatsApp,
  email, address from `store.contact`, and `footer.links`. Then a darker rule, `footer.copyright` and social icons (`store.social`).

Shared pieces: ProductCard, Price (`price.formatted`, "From" when `priceFrom`, struck `compareAt.formatted`), Badge ("Sold out", "Sale", "-20%" bottom left
of the picture), Button, QuantityStepper, OptionPill, Swatch, Drawer, Modal, GridToolbar, Skeletons, Empty and Error blocks.

## 4. Pages

### 4.1 The 11 required pages

**1. Home** (`featured`, `categories`, `products`; config from `store.themeConfig`)
1. Hero, full bleed: picture `heroImageUrl` else `store.bannerUrl` else a plain `--muted` block; height about 340 (375), 430 (768), 520 to 680 (1280, following
   viewport height). Centred headline (`heroTitle` or "New in the shop") and one outlined white button (`heroCtaLabel`, `heroCtaLink`, default all products).
2. "Featured products" with "View all" at the right: `featured`, 8 items (`showFeatured`).
3. "Shop by category": the collections-list tiles, first 3 (`showCategories`). Not on the Horizon demo home; it is a stock Horizon section.
4. Empty store: hero plus "Products are coming soon" with the contact link.

**2. Catalog** (`data`)
- Title "Products". Toolbar: filter dropdowns left (Availability, Category, Price); right: item count, "Sort" menu, two grid density buttons.
- 375: one "Filter" button opens a full-screen sheet with accordions, sort, and a fixed bottom button "See 24 items"; density buttons right.
- Filter popover: checkboxes, applies at once, "Clear". Sort: Featured, price low to high, high to low, A to Z, biggest discount, top rated.
- Grid; show 24 then "Load more" (we receive the whole list; no server paging).
- `data.status === "unavailable"`: error block with retry. Empty list: "No products yet". No filter match: "No products match" with "Clear filters".

**3. Product** (`slug`, `product?`, `reviews?`; `useProduct`, `useProductReviews`, `useCart`, `useFavourites`, `useProductViewEvent`)
- 1280: gallery full bleed on the left (about 63%), 2-column picture grid with 4px gaps; info column (about 413, padding 24 to 48) **sticky**.
- 768: gallery 320 (2 columns of the same grid), info 384.
- 375: full-width swipe slideshow 4:5 with dots, info below with 16 padding.
- Info order: title, price (with compare-at and discount), rule, option groups (label with the chosen value; colour = swatches, others = pills; unavailable
  = struck and dimmed), stock label, stepper and "Add to cart" side by side, delivery label, favourite button, highlights, description (`descriptionHtml`
  else `description`), videos.
- Click a picture: full-screen zoom viewer. Choosing a variant with `imageId` scrolls or slides to that picture.
- **Sticky add to cart bar** when the main button leaves the screen (375 and 768): thumbnail, price, button. Not needed on 1280 (column is sticky).
- Button states from `toVariantSelectionVM().block`: "Choose options", "Sold out", "Preview only". One filled button; no express-pay buttons.
- Then reviews (average, count, list, seller replies; hidden when `showReviews` is off), "You may also like" (4, same category, `useProducts`), and
  "Recently viewed" (4, see 5.1). `product` absent and loading: skeleton; not found: the NotFound block.

**4. Search** (`query`, `results`)
Title "Search results", search field (up to 600 wide, clear button), the same toolbar and grid as Catalog. Empty query: field plus category chips.
No results: "Nothing found for ..." then featured products from `useProducts`.

**5. Cart** (`useCart`, `useCartQuote`)
- 1280: lines left (picture 120x150, title, variant, price, stepper, bin, line total right); summary panel right, about 400, on `--muted`, bleeding to the page edge.
- 768 and 375: stacked, summary after the lines.
- Summary: discount code, subtotal, delivery, tax line, total, "Check out"; blocked reason under the button.
- Below: "You may also like". Empty: "Your cart is empty" and "Continue shopping". Skeleton until `isHydrated`.

**6. Checkout** (`useCheckoutFlow`, `validateCheckout`, `useCheckoutStartEvent`). Horizon has **no** checkout page (Shopify hosts it); ours uses the cart page's language.
1280: form left, sticky summary panel right on `--muted`. 375: a summary row that opens, then the form. Groups: Contact (name, phone, WhatsApp, email),
Delivery (address, city, note), Payment (cash on delivery, card when available), "Place order". Errors under each field; focus moves to the first.

**7. OrderConfirmation** (`orderId`, `sellerWhatsappLink`; `useConfirmedOrder`, `useOrderLookup`, `paymentSummary`, `whatHappensNext`, `orderTotalRows`)
Horizon has none. Centred column 600: "Order placed", order number, what happens next, lines, totals, track and WhatsApp buttons. "ask" state: phone form.

**8. OrderTracking** (`orderId?`; `useOrderTracking`)
Horizon has none. Contact-page layout: centred title, order number and phone fields, then a vertical status timeline. Not found and rate limit messages inline.

**9. Content** (`title`, `body`, `content?`, `slug?`; `useContactForm`)
Centred title, reading column 600 (`renderContentTree`, else `body`). On `contact`: name and email side by side (stacked at 375), phone, message (260 high),
consent, honeypot, "Send" button left aligned. Sent and error states replace or sit above the form.

**10. NotFound** Centred "Page not found", one line, "Continue shopping", then "Discover something new" (4 products, `useProducts`).

**11. Unavailable** (`message?`, `retryHref?`, `onRetry?`) Same centred block: "This store is not available right now", "Try again". No product grid (data may be down).

### 4.2 The 6 optional pages

**12. Collections** (`categories`): title, grid of 4:5 pictures with the name and product count below. No picture: `--media` block with the name. Empty state.

**13. Collection** (`slug`, `category`, `products`): category name as title, same toolbar (without Category) and grid. Empty: "Nothing here yet".

**14. Feedback** (`productSlug?`, `orderId?`; `useReviewRequest`): contact-page layout: order number and phone, then eligible products, star rating, title, text, send.

**15. Favourites** (`useFavouriteProducts`, `useFavourites`): title, count, product grid with a remove heart. Loading, unavailable and empty states. Horizon has none.

**16. Blog** (`articles`, `page`, `totalPages`): title; first article large (picture two thirds, title, date, excerpt, "Read more" on the right), then 2 columns.
Without `coverUrl`: text-only entry, no empty picture box. Dates from `dateLabel`. Previous and next pagination.

**17. BlogPost** (`article`): wide cover (if any), centred title and date, reading column 600 (`renderContentTree`), tags, back link.

### Data states
Each page has loading (skeletons with the final proportions), empty, error and sold-out states, in light and dark.

## 5. Gaps: what is missing, different, faked or skipped

### 5.1 Missing in our data

| Horizon feature | Our data | Plan |
| --- | --- | --- |
| Image rollover on cards | `ProductCardVM` has **one** `image` | Question 1 |
| Recently viewed | nothing stores it; a theme may not use storage itself | Question 2 |
| Colour swatches | option values are text only, no colour | Question 3 |
| Server filters (colour swatch filter) | no filter data; cards carry no options | Filter in the browser by availability, category, price. No colour filter |
| Recommended products | no recommendation data | Same category from `useProducts`, then newest in the list |
| Predictive search | no search API for suggestions | Filter `chrome.products`; chips are category names |
| Quick add with options | card has no variants | Plain products add at once; others open a quick view that loads `useProduct(slug)` |
| Mega menu | `nav.links` is flat | Built from `chrome.categories` |
| Newsletter | no backend | Skip; footer shows store details. Never a form that does nothing |
| Express pay, cart note, account, pickup, pre-order, back-in-stock | none | Skip (the order note stays in checkout) |
| Collection description | none | Title only |
| Pagination / infinite scroll | whole list arrives | "Load more" in the browser |

### 5.2 Lab fixtures
- Use as they are: sale, sold out, low stock, 0 to 10 pictures, long and Urdu names, reviews, categories, orders.
- Add in Milli's demo (our own, local): garment and home-goods SVG illustrations on a warm-grey backdrop at 4:5 (two or more per product), a wide hero
  picture, three category pictures, so proportions can be judged like a real photo grid.
- Fake only in the demo: variant pictures per colour (for swatches). Not faked: filters, newsletter, express pay, ratings that the data does not have.
- Article covers stay empty (live covers must be https; the lab has no network).

### 5.3 Deliberately different from Horizon
Announcement bar, dark mode, accents, favourites in place of account, reviews, recently viewed, our own checkout and order pages, Urdu fallbacks.

## 6. Build notes (after approval)
Package `themes/milli`, shadcn/ui (button, input, checkbox, accordion, sheet, dialog, popover, dropdown menu, skeleton) on the tokens; register in every
place of Theme Standard section 10 (storefront registration when the theme is connected; the lab first). 375 first.

## 7. Open questions
1. **Image rollover:** add an optional second picture to the product list data (public API, transport, view model), or skip rollover? Suggested: add it.
2. **Recently viewed:** add one shared hook `useRecentlyViewed` in `storefront-data/client` (kept in the shopper's browser)? Suggested: yes.
3. **Swatches:** use the variant's picture as the swatch, text pill when there is none (suggested), or a fixed colour-name list for common colours?
4. **Filters:** are availability, category and price enough, with no colour filter?
5. **Add to cart:** the Horizon demo only updates the bag badge. Open the drawer automatically? Suggested: yes.
6. **Fonts:** Inter and Bricolage Grotesque are the families the demo renders (both free). Keep them, or choose a different pair for Milli's own character?
7. **Default colour:** ink black like Horizon, with the seven accents as options (suggested), or a coloured default for Milli?
8. **Footer:** store details instead of the newsletter: fine?
