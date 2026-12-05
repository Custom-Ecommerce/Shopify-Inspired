# Rang polish, round 1 (S11-B7 phase 3)

Written from fresh lab screenshots (every page at 375 and 768 light, the main pages at 1280, plus the open states) before any change in this round. Ranked:
1 is worst. "Done" is filled in at the end.

## Ranked findings

| # | Finding | Principle | Fix |
| --- | --- | --- | --- |
| 1 | Pictures: museum-like vase, tray and shawls, soft close-ups, clothing reusing Milli's photos, one khussa and one kurta repeated across a grid | Aesthetic-usability | New CC0 set cut from tall originals; no Milli file; repeats rotate through different pictures |
| 2 | Home shows the same picture three or four times: category tile, new arrivals, on sale and "About" | Recognition, whitespace rhythm | A home "picture ledger": each section takes pictures the sections above have not used |
| 3 | The announcement cannot be paused on a phone (pause button hidden), yet it moves | WCAG 2.2.2 | Phones get the pause button; chevrons stay from tablet up |
| 4 | Product title uses the page-title size: a long name takes eleven lines and pushes the price off screen | Hierarchy | Its own smaller product-title step |
| 5 | Product page asks for four things at once: Add to cart, a heavy WhatsApp button, favourites, "Be the first to review" | One primary action, Hick | WhatsApp and Save become one quiet row; one review action per state |
| 6 | Sold out still shows a live quantity stepper and a pink "button" that looks pressable | Error prevention | Stepper hidden, neutral disabled state, "Ask when it is back" on WhatsApp |
| 7 | Disabled buttons everywhere are tinted pink | Visibility of status | One neutral disabled style |
| 8 | Fold rows use a plus that turns into an X: it reads as "remove" | Jakob | Chevron that turns |
| 9 | Dark mode: big pale blocks glare | Comfort, premium feel | Deep blocks with light text in dark, for the default and all seven accents |
| 10 | Product facts are a cramped 2x2 with icons floating beside three-line text | Proximity | One list, icons at the top line, cash on delivery first |
| 11 | Outlined buttons are 2px ink and compete with the pink primary | Hierarchy | 1px edge |
| 12 | Product page at 768: small picture column with a large empty area under it | Rhythm | Picture column wider and stays in view while the details scroll |
| 13 | Phone quick view: Add to cart falls below the fold of the sheet | Fitts, thumb zone | Buy row pinned to the bottom of the sheet |
| 14 | Empty, error and not-found states use the grey-circle-icon template | Distinctiveness | The icon sits on a dyed tile |
| 15 | Track, review and order look-up are a lone card in white | Generic | On wide screens a dyed panel explains, the form sits beside it |
| 16 | Phone home: two rows of tall category tiles before any product | Content first | Shorter tiles on phones |
| 17 | Phone listing header: breadcrumb, tall banner, then filters | Density | Compact banner on phones |
| 18 | Urdu product names jump to the right edge of a left-aligned card | Consistency | Shaped right-to-left, aligned with the card |
| 19 | The toast is a pink bar the same colour as the primary button | Consistency | Ink toast, clear of the sticky bar |
| 20 | Footer never says how to pay | Trust (Pakistan) | One facts line: cash on delivery, delivery time, free-delivery amount |
| 21 | Stray size literals in components; a hero entrance longer than 300 ms; image height attribute not 3:4 | Consistency, motion, no layout shift | Named tokens; 300 ms; correct intrinsic size |

## What was done

Findings 1 to 21 are fixed as the "Fix" column says. Found while fixing, and fixed too:

| # | Finding | Fix |
| --- | --- | --- |
| 22 | The product page's main picture faded to nothing on every thumbnail click (and washed out in captures) | Instant swap |
| 23 | The footer wrote "rs 5,000" | Only the first letter is lowered |
| 24 | After sending a review, the same words and stars stayed for the next product | Form clears, a toast says it is published |
| 25 | A headshot and a holiday-decoration shot stood in for a garment and a dupatta | Removed |
| 26 | The spotlight cropped a tall picture to a face | Narrower, square picture column |
| 27 | The mega menu repeated a product name | Three different names |
| 28 | Short footer links and the cart line title were under 44px | Fixed |
| 29 | The new footer facts repeated the home page's service band right above them | Left off the footer on home |

