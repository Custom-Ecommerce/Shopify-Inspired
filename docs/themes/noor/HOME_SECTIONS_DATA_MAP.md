# Noor home sections: data map (gate 1)

Rule: **zero change to the seller dashboard or the seller backend.** Every section uses only data the storefront already reads. The full list of what a seller
can set, and how it reaches a theme, is in [Milli's data map](../milli/HOME_SECTIONS_DATA_MAP.md) section 1; the shared rules are the ones
[Rang](../rang/HOME_SECTIONS_DATA_MAP.md) uses. Neither is repeated here. Checked against `packages/storefront-data` and
`packages/contracts/src/storefront.ts` on 2026-11-29.

## 1. Order

| # | Section | Fed by | Shown when | When empty or missing | Seller switch |
| --- | --- | --- | --- | --- | --- |
| 0 | Announcement (one line, previous and next) | `themeConfig.announcementText` else `store.announcement`; then `storeFacts` (cash on delivery, delivery time, free delivery) | any message | bar hidden | `announcementEnabled` |
| 1 | Full-screen hero, header clear over it | `themeConfig.heroImageUrl` else `store.bannerUrl`; `heroTitle`, `heroSubtitle`, `heroCtaLabel`, `heroCtaLink` | always | no picture: our default clip (poster with reduced motion or data saver). Title: the store name. Link: "Shop all" to `/products`. No subtitle: none | - |
| 2 | The house (a short centred statement) | `store.description`; link to the About page if `footer.links` has one | description set | hidden | - |
| 3 | The edit (picture mosaic, 8 squares) | newest `products` with a picture (`newArrivals(products, 8)`); each tile links to its product, name on hover or focus | at least 4 pictured | 4 to 7: one row of 4; fewer: hidden | - |
| 4 | Collections (full-bleed tall panels, up to 4) | `categories` in the seller's order: name, picture, count | at least 2 | hidden; a panel without a picture is a plain tint with the name | `showCategories` |
| 5 | New in (row, arrows) | `unseenProducts(newArrivals(...))`: newest first, without the ones in section 3 when 4 or more others exist | any product | "Pieces are coming soon" with the store's contact | - |
| 6 | The spotlight (half picture, half words, dark) | the category with most products that has a picture: name, `description`, picture | one exists | hidden; no description: name and link only | `showCategories` |
| 7 | Shop the set (large picture, up to 3 products listed beside it) | one category other than the spotlight's: its picture and its first 3 products, with add to cart where `canQuickAdd` | a category with 2 or more products | hidden | `showFeatured` |
| 8 | On sale (row) | `onSaleProducts` that the rows above do not show | at least 2 | hidden | `showFeatured` |
| 9 | Journal (3) | `articles` | any | hidden | `showBlog` |
| 10 | In their words (one large quote at a time) | `reviewedProducts`, then `useProductReviews` when scrolled near; `quoteOf` (4 or 5 stars with words) | a quote | hidden | `showReviews` |
| 11 | Visit or write (words on a card over a picture) | `store.contact` (address, city, phone, WhatsApp, email), `store.social`; picture: `bannerUrl` if the hero does not use it, else a product picture not shown above | any of address, phone, WhatsApp, email | hidden; each row hides alone; no picture: words centred | - |
| 12 | Service row (up to 4, thin lines) | `storeFacts`: cash on delivery, delivery time, free delivery, returns page, WhatsApp | any | hidden; each fact hides alone | - |
| - | Footer | categories, `footer.links`, `store.contact`, `store.description`, `store.social`, `footer.copyright`, light/dark | always | each column hides when it has nothing | - |

`featured` (best rated first) is used only for "Popular picks" on Cart and NotFound.

## 2. Prestige sections and what Noor does with each

| Seen on the Prestige demos | Our data | Noor |
| --- | --- | --- |
| Slideshow hero, several slides | one hero picture (`store.branding.heroBanners` exists in the contract but the backend always sends an empty list) | one picture; no slideshow |
| Icon and "our goal" text | `store.description` | section 2, no icon |
| Media grid | product pictures | section 3 |
| Scrolling words band | no text field for it | not built (the announcement already carries the facts) |
| Full-height collection panels | `categories` | section 4 |
| "Trending" row | no sales data | "New in", section 5 |
| Editorial slideshow, dark | category name, description, picture | one spotlight, section 6 |
| Shop the look with hotspots | no hotspot positions | a picture with its products listed beside it, section 7 |
| Countdown sale | no end date | not built; real discounts in section 8 |
| Magazine | `articles` | section 9 |
| Testimonials | shoppers' reviews | section 10 |
| Card over a photo | contact facts | section 11 |
| Instagram grid | no feed | not built; social links in the footer |
| Icons and text row | `storeFacts` | section 12 |
| Newsletter popup and footer field, country and currency, payment icons, login | none | not built |

## 3. Rules for every section

- A live store shows no invented text. Fixed words are interface words only ("New in", "On sale", "Shop all", "In their words"); every claim is a stored
  value or arithmetic on stored prices. The Theme Lab's fixtures may fill sections for review.
- A section with nothing to show renders nothing: no empty heading, no gap.
- A page never repeats a picture between sections when there is another to use.
- Seller and shopper text has `dir="auto"`.
- Below the fold: pictures load lazily in fixed ratios; reviews are read only when their section is near.
- Loading (browser reads only): quiet blocks at final size. A failed read hides the section; it never takes the page down.

## 4. Shared pieces reused (nothing copied)

All from `@markaz/storefront-data` and its `/client` entry.

| Need | Shared piece |
| --- | --- |
| Second picture on a card | `ProductCardVM.hoverImage` |
| Filters and sort | `applyFilters`, `sortProducts`, `SORTS`, `categoriesOf`, `activeFilterCount` |
| Rows | `newArrivals`, `unseenProducts`, `onSaleProducts`, `reviewedProducts`, `quoteOf` |
| Colour swatches and variant pictures | `swatchPictures`, `galleryFor` |
| "Pairs well with", "You may also like" | `recommendFor` |
| Search panel | `matchProducts`, `useRecentSearches` |
| Recently viewed | `useRecentlyViewed` |
| Trust facts | `storeFacts` |
| Free-delivery bar | `freeDeliveryProgress` (hidden for a live store until the storefront maps the amount: the connect batch) |
| Cart, checkout, orders, favourites, reviews, contact, colour mode | the existing client hooks |

## 5. Wanted but not available (no section built)

Several hero slides, home video, hotspot positions, a sales end date, sales numbers, product dates, newsletter, an Instagram feed, brand or press logos, a
category picture upload, a size chart, "buy it now" as a payment method of its own.

## 6. Data layer changes proposed for the build

None to any contract, API, seller, admin or database file.
