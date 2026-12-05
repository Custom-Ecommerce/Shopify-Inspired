# S11-B9 plan: connect the four themes, seller controls, platform banner

Phase 1 (audit and plan), 2026-11-30. Read from the code; not run. **Approved by the owner (gate 1 of B9), D-130 to D-132 as written.** B9a is built.

The owner's answers to section H: all suggestions accepted, with these additions. All four themes are connected. The no-picture hero is shown in the Theme
Lab for all four (375 and 1280, light and dark) for review. The theme picker uses screenshots. Pictures only, no video (desktop, optional phone picture).
English and Urdu banner texts have **a limit of 90 characters each**. The reserved-slug script only reports. B9a also removes the invented 5000
free-delivery limit.

Owner decisions this plan follows:

- **D-130** a live storefront shows only the seller's own content. No platform pictures, video, sample text or invented claims. Demo material stays in the Theme Lab.
- **D-131** dashboard and seller backend changes are allowed. Everything additive and optional; old store documents still load.
- **D-132** one platform marketing banner on seller storefronts, controlled only from the admin console, drawn by the host, never by a theme.

## 0. What the audit found first (read this even if nothing else)

| # | Finding | Why it matters |
| --- | --- | --- |
| 1 | The seller portal has **no control for colour mode or accent**. The fields exist in `themeConfig` and the storefront reads them; no screen writes them. | Dark mode and 7 accents are unreachable for a seller. |
| 2 | The live shell **never passes `freeDeliveryOver`** to themes, while the tenant layout invents a **5000** default threshold (`tenant/[tenantKey]/layout.tsx`). | Free-delivery bars and facts never show; a fake number sits in the snapshot. |
| 3 | The "Feature this product on homepage" tick is saved but **not in the storefront product record**. | The seller's choice does nothing. |
| 4 | Category **banner** exists in the database and the storefront reads it, but the category create/update contract has no `banner` field. | Sellers cannot set collection pictures; themes borrow a product photo. |
| 5 | **Stiletto live stores** still show two Cloudinary videos, an Unsplash banner, Unsplash feedback pictures, a fixed "philosophy" text and dead `#` links. | Breaks D-130 on stores that exist today. |
| 6 | Milli, Rang and Noor show their **demo hero video** when a store has no picture. | Breaks D-130. |
| 7 | Default About and Contact copy (`apps/storefront/lib/content-pages.ts`) says "pay cash on delivery" whatever the store's setting is. | Untrue claim. |
| 8 | A store without a description inherits **Markazify's marketing description**, favicon and theme colour from the root layout. | Platform content on a seller's shop. |
| 9 | Store creation does not check reserved slugs (`POST /api/stores` and `provisionStore`). | A store named "Noor" is shadowed by the theme page. |
| 10 | Themes export their `demo` fixtures from the package entry, so demo data is bundled into the live storefront. | D-130, and weight. |

## A. Data matrix

### A1. Content, where it comes from, and the gap

Themes: **S** Stiletto, **M** Milli, **R** Rang, **N** Noor. "Portal" = can the seller set it today.

