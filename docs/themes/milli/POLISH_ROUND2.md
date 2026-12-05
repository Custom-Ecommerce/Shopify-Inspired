# Milli polish, round 2: self-critique (S11-B6c)

Written from fresh screenshots of every lab page at 1280, 768 and 375, light and dark, and of the open states (menus, drawer, quick view, forms), before any
change in this batch. Ranked: 1 is worst. What was done about each is at the end.

## Broken or untrue

1. **Breadcrumbs overlap** on a long product name at 375: the crumbs print over each other and cannot be read.
2. **The trust strip invents a fact.** "Across Pakistan" under the delivery time, and "The store replies to your questions" under WhatsApp. No setting says
   either. A theme may only repeat what the store set.
3. **The default hero is bridal wear.** A shop selling ghee or pottery looks wrong before it has added a banner.

## Weak design

4. **The home page tells no story.** Hero, one grid, three equal tiles, footer. Nothing about the shop, its buyers or how to reach it. It reads as a template.
5. **The featured row repeats itself** (the same names and shoes side by side) and is not labelled by anything a shopper understands.
6. **Category tiles are three equal boxes**; nothing says where to start; the seller's category descriptions are not used.
7. **Product cards have ragged price lines:** the rating sits between name and price, so a card without reviews lifts its price out of line with its neighbours.
8. **The free-delivery bar reads as a dashed divider.** Track and fill are both dashes; progress is hard to see.
9. **Cart drawer: dead middle, heavy bottom.** One item leaves a blank column; totals, notes and two buttons crowd the foot and squeeze items on small phones.
10. **Footer is long and repeats itself:** cash on delivery and delivery time again, tiny columns on desktop, about two phone screens of links.
11. **Product page trust box is tall** and pushes Details down; on lab data it also repeats the seller's own highlights.
12. **Colour swatches are unreadable:** a whole garment shrunk into 56px shows faces, not colour.
13. **A product with no picture fills the whole phone screen with grey.**
14. **Mega menu is hollow:** a short list, two tiles, a wide empty middle.
15. **About and other content pages end after two lines** with nothing to do next.
16. **Journal entries without covers look unfinished**, and the lab never showed the with-cover layout.

## Demo content

17. The bridal lehenga's other views are a different, teal outfit.
18. The demo mapping gave "Himalayan Pink Salt" photos of white salt.

## What was done

| # | Done |
| --- | --- |
| 1 | Only the last crumb gives way; long crumbs are cut with an ellipsis. Checked on the long-name product at 375. |
| 2 | Cues now say only what is stored: "Delivery time: …", "WhatsApp: Message the store". A returns cue appears only with a returns page. |
| 3 | Replaced with hands wrapping a plain box (ASSETS.md). |
| 4, 5 | Home now: hero, cues, New arrivals, categories, Customer favourites, About, buyers' words, journal, Visit. |
| 6 | First category is the large tile and shows its description. |
| 7 | Price sits under the name; the rating follows. |
| 8 | Solid track and fill, with the stitch sewn on the filled part only. |
| 9 | Up to three suggestions fill a short cart; tighter totals and one-line COD note. |
| 10 | Lists fold on a phone; repeated delivery lines removed; contact not repeated under the Visit band; links 44px. |
| 11 | Two-across compact block. |
| 12 | Swatches zoom into the cloth. |
| 13 | A short block instead of a full screen. |
| 14 | Three wider tiles. |
| 15 | The About page ends with the Visit band. Other content pages are unchanged. |
| 16 | Lab fixtures give the three posts local covers; the no-cover layout stays for live posts without one. |
| 17 | The sold-out lehenga shows one outfit. |
| 18 | Mapped to real pink salt photos. The lab's seeded catalogue turns out to hold no pink salt product, so nothing ever showed it. |
| 19 | Found in the closing screenshots: a product that ships free said "Free delivery" twice. It now shows its own cue only. |

## Kept (looks right)

Type pair and hierarchy; neutral palette in both modes; picture-first grids; checkout steps; empty and error states; focus and keyboard behaviour; no
horizontal overflow (two warnings in this capture were pages caught while the dev server was restarting; re-measured at 0).
