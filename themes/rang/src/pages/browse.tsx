"use client";

import { Search as SearchIcon, SearchX, Store, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { biggestDiscount, freeDeliveryProgress, MAX_SEARCH_LENGTH, newArrivals, onSaleProducts, storePaths, type CatalogPageProps, type CollectionPageProps, type CollectionsPageProps, type HomePageProps, type SearchPageProps } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { Hero } from "../components/hero";
import { CategoryRow, countOf, MoreCategories, OfferBlocks, Spotlight, spotlightOf } from "../components/home/blocks";
import { Journal } from "../components/home/journal";
import { ReviewsStrip } from "../components/home/reviews-strip";
import { Story as StorySection } from "../components/home/story";
import { ProductBrowser } from "../components/product-browser";
import { ProductRow, ProductStrip } from "../components/product-card";
import { Breadcrumbs, ContinueShopping, Notice, PageHead, SectionHead, type Crumb } from "../components/states";
import { useRang } from "../components/store-context";
import { blockTone, Tile } from "../components/tile";
import { TrustCues, useTrustCues } from "../components/trust";
import { cn } from "../lib/cn";
import { pictureLedger } from "../lib/pictures";
import { Button } from "../ui/button";

const ROW = 10;

/*
 * The home page in Impulse's order: hero, categories, new, offers, on sale, one category large, buyers' words, the shop, more categories, journal, what the
 * store promises. Every part hides when the store has nothing for it (docs/themes/rang/HOME_SECTIONS_DATA_MAP.md).
 */
export function HomePage({ featured, picks = [], categories = [], products = [], articles = [] }: HomePageProps) {
  const { store, helpLinks } = useRang();
  const config = store?.themeConfig;
  const catalogue = products.length > 0 ? products : featured;
  const arrivals = newArrivals(catalogue, ROW);
  const showFeatured = config?.showFeatured !== false;
  const showCategories = config?.showCategories !== false;
  // The hero's chips are the newest pictured three: where they show (wide screens), the row below starts after them, if it stays a full row.
  const chips = arrivals.filter((product) => product.image).slice(0, 3);
  const inHero = chips.length === 3 && arrivals.length >= 8 ? chips.map((product) => product.id) : [];
  // Nothing is shown twice: the sale row takes what the row above and the offer block have not.
  const biggest = showFeatured ? biggestDiscount(catalogue) : null;
  const taken = new Set([...arrivals.map((product) => product.id), ...(biggest ? [biggest.id] : [])]);
  const sale = showFeatured ? onSaleProducts(catalogue.filter((product) => !taken.has(product.id)), ROW) : [];
  // A fact is said once on the page: when the free-delivery block shows, the service band leaves that one out.
  // A shop with nothing to buy yet makes no offers ("Start shopping" would lead to an empty page); the service band still says the facts.
  const stocked = (products.length > 0 ? products : featured).length > 0;
  const freeBlock = stocked && Boolean(freeDeliveryProgress(store?.freeDeliveryOver, 0));
  const facts = useTrustCues(store, { links: helpLinks })
    .filter((cue) => !(freeBlock && cue.id === "free"))
    .slice(0, 4);
  // Pictures in page order: the two rows keep their products' own; every later section takes one nobody has shown.
  // S11-B9d1: the products the seller marked to feature; their pictures count as shown.
  const featuredPicks = showFeatured ? picks : [];
  const ledger = pictureLedger(catalogue, [...arrivals, ...featuredPicks, ...sale]);
  const tiles = categories.slice(0, 4).map((category) => ledger.category(category));
  const spotlight = spotlightOf(categories);
  const spot = spotlight ? ledger.category(spotlight) : null;
  const pair = ledger.pair();
  const more = categories.slice(4, 10).map((category) => ledger.category(category));
  return (
    <>
      <Hero chips={chips} />
      {showCategories ? <CategoryRow categories={tiles} /> : null}
      {arrivals.length === 0 ? (
        <Notice icon={Store} title="Products are coming soon" action={<Button asChild variant="outline"><Link href={storePaths.page("contact")}>Contact the store</Link></Button>}>
          This shop is still filling its shelves.
        </Notice>
      ) : (
        <section aria-label="New arrivals" className="r-wrap r-section">
          <SectionHead title="New arrivals" href={storePaths.catalog} />
          <ProductStrip label="New arrivals" products={arrivals} hideOnWide={inHero} />
        </section>
      )}
      {featuredPicks.length > 0 ? (
        <section aria-label="Featured" className="r-wrap r-section">
          <SectionHead title="Featured" href={storePaths.catalog} />
          <ProductStrip label="Featured" products={featuredPicks} />
        </section>
      ) : null}
      {stocked ? <OfferBlocks discount={biggest} store={store} /> : null}
      {sale.length >= 2 ? (
        <section aria-label="On sale" className="r-wrap r-section">
          <SectionHead title="On sale" href={storePaths.catalog + "?sale=1"} />
          <ProductStrip label="On sale" products={sale} />
        </section>
      ) : null}
      {/* Shopping first (one category, then the rest), then proof, then the story. */}
      {showCategories && spot ? <Spotlight category={spot} /> : null}
      {showCategories ? <MoreCategories categories={more} /> : null}
      {config?.showReviews !== false ? <ReviewsStrip products={catalogue} /> : null}
      {store ? <StorySection store={store} products={pair} /> : null}
      {config?.showBlog !== false ? <Journal articles={articles} /> : null}
      <div className="r-section" />
      {facts.length > 0 ? (
        <section aria-label="Shopping with us" data-block="2" className="r-block-2">
          <div className="r-wrap py-10 lg:py-14">
            <TrustCues cues={facts} layout="service" />
          </div>
        </section>
      ) : null}
    </>
  );
}

/** A listing's banner on a block: the page's name, a line, and (for a category) its picture at one side. */
function Banner({ title, children, crumbs, image, tone }: { title: string; children?: ReactNode; crumbs: Crumb[]; image?: { url: string; alt: string } | null; tone: 1 | 2 | 3 | 4 }) {
  return (
    <div className="pb-5 md:pb-7">
      <Breadcrumbs items={crumbs} className="pb-2" />
      <header data-block={tone} className={cn("flex overflow-hidden rounded-panel", tone === 1 && "r-block-1", tone === 2 && "r-block-2", tone === 3 && "r-block-3", tone === 4 && "r-block-4")}>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-5 py-4 md:min-h-44 md:p-8">
          <h1 dir="auto" className="text-h1 break-words">
            {title}
          </h1>
          {children}
        </div>
        {image ? (
          // The picture takes the banner's height; it never makes the banner taller.
          <div className="relative hidden w-1/3 max-w-96 shrink-0 sm:block">
            <img src={image.url} alt="" width={600} height={600} className="absolute inset-0 size-full object-cover" />
          </div>
        ) : null}
      </header>
    </div>
  );
}

export function CatalogPage({ data }: CatalogPageProps) {
  const { store } = useRang();
  const count = data.status === "unavailable" ? 0 : data.products.length;
  const free = freeDeliveryProgress(store?.freeDeliveryOver, 0);
  return (
    <div className="r-wrap r-tail">
      <Banner title="All products" crumbs={[{ label: "All products" }]} tone={2}>
        {count > 0 ? <p className="text-small">{countOf(count)}{free ? ". Free delivery on orders over " + free.over.formatted : ""}</p> : null}
      </Banner>
      {data.status === "unavailable" ? (
        <Notice role="alert" icon={TriangleAlert} title="We could not load the products" action={<Button onClick={() => window.location.reload()}>Try again</Button>}>
          Check your connection and try again.
        </Notice>
      ) : data.products.length === 0 ? (
        <Notice icon={Store} title="No products yet">
          New things will appear here.
        </Notice>
      ) : (
        <ProductBrowser products={data.products} />
      )}
    </div>
  );
}

export function SearchPage({ query, results }: SearchPageProps) {
  const router = useRouter();
  const { products, categories } = useRang();
  const recent = useRecentSearches();
  const [value, setValue] = useState(query);
  useEffect(() => setValue(query), [query]);

  const categoryTiles = categories.length > 0 ? (
    <ul className="grid grid-cols-2 gap-2 pt-6 md:grid-cols-4 md:gap-4">
      {categories.slice(0, 4).map((category, index) => (
        <li key={category.id} className="min-w-0">
          <Tile href={category.href} image={category.image} title={category.name} tone={blockTone(index)} ratio="aspect-square" size="small" />
        </li>
      ))}
    </ul>
  ) : null;
  const popular = [...products].sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0)).slice(0, 4);

  return (
    <div className="r-wrap r-tail">
      <PageHead title={query ? "Results for \"" + query + "\"" : "Search"} center />
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const term = value.trim();
          if (term) recent.add(term);
          router.push(storePaths.searchFor(term));
        }}
        className="mx-auto mb-7 flex w-full max-w-form gap-2"
      >
        <label className="flex h-control min-w-0 flex-1 items-center gap-2 rounded-full border-2 border-foreground ps-4 pe-1">
          <SearchIcon aria-hidden className="size-5 shrink-0" />
          <span className="sr-only">Search products</span>
          <input type="search" value={value} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setValue(event.target.value)} dir="auto" placeholder="What are you looking for?" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden" />
          {value ? (
            <button type="button" aria-label="Clear search" onClick={() => setValue("")} className="inline-flex size-11 items-center justify-center rounded-full">
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </label>
        <Button type="submit" size="md" className="min-h-control">
          Search
        </Button>
      </form>

      {!query ? (
        <>
          {recent.terms.length > 0 ? (
            <ul aria-label="Recent searches" className="flex flex-wrap justify-center gap-2">
              {recent.terms.map((term) => (
                <li key={term}>
                  <Link href={storePaths.searchFor(term)} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-small font-semibold hover:border-foreground">
                    <span dir="auto">{term}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          {categoryTiles}
        </>
      ) : results.length === 0 ? (
        <>
          <Notice role="status" icon={SearchX} title={"Nothing found for \"" + query + "\""} action={<ContinueShopping label="Shop all" variant="outline" />}>
            Check the spelling or try a shorter word.
          </Notice>
          {popular.length > 0 ? (
            <section aria-label="Popular picks" className="r-section">
              <SectionHead title="Popular picks" href={storePaths.catalog} />
              <ProductRow products={popular} />
            </section>
          ) : null}
        </>
      ) : (
        <ProductBrowser products={results} />
      )}
    </div>
  );
}

export function CollectionsPage({ categories }: CollectionsPageProps) {
  return (
    <div className="r-wrap r-tail">
      <PageHead title="Collections" crumbs={[{ label: "Collections" }]} />
      {categories.length === 0 ? (
        <Notice icon={Store} title="No collections yet" action={<ContinueShopping label="Shop all" />}>
          All the products are in one place for now.
        </Notice>
      ) : (
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-5">
          {categories.map((category, index) => (
            <li key={category.id} className="min-w-0">
              <Tile href={category.href} image={category.image} title={category.name} note={countOf(category.productCount)} tone={blockTone(index)} eager={index < 4} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CollectionPage({ category, products }: CollectionPageProps) {
  const { categories } = useRang();
  // The same colour this category has in the menu and in Collections.
  const at = categories.findIndex((entry) => entry.id === category.id);
  return (
    <div className="r-wrap r-tail">
      <Banner title={category.name} crumbs={[{ label: "Collections", href: storePaths.collections }, { label: category.name }]} image={category.image} tone={blockTone(Math.max(0, at))}>
        {category.description ? (
          <p dir="auto" className="line-clamp-3 max-w-xl">
            {category.description}
          </p>
        ) : null}
        <p className="text-small">{countOf(products.length)}</p>
      </Banner>
      {products.length === 0 ? (
        <Notice icon={Store} title="Nothing here yet" action={<ContinueShopping label="Shop all" />}>
          This collection has no products at the moment.
        </Notice>
      ) : (
        <ProductBrowser products={products} hideCategories />
      )}
    </div>
  );
}