| Id | Content | Themes | Source today | Portal | Gap |
| --- | --- | --- | --- | --- | --- |
| C1 | Logo | SMRN | `storefront.logo` | Yes (Settings, Profile) | none |
| C2 | Favicon | SMRN | Markazify's `favicon.ico` | No | new field |
| C3 | Store name | SMRN | `store.name` | Yes | none |
| C4 | Tagline | SMRN | none (themes reuse the description) | No | new field |
| C5 | Announcement bar | SMRN | `themeConfig.announcementText/Enabled`, else `storefront.announcementText` (no screen writes it) | Yes (Theme tab) | keep; legacy key stays as fallback |
| C6 | Hero picture | SMRN | `themeConfig.heroImage`, else store banner, else **theme video** | Yes (one picture) | optional phone picture; remove default video |
| C7 | Hero title, subtitle, button text and link | SMRN | `themeConfig`, else static ("New in the shop", Stiletto's headline) | Yes | static fallbacks go |
| C8 | About text | SMRN | `storefront.description` (also footer, meta) | Yes (description) | own About title and text |
| C9 | About picture | MR (N: visit card) | banner, else logo, else two product photos | Partly (banner) | own field |
| C10 | Trust: cash on delivery | MRN (S: product page only) | `paymentSettings.codEnabled` | Yes | Stiletto shows none |
| C11 | Trust: delivery fee and time | SMRN | delivery settings, product charge | Yes | city rates are not reflected on the product page |
| C12 | Trust: free delivery over N | MRN | `storefront.freeDeliveryThreshold` | Yes | **not passed to themes** (finding 2) |
| C13 | Trust: returns | MRN | a footer page whose name looks like returns | Yes (Pages) | add the return window (`returnWindowDays` > 0) as a fact |
| C14 | Trust: WhatsApp support | SMRN | `storefront.whatsappNumber` | Yes | none |
| C15 | Phone, email, address, city | SMRN | profile fields | Yes | none |
| C16 | Opening hours | MRN | none (themes show nothing) | No | new field |
| C17 | Social links (Facebook, Instagram, TikTok, WhatsApp) | SMRN | `storefront.social` | Yes (SEO and Social) | none |
| C18 | Footer text | SMRN | description; copyright from name and year | No own field | new footer note |
| C19 | Footer links and policies | SMRN | published pages with "show in footer", blog | Yes (Pages) | Stiletto also draws four dead `#` links |
| C20 | Category name, order, description | SMRN | categories | Yes | none |
| C21 | Category picture | SMRN | banner, else first product's photo | **No** (finding 4) | add banner to contract and form |
| C22 | Featured products | SMRN | "featured" = best rated | Tick exists, unused (finding 3) | wire the flag |
| C23 | New arrivals | MRN | newest first | automatic | none |
| C24 | On sale, biggest discount | RN (R offer block) | compare-at price | Yes (product) | none |
| C25 | Best seller | none | no sales count is public | No | not in B9; "Customer favourites" stays best rated |
| C26 | Journal / blog | SMRN | articles with cover | Yes | none |
| C27 | Reviews (home quotes, product list) | SMRN (S home: demo only) | approved reviews | moderation in portal | none |
| C28 | SEO title, description, share picture | SMRN | `storefront.seo*` | Yes | fall back to tagline; never to platform text |
| C29 | Default colour mode (light/dark/system) | SMRN | `themeConfig.colorMode` | **No** | UI |
| C30 | Accent preset | SMRN | `themeConfig.accentPreset` | **No** | UI |
| C31 | Seller's two colours | S only | `themeConfig.primaryColor/accentColor` | Yes, shown for every theme | show for Stiletto only; light mode only (D-129) |
| C32 | Font choice | SMRN | `themeConfig.fontFamily` | Yes | per-theme "default" label (says "Stiletto" today) |
| C33 | Home section switches | SMRN | `showFeatured/Categories/Reviews/Blog` | Yes | add About; Stiletto's "blog" only affects the footer link |
| C34 | Product page data (pictures, videos, options, stock, description, highlights) | SMRN | product | Yes | none |
| C35 | Cart, quote, discount, tax, payment methods | SMRN | server quote and settings | Yes | none |
| C36 | Order confirmation, tracking, review request | SMRN | order | n/a | none |
| C37 | Default About / Contact page | SMRN | platform copy | Yes (own page wins) | remove the copy (finding 7) |

### A2. Page by page

| Page / section | S | M | R | N |
| --- | --- | --- | --- | --- |
| Header, menu, search | C1 C3 C5 C20 C21 | C1 C3 C5 C20 C21 | + C10 C11 C12 in announcement | + C10 C11 C12 in announcement |
| Home: hero | C6 C7 | C6 C7 | C6 C7, 3 newest products | C6 C7 |
| Home: intro / about | static philosophy and video story | C8 C9 (story) | C8 C9 (story) | C8 (statement) |
| Home: categories | C20 C21 carousel, showcase banner (static picture) | C20 C21 | C20 C21 tiles, spotlight, more | mosaic of products, C20 C21 panels, spotlight, shop the set |
| Home: product rows | by category tabs | C23, C22 favourites | C23, C24, offer block (C12, discount) | C23, C24 |
| Home: proof and story | demo only | C27, C26 | C27, C26 | C26, C27 |
| Home: end of page | footer | visit band C15 C17 | service band C10-C14 | visit card C15-C17, service row C10-C14 |
| Footer | C1 C8 C15 C17 C19 | C1 C8 C15 C17 C19 | + C10-C13 line | C3 C8 C15 C17 C19 |
| Catalog, collection, search | C20 C34 | same | + C12 line on collection | same, collection banner from C21 |
| Product | C34 C11 C27 | + C10 C13 C14 | same | same |
| Cart, checkout | C35 | + C12 progress | + C12 progress | + C12 progress |
| Confirmation, tracking | C36 C14 | same | same | same |
| Contact / About page | C37 or seller page, contact form | + C15 C17 band | same | same |
| Blog, article | C26 | C26 | C26 | C26 |
| Favourites, not found, unavailable, empty states | UI labels only | same | same | same |

### A3. Proposed seller controls

New content that does not depend on a theme goes in `storefront.content` (new optional group, survives a theme change). Look settings stay in
`storefront.themeConfig`. Every text is plain text (no `<` or `>`), every empty value clears the field, every default means "show nothing".

| Field | Type | Validation and limit | Default | Portal place |
| --- | --- | --- | --- | --- |
| `content.tagline` | line | max 120 | null | Online store, Brand |
| `content.favicon` | media id | own media, PNG or WebP, square, at least 180 px | null: the logo, else a letter drawn from the store name | Brand |
| `content.aboutTitle` | line | max 80 | null ("About <name>") | About |
| `content.aboutText` | text | max 2000, line breaks kept | null: description is used | About |
| `content.aboutImage` | media id | own media, image | null: no picture | About |
| `content.openingHours` | line | max 120, for example "Mon to Sat, 11am to 8pm" | null | Contact |
| `content.footerNote` | line | max 200 | null | Footer |
| `themeConfig.heroImageMobile` | media id | own media, image | null: the wide picture | Home page, Hero |
| `themeConfig.showAbout` | switch | boolean | true | Home page, Sections |
| `themeConfig.colorMode` | choice | light, dark, system (only modes the theme has) | light | Appearance |
| `themeConfig.accentPreset` | swatches | the theme's `THEME_APPEARANCE.accents` | default | Appearance |
| `category.banner` | media id | own media, image | null: product photo as today | Categories, edit |
| product `featured` (read) | boolean | existing `isFeatured` | false | Product form (exists) and Home page, Featured list |

Unchanged and reused: logo, banner, name, description, phone, WhatsApp, email, address, city, social, delivery, COD, return window, SEO, hero text and
button, announcement, section switches, font, Stiletto colours.

## B. Static content sweep

| # | What | Where | On a live store today | Action |
| --- | --- | --- | --- | --- |
| 1 | Hero video and poster (Cloudinary) | `themes/stiletto/src/content/home.config.ts` | yes | move to Stiletto demo; live uses C6 or a text hero |
| 2 | Headline, subheading | same | yes | store name, tagline |
| 3 | Philosophy text with `#` link | same | yes | replace by seller About, else hide |
| 4 | Video story (second video) | same | yes | demo only |
| 5 | Showcase banner picture (Unsplash), "THE COLLECTION" | `product-showcase.config.ts`, `content/index.ts` | yes (picture) | a category banner, else hide the panel |
| 6 | Feedback page pictures (Unsplash) | `content/reviews.ts` | yes | demo only |
| 7 | Footer links "Shop, Collections, About, Contact" to `#...` | `shared/constants/dictionary.ts` | yes, dead | real routes, only those that exist |
| 8 | Sample collections (old clothing words, Unsplash) | `collections.data.ts`, `nav.config.ts` | bundled, not shown | move to demo |
| 9 | "Explore our curated selection of X", "Search runs over the products currently loaded", similar | Stiletto page headers | yes | plain UI label or nothing |
| 10 | `/placeholder.jpg` (file does not exist) | CategoryCard, CartDrawer, ProductGallery | broken picture | the theme's `placeholder.svg` |
| 11 | "Welcome to <store>" announcement | Stiletto `content/index.ts` | yes | no bar when there is nothing to say |
| 12 | Default hero video and poster | Milli, Rang, Noor `lib/assets.ts` and `hero.tsx` | yes | video drawn only when the host passes `heroMedia`; only the Lab passes it |
| 13 | "New in the shop" headline fallback | Milli, Rang hero | yes | store name |
| 14 | About and Contact default copy | `apps/storefront/lib/content-pages.ts` | yes | remove; contact page = form and the seller's contacts; About = seller About or 404 and no link |
| 15 | `DEFAULT_FREE_DELIVERY_THRESHOLD = 5000` | tenant layout | in the snapshot | delete; null means no offer |
| 16 | Platform description, favicon, theme colour | root `app/layout.tsx` | inherited by stores | tenant metadata sets all three from store data |
| 17 | `demo` exported by theme entry points | `themes/*/src/index.ts` | bundled | separate export `@markaz/theme-x/demo`, imported only by the Lab |
| 18 | Demo pictures and video, 19 MB | `apps/storefront/public/theme-assets/{milli,rang,noor}` | publicly served | move to `apps/theme-lab/public` (Stiletto keeps `placeholder.svg` and its logo) |
| 19 | Public theme demos `/demo/<slug>` and "Open a live demo" copy | storefront demo route, marketing themes page | public, not a seller store | question H3 |
| 20 | `unsplash` image host allowance | `apps/storefront/next.config.mjs` | config | remove when 5, 6, 8 are gone |

Kept on purpose: fixed UI labels, truthful empty states ("Products are coming soon"), currency formatting, the Pakistan city list, facts built by
`storeFacts` from settings, "Free delivery" when the real charge is zero.

**No-picture hero (needed by D-130).** Each theme gets one small variant: its own colour block with store name, tagline and button. This adds a state to an
approved design; it does not change the design with a picture.

**Guard test (written, not run until B10)** `packages/storefront-data/test/live-content.check.ts`:
1. from each `themes/<slug>/src/index.ts`, the import graph never reaches `src/demo/`;
2. outside `src/demo/`, no theme file contains `unsplash`, `res.cloudinary`, `.mp4`, `/theme-assets/` (allow list: Stiletto placeholder);
3. `apps/storefront` imports nothing from `apps/theme-lab`, and no storefront file sets `heroMedia`;
4. each theme's content built from an **empty** store matches no claim pattern (extends Stiletto's `live-claims.check.ts`);
5. `public/theme-assets` holds only the allow-listed files.

