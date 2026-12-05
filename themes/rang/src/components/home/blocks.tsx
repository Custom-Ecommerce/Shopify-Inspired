import Link from "next/link";
import { freeDeliveryProgress, storePaths, type CategoryVM, type ProductCardVM, type StoreVM } from "@markaz/storefront-data";
import { cn } from "../../lib/cn";
import { Picture } from "../picture";
import { SectionHead } from "../states";
import { blockTone, Tile } from "../tile";

export const countOf = (count: number): string => count + (count === 1 ? " product" : " products");

/** A button in a block's two colours: turned inside out (the row's one filled action), or outlined for a second one. Keeps its contrast under every accent. */
const FILLED = { 1: "bg-block-1-foreground text-block-1", 2: "bg-block-2-foreground text-block-2", 3: "bg-block-3-foreground text-block-3", 4: "bg-block-4-foreground text-block-4" } as const;
function BlockLink({ href, tone, quiet = false, children }: { href: string; tone: 1 | 2 | 3 | 4; quiet?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-control items-center justify-center rounded-full px-6 text-button transition-opacity duration-(--duration-fast) hover:opacity-85", quiet ? "border border-current" : FILLED[tone])}>
      {children}
    </Link>
  );
}

/** "Shop by category": the first four, in the seller's order, on dyed feet. Hidden for a store with fewer than two. */
export function CategoryRow({ categories }: { categories: CategoryVM[] }) {
  if (categories.length < 2) return null;
  const shown = categories.slice(0, 4);
  return (
    <section aria-label="Shop by category" className="r-wrap r-section">
      <SectionHead title="Shop by category" href={storePaths.collections} />
      <ul className={cn("grid grid-cols-2 gap-2 md:gap-4 lg:gap-5", shown.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4", shown.length === 3 && "[&>li:last-child]:max-lg:col-span-2")}>
        {shown.map((category, index) => (
          <li key={category.id} className="min-w-0">
            <Tile href={category.href} image={category.image} title={category.name} note={countOf(category.productCount)} tone={blockTone(index)} ratio={shown.length === 3 && index === 2 ? "aspect-square lg:aspect-[3/4]" : "aspect-[4/5] md:aspect-[3/4]"} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/*
 * Impulse's two promo tiles, filled only from facts: the biggest real discount on something that can be bought now, and the store's free-delivery amount.
 * One fact takes the full width; none hides the row. Nothing here is written by hand.
 */
export function OfferBlocks({ discount, store }: { discount: ProductCardVM | null; store: StoreVM | null }) {
  const free = freeDeliveryProgress(store?.freeDeliveryOver, 0);
  if (!discount && !free) return null;
  const both = Boolean(discount && free);
  return (
    <section aria-label="Offers" className="r-wrap r-section">
      <div className={cn("grid gap-2 md:gap-4 lg:gap-5", both && "md:grid-cols-2")}>
        {discount ? (
          <div data-block="1" className="flex min-h-64 overflow-hidden rounded-panel r-block-1 md:min-h-80">
            <div className="flex min-w-0 flex-1 flex-col items-start justify-end gap-3 p-5 md:p-8">
              <h2 className="font-heading text-h1 text-balance">Up to {discount.discountPercent}% off</h2>
              <p dir="auto" className="line-clamp-2 text-small">
                {discount.title} and more on sale now.
              </p>
              <BlockLink href={storePaths.catalog + "?sale=1"} tone={1}>
                See the sale
              </BlockLink>
            </div>
            {discount.image ? (
              <Link href={storePaths.product(discount.slug)} aria-label={discount.title} className="relative w-2/5 shrink-0">
                <img src={discount.image.url} alt={discount.image.alt || discount.title} loading="lazy" width={600} height={800} className="absolute inset-0 size-full object-cover" />
              </Link>
            ) : null}
          </div>
        ) : null}
        {free ? (
          <div data-block="4" className="flex min-h-64 flex-col items-start justify-end gap-3 rounded-panel p-5 r-block-4 md:min-h-80 md:p-8">
            <h2 className="font-heading text-h1 text-balance">Free delivery</h2>
            <p className="text-h4 font-medium">On orders over {free.over.formatted}</p>
            {/* The delivery time is the service band's to say. Beside the sale, this is the second action: outlined. */}
            <BlockLink href={storePaths.catalog} tone={4} quiet={Boolean(discount)}>
              Start shopping
            </BlockLink>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** The category that gets a whole row: the one with the most products that has a picture. */
export const spotlightOf = (categories: CategoryVM[]): CategoryVM | null =>
  categories.filter((category) => category.image && category.productCount > 0).reduce<CategoryVM | null>((best, category) => (!best || category.productCount > best.productCount ? category : best), null);

/** One category given a whole row: its picture on one half, its name and the seller's own words on the other. */
export function Spotlight({ category }: { category: CategoryVM }) {
  if (!category.image) return null;
  return (
    <section aria-label={category.name} className="r-wrap r-section">
      {/* Our pictures are tall: a narrower picture column keeps most of one in view. */}
      <div className="grid overflow-hidden rounded-panel md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Picture image={category.image} label={category.name} ratio="aspect-square md:aspect-[5/4]" className="rounded-none" sizes="(min-width: 768px) 40vw, 100vw" />
        <div data-block="2" className="flex min-w-0 flex-col items-start justify-center gap-4 p-6 r-block-2 md:p-10 lg:p-14">
          <h2 dir="auto" className="font-heading text-h1 text-balance break-words">
            {category.name}
          </h2>
          {category.description ? (
            <p dir="auto" className="line-clamp-4 max-w-md">
              {category.description}
            </p>
          ) : null}
          <BlockLink href={category.href} tone={2}>
            Shop {category.name}
          </BlockLink>
        </div>
      </div>
    </section>
  );
}

/** The categories after the first four: four small tiles and two large, Impulse's picture grid. Fewer than six lay out as equal tiles. */
export function MoreCategories({ categories: rest }: { categories: CategoryVM[] }) {
  if (rest.length < 2) return null;
  const mosaic = rest.length === 6;
  return (
    <section aria-label="More categories" className="r-wrap r-section">
      <SectionHead title="More to explore" href={storePaths.collections} />
      <ul className={cn("grid grid-cols-2 gap-2 md:gap-4 lg:gap-5", rest.length === 2 ? "lg:grid-cols-2" : rest.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4", rest.length === 3 && "max-lg:[&>li:last-child]:col-span-2")}>
        {rest.map((category, index) => (
          <li key={category.id} className={cn("min-w-0", mosaic && index >= 4 && "lg:col-span-2")}>
            <Tile href={category.href} image={category.image} title={category.name} tone={blockTone(index)} ratio={(mosaic && index >= 4) || rest.length === 2 ? "aspect-[3/4] lg:aspect-[16/10]" : "aspect-[3/4]"} sizes={(mosaic && index >= 4) || rest.length === 2 ? "50vw" : undefined} />
          </li>
        ))}
      </ul>
    </section>
  );
}