Partly: 1 (pictures). No free source reachable from here has a usable photo of a man's kurta, a stitched lawn suit, a worn shawl, a Peshawari chappal,
a bridal lehenga or a truck-art tray; [ASSETS.md](ASSETS.md) lists what to supply and where. Clothing is shown mostly as cloth.

## Design system (one set, in `themes/rang/src/styles/`)

| Group | Tokens |
| --- | --- |
| Surfaces | `--background` (0), `--surface` (1), `--muted` (2: wells, disabled), `--card`, `--popover`, `--media` (behind pictures) |
| Text | `--foreground`, `--subtle`, `--muted-foreground`; on pictures `--on-media` |
| Lines | `--border` (decorative), `--input` (control edge, 3:1), `--ring` (focus) |
| Action and blocks | `--primary`; `--block-1` offers and sale badge, `--block-2` service and banners, `--block-3` the accent, `--block-4` footer and reviews, each with its `-foreground` |
| State | `--success`, `--warning`, `--destructive`, `--sale`, `--star` |
| Type (size / line / weight) | display 38-68/1.02/800, h1 32-48/1.05/800, h2 26-36/1.1/800, h3 18-26/1.18/800, product 24-36/1.14/700, h4 17/1.4/700, body 15/1.6, reading 17/1.75, small 14/1.5, caption 13/1.4, price 16/700, price-lg 28/800, button 15/700, logo, count, numeral |
| Space | Tailwind's 4px scale, used in 4/8 steps; section rhythm `r-section` 40 / 56 / 72 |
| Radius | xs 5 (checkbox), field 12, soft 14 (pictures), panel 20 (blocks), full (buttons, pills) |
| Elevation | `--shadow-sm` chips, `--shadow-md` menus and floating, `--shadow-lg` drawers, sticky bar, toast |
| Motion | fast 150, base 200, slow 280 ms; ease-out `cubic-bezier(0.22, 1, 0.36, 1)`; one entrance (hero block, 300 ms); all instant with reduced motion |
| Layers | raised 1, sticky 25, header 30, overlay 50, popover 60, toast 70 |
| Widths | page 1440, reading 680, form 560 |

Dark mode: block 1 stays warm but dimmer; blocks 2, 3 and 4 are deep with light words, for the default and every accent ([accents.json](accents.json)).
Fonts: Figtree and Bricolage Grotesque are variable files served by next/font from the app itself (one file per subset covers every weight used); Noto
Naskh Arabic and Noto Nastaliq Urdu load only when Urdu letters are on the page.

## Checked

- Contrast: the theme token checker finds no problems for either mode or any accent; lowest block text 4.96 (light) and 6.16 (dark); status, muted, field
  edge and focus ring pairs pass. Rendered audit of 12 pages at 375 (light) and 768 (dark): no weak text, one h1 a page, no unnamed control, no sideways
  scroll.
- Keyboard: skip link first; cart, search and phone menu trap focus, close on Escape and give focus back; filter drawer likewise.
- Fonts: every glyph is drawn by a web font, none by an installed one. Reduced motion: no video, no rotation. No hydration warnings at 375, 768 or 1280.
- Isolation: Rang, Milli and Stiletto previews each load only their own CSS rules, theme files and fonts.

## Where the principles show

| Principle | Where |
| --- | --- |
| Fitts, thumb zone | 44px targets; sticky add to cart; quick view's buy row pinned to the sheet's foot; phone pause button |
| Hick, progressive disclosure | One primary per view; WhatsApp and Save as one quiet row; filters in a drawer; fold rows; menu opens in place |
| Jakob | Centred logo, drawer cart, filter drawer, chevron folds, undo after remove |
| Visibility of status, feedback | Free-delivery bar, checkout step ticks, toasts, "Sold out" state, form clears after sending |
| Error prevention and recovery | No stepper when sold out, "Ask when it is back", inline field errors with focus, retry on failures |
| Recognition over recall | Recent searches, recently viewed, chosen options on the sticky bar, category colours repeat |
| Consistency | One disabled style, one outline, one fold icon, one toast; picture ledger on the home page |
| Proximity, rhythm, F-pattern | Facts as one list; look-up panel beside its form; name, price, rating left aligned on every card, Urdu included |
| Pakistan | `Money.formatted` only; cash on delivery in the announcement, product facts, cart, checkout and footer; `dir="auto"` everywhere a person types |