## C. Seller portal design

**One new page, "Online store"** (`/s/[storeId]/online-store`, sidebar item next to Products), not another settings tab: it is large and needs a preview.
Settings, Theme redirects to it (old links keep working). Built from what the portal has: `SectionCard`, `Field`, `TextField`, `Tabs`, `MediaPickerDialog`,
one save per tab, server field errors under each field.

| Tab | Contents |
| --- | --- |
| Theme | four theme cards: preview picture, name, "Best for" niches and summary from the manifest, "current" mark, card-payment note, Choose |
| Appearance | colour mode (3 choices), accent swatches of the chosen theme (light and dark pair shown), font; Stiletto only: two colours |
| Home page | hero (wide picture, phone picture, title, subtitle, button, link), section switches, featured products (search, add, remove) |
| About and brand | tagline, favicon, About title, text and picture |
| Announcement and footer | announcement switch and text, footer note, which pages are in the footer (link to Pages) |
| Trust and contact | **read-only summary** of delivery, COD, returns, contact and social, each with "Edit" linking to its existing settings tab; opening hours edited here |

Elsewhere: category picture in the Categories edit dialog; the "Feature this product" tick stays on the product form.

**Preview.** Reuse the signed preview link (D-018): desktop shows an iframe beside the form (phone or desktop width), refreshed after a save; a phone shows a
"Preview store" button that opens a tab. The preview keeps its rules: the "Preview mode" strip, the "Best for" row, orders off. Unsaved changes are not
previewed (no draft store in B9). Risk: the preview cookie is `SameSite=Lax`; it works in a frame only when portal and store share the site (production
subdomains yes; local `localhost` may not), so the button is always there as the fallback. The storefront should add `frame-ancestors` allowing only itself and
the portal origin.

