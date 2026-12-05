# Milli home sections: data map (S11-B6c)

Rule for this batch: **no change to the seller dashboard or the seller backend.** Every section is fed only by data the storefront can already read. Read from
the code on 2026-11-28: `apps/seller/frontend` (forms), `apps/seller/backend/src/lib/storefront/store-dto.ts` and the public routes, `packages/contracts`
(`storefront.ts`, `store-settings.ts`, `theme-config.ts`) and `packages/storefront-data` (loaders, view models, transports).

## 1. Everything the seller can set that reaches the storefront

| Dashboard place | Field | Reaches the theme as | If empty |
| --- | --- | --- | --- |
| Settings > Profile | Store name | `store.name` | required |
| | Description | `store.description` | null |
| | Phone, contact email, city, address | `store.contact.{phone,email,city,address}` | null each |
| | WhatsApp number | `store.contact.whatsapp` | null |
| | Logo | `store.logoUrl` | null (name is shown) |
| | Banner | `store.bannerUrl` | null |
| Settings > SEO and social | Facebook, Instagram, TikTok, WhatsApp link | `store.social` | null each |
| | SEO title, description, share image | page head only (not on `StoreVM`) | store name |
| Settings > Delivery | Default rate, city rates | the server's quote and each product's delivery charge | 0 |
| | Free delivery over | `commerce.freeDeliveryThreshold` (see 3.2) | null: no offer |
| | Estimated delivery time | `store.deliveryEstimate` | null |
| Settings > Payments | Cash on delivery, card | `useCodAvailable()`, `useCardAvailable()` | COD on |
| Settings > Returns | Return window (days) | **not public**: the storefront never receives it | - |
| Settings > Tax | Tax | the server's quote | no tax line |
| Settings > Theme | Hero title, subtitle, picture, button text and link | `themeConfig.hero*` | theme defaults |
| | Announcement text, on/off | `themeConfig.announcement*` | `store.announcement` |
| | Switches: Shop by category, Featured products, Reviews, Blog link | `themeConfig.showCategories / showFeatured / showReviews / showBlog` | all on |
| | Font, two colours | `themeConfig.fontFamily` (colours are Stiletto's) | theme's own |
| | Light/dark and accent | `themeConfig.colorMode / accentPreset` are in the schema and reach the theme, but the editor has **no control** for them today | light, theme colour |
| Categories | Name, description, order (move up/down) | `categories[]` in the seller's order | description null |
| | (no banner upload in the form) | tile picture = the first product's picture | name on a plain tile |
| Products | Title, pictures, price, compare-at, stock, categories, description, highlights, videos, delivery charge | product list and detail | per field |
| | **"Feature this product on homepage"** | **does not reach the storefront** (not in the public list answer) | - |
| Pages | Published pages marked for the footer (for example About, Returns) | `footer.links` (`/pages/<slug>`) | no link |
| Articles | Title, excerpt, cover, tags, published date | article list | no blog |
| Reviews (shoppers write them) | Rating, title, text, name, verified, store reply | product list (`rating`), `getProductReviews(slug)` | none |

**Not available anywhere:** opening hours, a separate "about/story" text or picture, sales numbers or a best-seller flag, a "new" flag or product dates on
cards, a map location, a newsletter.

## 2. Final home order

| # | Section | Fed by | Shown when | When empty |
| --- | --- | --- | --- | --- |
| 1 | Hero (refined) | `themeConfig.hero*`, `store.bannerUrl` | always | no picture set: our neutral default clip |
| 2 | Trust strip (refined) | COD setting; `deliveryEstimate`; free-delivery amount; `contact.whatsapp`; a footer link to a returns page | per item | each item hides; no items: no strip |
| 3 | **New arrivals** (new) | the product list, which the server sends newest first (8; 4 on a phone) | there are products | "Products are coming soon" with contact |
| 4 | Shop by category, first one large (refined) | categories in the seller's order: name, description, count, picture | `showCategories` and a category | section hidden |
| 5 | **Customer favourites** (new) | products with at least one review, best rated first, not already in row 3 | `showFeatured` and 4 or more | hidden |
| 6 | **About <store>** (new) | `store.description`; picture = `store.bannerUrl` if the hero does not use it, else the logo, else two pictures of products the rows above have not shown (products with more than one picture); link = the About page if the footer links one, else Contact if linked | description is set | hidden; no suitable picture: the words alone, centred |
| 7 | **Customer reviews** (new) | products with reviews, then each one's reviews (`useProductReviews`, only when scrolled near) | `showReviews` and a review with text | hidden (a skeleton only while loading) |
| 8 | **From the journal** (new) | the three newest published articles | `showBlog` and an article | hidden |
| 9 | **Visit or message us** (new) | address, city, phone, WhatsApp, email, social links | any of address, phone, WhatsApp, email | hidden; each row hides alone |

New in this batch: rows 3, 5, 6, 7, 8 and 9 (five story sections plus the contact band; rows 3 and 5 are the two product rows of one candidate). There is no section order setting in the theme config, so the order is fixed. Headings are fixed interface
words ("New arrivals"); every sentence of content is the seller's or a shopper's own. Two small fixed notes explain a row or a cue ("Best rated by
buyers", "Pay when your order arrives"); they state only what the row is or what the setting means.

The footer does not repeat what the page already shows: on the home and About pages (which end with "Visit or message us") it leaves out the contact list
and its WhatsApp button, and on the home page also the description.

**Not built:** best sellers (no sales data or flag), opening hours (no field), a returns promise (the return window is not public), a "featured" row from the
dashboard's tick (it never reaches the storefront).

## 3. The three additions from B6 and B6b

| Addition | Dashboard change? | Seller backend change? | Optional, safe fallback? |
| --- | --- | --- | --- |
| 3.1 Second product picture (`hoverImage`) | **No** (sellers already upload several) | **Yes, made in S11-B6** (approved at gate 1): the public product list now reads two pictures (`products/route.ts`, `product-dto.ts`) | Yes: without it a card shows one picture |
| 3.2 Free-delivery amount | No (Settings > Delivery has it) | No (the public store answer already sends it) | Yes: null or absent, no bar. The storefront does not map it yet; when it does it must use the raw value, not the tenant snapshot's 5000 default |
| 3.3 Recent searches | No | No (kept in the shopper's browser) | Yes: empty list, group hidden |

3.1 is the one to know about: it needs no dashboard work, but it is not "no backend change". This batch leaves it as it is. Reverting it is two small files if
you want the backend exactly as before; Milli keeps working.

A review is quoted only when it has four or five stars and some words; products with none are skipped.

## 4. Data layer changes in this batch (storefront-data only, all optional, all from existing reads)

- `loadHomePage` also reads the three newest articles (`listArticles`, which the footer already calls) into `HomePageProps.articles`. A failure or no
  articles: the field is absent.
- `CategoryVM.description`: the description the category answer already carries.
- No contract, API, seller, admin or database file changed. The home page of every theme now makes the one extra article read (Stiletto ignores it).
