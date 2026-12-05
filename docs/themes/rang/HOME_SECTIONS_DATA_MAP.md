# Rang home sections: data map (gate 1)

Rule: **zero change to the seller dashboard or the seller backend.** Every section uses only data the storefront already reads. The full list of what a seller
can set, and how it reaches a theme, is in [Milli's data map](../milli/HOME_SECTIONS_DATA_MAP.md) section 1 and is not repeated here. Checked again against
`packages/storefront-data` on 2026-11-29: `HomePageProps` (`featured`, `categories`, `products`, `articles`), `StoreVM`, `themeConfig`, `ProductCardVM`,
`CategoryVM`.

## 1. Order

| # | Section | Fed by | Shown when | When empty or missing | Seller switch |
| --- | --- | --- | --- | --- | --- |
| 0 | Announcement | `themeConfig.announcementText` else `store.announcement`; cash on delivery; `deliveryEstimate`; `freeDeliveryOver` | any message | bar hidden | `announcementEnabled` |
| 1 | Hero | `themeConfig.heroImageUrl` else `store.bannerUrl`; `heroTitle`, `heroSubtitle`, `heroCtaLabel`, `heroCtaLink`; chips: the three newest products with a picture (on wide screens the row in section 3 starts after them) | always | no picture: our default clip (poster with reduced motion). Title: "New in the shop". Button: "Shop all" to `/products`. No subtitle: none. Fewer than 3 pictured products: no chips | - |
| 2 | Shop by category (4 tiles) | `categories` in the seller's order: name, picture, count | at least 2 | hidden; a tile without a picture is a plain colour block with the name | `showCategories` |
| 3 | New arrivals (row of up to 10) | `products` (the server sends newest first) | any product | "Products are coming soon" with the store's contact | - |
| 4 | Offer blocks | haldi: the largest `discountPercent` among products in stock, with that product's picture, to `/products?sale=1`. Neel: `freeDeliveryProgress(freeDeliveryOver, 0)`, outlined button when haldi also shows | either fact, and at least one product | one block: full width. Neither: hidden | haldi follows `showFeatured` |
| 5 | On sale (row) | `products` with `compareAt` that sections 3 and 4 do not already show | at least 2 | hidden | `showFeatured` |
| 6 | Category spotlight | the category with most products that has a picture: name, `description`, picture | one exists | hidden; no description: name and button only | `showCategories` |
| 7 | More categories (4 small, 2 large) | `categories` after the first four | at least 2 more | hidden; fewer than 6 lay out as equal tiles | `showCategories` |
| 8 | What buyers say (3 quotes) | products with reviews, then `useProductReviews` when scrolled near; 4 or 5 stars with words | a quote | hidden | `showReviews` |
| 9 | About <store> | `store.description`; picture: `bannerUrl` if the hero does not use it, else `logoUrl`, else two product pictures not shown above; link to the About or Contact page if the footer has one | description set | hidden | - |
| 10 | From the journal (3) | `articles` | any | hidden | `showBlog` |
| 11 | Service band (up to 4) | cash on delivery setting; `deliveryEstimate`; free-delivery amount (left out when the neel block says it); a returns page in `footer.links`; `contact.whatsapp` | any | hidden; each fact hides alone | - |
| - | Footer | categories, `footer.links`, `store.contact`, `store.description`, `store.social` | always | each column hides when it has nothing | - |

`featured` (best rated first) is not used on this page. "Popular picks" on Cart and NotFound sorts the `useProducts` list by rating.

## 2. Rules for every section

- A live store shows no invented text. Fixed words are interface words only ("New arrivals", "On sale", "Shop all"); every claim is a stored value or
  arithmetic on stored prices. Lab fixtures may fill sections for review.
- A section with nothing to show renders nothing: no empty heading, no gap.
- Seller and shopper text has `dir="auto"`.
- Below the fold: pictures load lazily, in fixed ratios; reviews are read only when their section is near.
- Loading (browser reads only): skeletons at final size. A failed read hides the section; it never takes the page down.
- One filled button per screen height; other actions are outlined or links.

## 3. The shared additions from the Milli batches

| Addition | Dashboard change | Backend change | Without it |
| --- | --- | --- | --- |
| Second picture (`hoverImage`) | no | already made in S11-B6, nothing new | one picture, no rollover |
| Free-delivery amount | no | no | no bar, no neel offer block. The storefront does not map it for a live store yet (connect batch) |
| Recent searches | no | no (shopper's browser) | group hidden |
| Recently viewed | no | no (shopper's browser) | row hidden |

## 4. Wanted but not available (no section built)

Sales numbers (no "best sellers"), product dates (no "new" badge), promo texts or pictures, several hero slides, home video, hotspot positions, brand logos,
newsletter, opening hours, sub-categories, a category picture upload.

## 5. Data layer changes proposed for the build

None to any contract, API, seller, admin or database file. Only the move of pure rules from `themes/milli` into `packages/storefront-data` (brief,
question 2), if approved.