**Phone.** One column, tabs scroll sideways, sticky Save bar, 44 px targets, pictures cropped to the shape the theme uses.

**Who may edit.** The same roles as today's `settings.write`; payments and delivery stay where their capabilities are.

## D. Admin platform banner

**Data.** One optional object `storefrontBanner` in the existing platform settings document (reuses revision compare-and-set, reason, audit and the
admin-to-seller sync).

| Field | Rule | Default |
| --- | --- | --- |
| `enabled` | master switch | false |
| `textEn` | required to enable, max 90, plain | "" |
| `textUr` | optional, max 90, plain, `dir="auto"` | null |
| `linkUrl` | optional, `https://` only, no user name or password | null |
| `buttonEn`, `buttonUr` | max 30; only with a link | null |
| `style` | `info` or `promo` (fixed colours, AA in light and dark) | info |
| `scroll` | moving text; still and centred with reduced motion; pauses on hover and focus | false |
| `startsAt`, `endsAt` | optional ISO times, shown as PKT in the console, end after start | null |
| `audience` | `all` or `plans` with plan keys | all |
| `dismissible` | shopper may close it | true |
| `version` | server sets +1 on each save; a dismissal is per version | 0 |

**Admin UI.** Settings, "Storefront banner" card: the fields, a live preview of the strip, the switch, a required reason. New route
`GET/PUT /api/admin/storefront-banner`. Capability `platform_banner.write`, **owner level only** (read: `settings.read`); the matrix denies everything not
listed. Audit action `platform_banner.update` with before and after.

**Public read.** `GET /api/storefront/v1/stores/[id]/platform-banner` on the seller backend answers `{ data: null }` or the few fields to draw. It applies
switch, dates and audience (the store owner's effective plan) on the server. Listed as `public` in `route-capabilities.ts`, rate limited, cached 60 s under tag
`platform-banner`, purged when the seller backend applies the synced change. Fail closed: any error or a 1.5 s timeout means no banner, never a broken page.
Sync: add `storefrontBanner` to `SETTINGS_ALLOWLIST`, the admin writable fields and the shared `PlatformSettings` model (otherwise Mongoose drops it).

**Drawing.** A host component in `apps/storefront` above `StoreShell`, in normal page flow, never inside a theme package. Hidden on `/checkout` and
`/orders/*`, on the opening-soon and unavailable pages, and shown in preview. Dismissal is a first-party cookie holding the version, read on the server (no
flash). Themes with a fixed or clear header (Stiletto, Noor, Rang) are pushed down with the offset technique `HostStrip` already uses; each of the four is
checked at 375 and 1280.

## E. Storefront connect checklist

**Registration (Milli, Rang, Noor).**
1. `platform-kit` manifest: `installed: true`, `status: "available"`, drop `hiddenFromSellers`, add `previewImage`; `supportsCardCheckout` only after a card order is tested.
2. `apps/storefront/lib/themes.ts` `LOADERS`.
3. `components/themed-state.tsx` `STATES`.
4. `lib/theme-fonts.ts`: `themeFonts` and `themeHtmlClasses` from the three `theme-fonts-*.ts` files (`next/font`, preload off, so only the active theme's files load).
5. `next.config.mjs` `transpilePackages`; **CSS isolation**: copy the Lab's pattern (one lazy stylesheet chunk per theme, the theme's own CSS import replaced by an empty file), else every tenant page ships every theme's CSS.
6. `apps/storefront/package.json` dependencies, then `pnpm install`.
7. `THEME_APPEARANCE`: already there. 8. Theme Lab: already there.
Also: `THEME_NOT_AVAILABLE_MESSAGE` says "Choose Stiletto" (reword), marketing gallery pictures, admin theme labels lose "(coming soon)".

**Data the themes need from the real backend** (contracts, seller DTO, `storefront-data` wire, `apps/storefront/lib/api/schemas.ts`: three mirrors).

| View-model field | Today | Work |
| --- | --- | --- |
| second picture | done (S11-B6) | check on real data |
| `freeDeliveryOver` | backend sends it, shell drops it | pass it |
| recently viewed, recent searches | browser only | none |
| filters and sort | in the browser over the whole catalogue, capped at 240 products | note the cap; server filtering is Sprint 12 |
| home rows | derived from the catalogue | add `featured` |
| trust facts | partly | add return window |
| category picture | read, cannot be set | contract and form |
| mode and accent | read | seller UI |
| tagline, favicon, about, hours, footer note, phone hero | missing | new, optional |

**Dark mode on a phone.** `ThemeScopeApply` already keeps `html.dark` equal to the store's mode, but the platform's `next-themes` wraps every page and writes
the device's class and `color-scheme` first. Move that provider out of the tenant tree (marketing pages only), then check a light store on a dark phone.

**Reserved slugs.** `POST /api/stores`: refuse with `checkStoreSlug`. `provisionStore`: a reserved name gets the suffix. Plus a read-only script that lists
existing stores holding a reserved slug (theme names and the whole reservation list); no automatic rename.

**Sitemap.** `app/sitemap.ts` lists every non-archived theme, including hidden ones (404): use `listGalleryThemes()`.

**Old-theme stores.** `scripts/migrate-old-themes.mjs`: dry run, then `--apply`, on a throwaway database in B9; the real database only by the owner. A store
with a removed or unknown theme already renders Stiletto with a notice.

**Other consumers.** Search of both mobile apps, `mobile-kit`, the mobile routes and API v1 found no use of theme or theme-config fields. All changes are
additive, so installed app versions are unaffected.

## F. Safety and quality

- **Text:** the existing `plainLine` / `plainText` rules (controls removed, `<` `>` refused); themes render React text nodes only; no markdown in new fields.
- **Links:** `normalizeThemeLink` (own path or `https`); the banner is `https` only; external links get `rel="noopener noreferrer"`.
- **Pictures:** only the existing upload path (`/api/media`: JPEG, PNG, WebP, GIF, 10 MB). Every new reference is checked to be the store's own media, and
  registered in `media-usage.ts` so it cannot be deleted while used. Category banners are **not registered today**: add them. No new storage or plan limit (none exists for media). The upload route has no rate limit: note for later.
- **Video:** not for hero in B9 (recommend images only).
- **Rate limits:** the new public banner read uses the storefront limiter; seller writes go through the existing settings routes.
- **Indexes:** no new collection and no new query shape, so `ensure-indexes-plan.mjs` and its test stay. If a batch adds one, it adds both.
- **Shared database (D-106):** additive optional fields only. Deploy order: seller backend, admin, then storefront. New storefront with old backend works (all optional); old storefront ignores new fields.
- **Routes:** seller route order from the project rules; every new route in `route-capabilities.ts` or the admin matrix, deny by default; audit best effort for seller writes, required for the banner.
- **Contracts:** zod in `@markaz/contracts` first; strict update schemas; tolerant read functions so a bad or old stored value falls back to the default.
- **Old documents:** a store with no `content`, no `heroImageMobile`, no `showAbout` reads as today minus the static content.

## G. Batches

Builder: Claude Code. Gate holder: the owner. Points are relative sizes. Tests are written in each batch and run in S11-B10 (D-128). No commits by Claude.

| Batch | Scope | Main files | Risk | Points | Gate |
| --- | --- | --- | --- | --- | --- |
| **B9a** backend, contracts, DB | `content` group, phone hero, `showAbout`, category banner, `featured` and return window on the wire, media checks and usage, reserved-slug check and list script, tests | `packages/contracts`, `db-schemas`, `apps/seller/backend` (settings, categories, DTOs, workspace, stores route, media-usage), `storefront-data/transport`, `apps/storefront/lib/api/schemas.ts` | Medium: a strict schema or a mirror missed breaks the storefront parse | 13 | report; no owner action |
| **B9b** seller portal | Online store page and tabs, theme picker, appearance, featured, category picture, preview | `apps/seller/frontend` | Medium: preview frame; settings forwarding list (`settings-groups.ts`) | 13 | owner saves each tab on a phone and a desktop (screenshots) |
| **B9c** platform banner | model, sync, admin route and UI, capability, audit, public read, host component | `apps/admin/*`, `platform-kit` sync, `packages/auth`, seller backend, `apps/storefront` | Medium: sync allowlist; header offsets | 8 | owner turns it on and off in admin, sees it on a store |
| **B9d1** storefront connect | registration, CSS isolation, fonts, data passing, dark-mode guard, sitemap, migration dry run and apply (throwaway) | `apps/storefront`, `platform-kit`, theme packages | High: CSS leaking between themes; Stiletto must look the same | 13 | all four render a real throwaway store |
| **B9d2** remove static content | sweep B1 to B20, no-picture hero, demo export split, asset move, Lab updated, guard test | `themes/*`, `apps/storefront`, `apps/theme-lab` | Medium: Lab must keep its demo; Stiletto's existing tests change | 8 | empty store and full store screenshots |
| **B9e** owner retest | run all apps on the throwaway database, retest steps, fix list | none planned | Medium | 5 | "retest passed" |

Order: **a, b, c, d1, d2, e**, one at a time (a, b, c share contracts; d1 and d2 share the storefront). B9d is split in two so the risky connect can be
checked before content is removed. Total 60 points. The original B9 prompt's tasks (EP-35.US06.T01 to T04: register, replay against a real store, checkout
parity with card and COD, cache tags and SEO) sit in d1 and e. D-130 to D-132 need tracker rows.

**Left for Sprint 12 (EP-36, caching):** TanStack Query in the portals, storefront cache design and invalidation, server-side filtering beyond 240 products.
**Left for Sprint 13 (EP-37, quality):** shared code between Milli, Rang and Noor, the legacy `announcementText` key, archived manifest entries, large files.
**Later, not planned:** draft preview of unsaved changes, hero video upload, best-seller counts, Urdu interface language, seller-written trust points.

## H. Open questions (suggested answer first)

1. **Which designs are approved to connect?** Suggested: all four. Please confirm, because Rang and Noor reviews were still open.
2. **Store with no hero picture?** Suggested: a solid theme-colour hero with name, tagline and button. Never a borrowed picture.
3. **Public theme demos (`/demo/<slug>`)?** Suggested (literal D-130): remove them; the gallery shows screenshots and says "preview with your own products". Alternative: keep them, clearly marked as demo.
4. **Hero video?** Suggested: pictures only (wide, optional phone).
5. **How many accents does a seller see?** Suggested: all the theme offers (default plus 7). Two free colours stay for Stiletto only.
6. **Default colour mode?** Suggested: light; seller may pick dark or system; the shopper's toggle still wins on their phone.
7. **Contact, delivery and social: move into Online store?** Suggested: no, one home each; Online store shows a summary with Edit links.
8. **Store whose theme is removed?** Suggested: as today, Stiletto with a notice.
9. **Banner audience and who edits?** Suggested: all stores or chosen plans; no single-store targeting; admin owner level only.
10. **Banner languages?** Suggested: English required, Urdu optional, both shown (two lines on a phone).
11. **Banner on tracking and in preview?** Suggested: yes on both; never on checkout or confirmation.
12. **Existing stores with reserved slugs?** Suggested: list them; the owner decides; nothing renamed by script.
13. **About text separate from description?** Suggested: yes; empty About falls back to the description.
14. **Moving the demo pictures to the Lab app?** Suggested: yes (19 MB less on the storefront).
