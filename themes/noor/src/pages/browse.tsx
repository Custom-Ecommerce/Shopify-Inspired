"use client";

import { Search as SearchIcon, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MAX_SEARCH_LENGTH, newArrivals, onSaleProducts, storePaths, unseenProducts, type CatalogPageProps, type CollectionPageProps, type CollectionsPageProps, type HomePageProps, type SearchPageProps } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { Hero } from "../components/hero";
import { Journal } from "../components/home/journal";
import { Quotes } from "../components/home/quotes";
import { CollectionPanels, Mosaic, ShopTheSet, Spotlight, spotlightOf, Statement, VisitCard } from "../components/home/sections";
import { countOf, Panel } from "../components/panel";
import { ProductBrowser } from "../components/product-browser";
import { ProductRow, ProductStrip } from "../components/product-card";
import { Breadcrumbs, ContinueShopping, Notice, PageHead, SectionHead } from "../components/states";
import { useNoor } from "../components/store-context";
import { TrustCues, useTrustCues } from "../components/trust";
import { srcSetOf } from "../lib/assets";
import { pictureLedger } from "../lib/pictures";
import { Button } from "../ui/button";

const ROW = 8;

/** The products not already on show, by picture or by name: not in `above`, and once among themselves. A product with no picture always stays. */
function distinctPictures<T extends { title: string; image: { url: string } | null }>(products: readonly T[], above: readonly T[] = []): T[] {
  const marks = (product: T): string[] => [product.title, ...(product.image ? [product.image.url] : [])];
  const seen = new Set(above.flatMap(marks));
  return products.filter((product) => {
    if (!product.image) return true;
    if (marks(product).some((mark) => seen.has(mark))) return false;
    for (const mark of marks(product)) seen.add(mark);
    return true;
  });
}

/*
 * The home page in Prestige's order: hero, the house's words, the picture mosaic, collection panels, new in, one collection large, the set, sale, journal,
 * a buyer's words, visit, what the store promises. Every part hides when the store has nothing for it (docs/themes/noor/HOME_SECTIONS_DATA_MAP.md).
 */
export function HomePage({ featured, picks = [], categories = [], products = [], articles = [] }: HomePageProps) {
  const { store, helpLinks } = useNoor();
  const config = store?.themeConfig;
  const catalogue = products.length > 0 ? products : featured;
  const showFeatured = config?.showFeatured !== false;
  const showCategories = config?.showCategories !== false;
  const arrivals = newArrivals(catalogue, ROW);
  // A picture appears once in the mosaic, even when two products share it.
  const mosaic = distinctPictures(catalogue.filter((product) => product.image)).slice(0, 8);
  const shown = mosaic.length >= 4 ? mosaic.slice(0, mosaic.length >= 8 ? 8 : 4) : [];
  const inMosaic = new Set(shown.map((product) => product.id));
  // "New in" and "On sale" show what the mosaic has not, when that still makes a row.
  const fresh = distinctPictures(catalogue, shown);
  const beyond = newArrivals(fresh.filter((product) => !inMosaic.has(product.id)), ROW);
  const row = beyond.length >= 4 ? beyond : unseenProducts(arrivals).length > 0 ? unseenProducts(arrivals) : arrivals;
  const taken = new Set([...inMosaic, ...row.map((product) => product.id)]);
  // A small shop may have nothing on sale that is not named above; the row then only avoids repeating itself.
  const reduced = onSaleProducts(catalogue.filter((product) => !taken.has(product.id)), catalogue.length);
  const apart = distinctPictures(reduced, [...shown, ...row]);
  const sale = showFeatured ? (apart.length >= 2 ? apart : distinctPictures(reduced)).slice(0, ROW) : [];
  const facts = useTrustCues(store, { links: helpLinks }).slice(0, 4);

  // Pictures in page order: the mosaic and the rows keep their products' own; every later section takes one nobody has shown.
  // S11-B9d1: the products the seller marked to feature; their pictures count as shown.
  const featuredPicks = showFeatured ? picks : [];
  const ledger = pictureLedger(catalogue, [...mosaic, ...row, ...featuredPicks]);
  const panels = categories.slice(0, 4).map((category) => ledger.category(category));
  const spotlight = spotlightOf(categories);
  const spot = spotlight ? ledger.category(spotlight) : null;
  const inset = spotlight ? ledger.another(spotlight) : null;
  const heldBy = (id: string) => catalogue.filter((product) => (product.categories ?? []).some((entry) => entry.id === id));
  // The set shows a collection the panels above do not, when there is one with enough pieces.
  const canSet = (category: (typeof categories)[number]) => category.id !== spotlight?.id && heldBy(category.id).length >= 2;
  const setCategory = categories.slice(4).find(canSet) ?? categories.find(canSet);
  const set = setCategory ? ledger.category(setCategory) : null;
  const about = helpLinks.find((link) => /about/i.test(link.href)) ?? helpLinks.find((link) => /contact/i.test(link.href));
  const heroUsesBanner = !config?.heroImageUrl && Boolean(store?.bannerUrl);
  // The seller's About picture closes the page; else the banner the hero is not showing; else a picture nobody has seen.
  const visitPicture = store?.about?.imageUrl && config?.showAbout !== false ? { url: store.about.imageUrl, alt: "" } : store?.bannerUrl && !heroUsesBanner ? { url: store.bannerUrl, alt: "" } : ledger.spare();

  return (
    <>
      <Hero />
      {store ? <Statement store={store} about={about} /> : null}
      <Mosaic products={mosaic} />
      {showCategories ? <CollectionPanels categories={panels} /> : null}
      {arrivals.length === 0 ? (
        <Notice title="Pieces are coming soon" action={<Button asChild variant="outline"><Link href={storePaths.page("contact")}>Contact the store</Link></Button>}>
          This shop is still setting out its first pieces.
        </Notice>
      ) : (
        <section aria-label="New in" className="n-wrap n-section">
          <SectionHead title="New in" href={storePaths.catalog} />
          <ProductStrip label="New in" products={row} />
        </section>
      )}
      {featuredPicks.length > 0 ? (
        <section aria-label="Featured" className="n-wrap n-section">
          <SectionHead title="Featured" href={storePaths.catalog} />
          <ProductStrip label="Featured" products={featuredPicks} />
        </section>
      ) : null}
      {showCategories && spot ? <Spotlight category={spot} inset={inset} /> : null}
      {showFeatured && set?.image ? <ShopTheSet category={set} picture={set.image} products={heldBy(set.id)} /> : null}
      {sale.length >= 2 ? (
        <section aria-label="On sale" className="n-wrap n-section">
          <SectionHead title="On sale" href={storePaths.catalog + "?sale=1"} />
          <ProductStrip label="On sale" products={sale} />
        </section>
      ) : null}
      {config?.showBlog !== false ? <Journal articles={articles} /> : null}
      {config?.showReviews !== false ? <Quotes products={catalogue} /> : null}
      <VisitCard store={store} picture={visitPicture} />
      {facts.length > 0 ? (
        <section aria-label="Shopping with us" className="n-wrap n-section">
          <TrustCues cues={facts} layout="service" className="border-y border-border" />
        </section>
      ) : null}
      <div className="h-16 md:h-24" />
    </>
  );
}

export function CatalogPage({ data }: CatalogPageProps) {
  const { categories } = useNoor();
  // The grid's wide panel leads to the category with the most pieces.
  const promo = [...categories].filter((category) => category.image).sort((a, b) => b.productCount - a.productCount)[0];
  return (
    <div className="n-wrap n-tail">
      {/* The count stands in the bar below, once. */}
      <PageHead title="All products" />
      {data.status === "unavailable" ? (
        <Notice role="alert" title="We could not load the products" action={<Button onClick={() => window.location.reload()}>Try again</Button>}>
          Check your connection and try again.
        </Notice>
      ) : data.products.length === 0 ? (
        <Notice title="No products yet">New pieces will appear here.</Notice>
      ) : (
        <ProductBrowser products={data.products} promo={promo} />
      )}
    </div>
  );
}

export function SearchPage({ query, results }: SearchPageProps) {
  const router = useRouter();
  const { products, categories } = useNoor();
  const recent = useRecentSearches();
  const [value, setValue] = useState(query);
  useEffect(() => setValue(query), [query]);

  const panels = categories.length > 0 ? (
    <ul className="grid grid-cols-2 gap-2 pt-10 md:grid-cols-4 xl:gap-3">
      {categories.slice(0, 4).map((category) => (
        <li key={category.id} className="min-w-0">
          <Panel href={category.href} image={category.image} title={category.name} sizes="(min-width: 768px) 25vw, 50vw" />
        </li>
      ))}
    </ul>
  ) : null;
  const popular = [...products].sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0)).slice(0, 4);

  return (
    <div className="n-wrap n-tail">
      <PageHead title={query ? "Results for \"" + query + "\"" : "Search"} />
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const term = value.trim();
          if (term) recent.add(term);
          router.push(storePaths.searchFor(term));
        }}
        className="mx-auto mb-8 flex w-full max-w-form gap-3"
      >
        <label className="flex h-control min-w-0 flex-1 items-center gap-3 border-b border-foreground">
          <SearchIcon aria-hidden className="size-5 shrink-0" />
          <span className="sr-only">Search products</span>
          <input type="search" value={value} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setValue(event.target.value)} dir="auto" placeholder="Search for..." className="h-full min-w-0 flex-1 bg-transparent text-field outline-none focus-visible:outline-2 [&::-webkit-search-cancel-button]:hidden" />
          {value ? (
            <button type="button" aria-label="Clear search" onClick={() => setValue("")} className="inline-flex size-11 items-center justify-center">
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </label>
        <Button type="submit">Search</Button>
      </form>

      {!query ? (
        <>
          {recent.terms.length > 0 ? (
            <ul aria-label="Recent searches" className="flex flex-wrap justify-center gap-2">
              {recent.terms.map((term) => (
                <li key={term}>
                  <Link href={storePaths.searchFor(term)} className="inline-flex min-h-11 items-center border border-border px-4 text-small hover:border-foreground">
                    <span dir="auto">{term}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          {panels}
        </>
      ) : results.length === 0 ? (
        <>
          <Notice role="status" title={"Nothing found for \"" + query + "\""} action={<ContinueShopping label="Shop all" variant="outline" />}>
            Check the spelling or try a shorter word.
          </Notice>
          {popular.length > 0 ? (
            <section aria-label="Popular picks" className="n-section">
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
    <div className="n-wrap n-tail">
      <PageHead title="Collections" crumbs={[{ label: "Collections" }]} />
      {categories.length === 0 ? (
        <Notice title="No collections yet" action={<ContinueShopping label="Shop all" />}>
          All the products are in one place for now.
        </Notice>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 xl:gap-3">
          {categories.map((category, index) => (
            <li key={category.id} className="min-w-0">
              <Panel href={category.href} image={category.image} title={category.name} note={countOf(category.productCount)} eager={index < 3} sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CollectionPage({ category, products }: CollectionPageProps) {
  const { categories } = useNoor();
  const others = categories.filter((entry) => entry.id !== category.id && entry.image).slice(0, 3);
  // A second picture from the collection, so a wide window shows two side by side instead of stretching one.
  const second = products.find((product) => product.image && product.image.url !== category.image?.url)?.image ?? null;
  const words = (
    <>
      <h1 dir="auto" className="text-h1 break-words">
        {category.name}
      </h1>
      {category.description ? (
        <p dir="auto" className="line-clamp-4 max-w-md text-small">
          {category.description}
        </p>
      ) : null}
    </>
  );
  return (
    <div>
      {category.image ? (
        // The picture banner under the clear header, words low on the left.
        <header data-noor-bleed className="relative flex h-[60svh] max-h-[36rem] min-h-[24rem] flex-col justify-end overflow-hidden bg-media">
          <div className="absolute inset-0 flex">
            <img src={category.image.url} srcSet={srcSetOf(category.image.url)} sizes="(min-width: 768px) 50vw, 100vw" alt="" fetchPriority="high" width={800} height={1000} className="h-full min-w-0 flex-1 object-cover n-focus-top" />
            {second ? <img src={second.url} srcSet={srcSetOf(second.url)} sizes="50vw" alt="" width={800} height={1000} className="h-full min-w-0 flex-1 object-cover n-focus-top max-md:hidden" /> : null}
          </div>
          <span aria-hidden className="absolute inset-x-0 top-0 h-32 n-scrim-top" />
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-64 n-scrim-bottom" />
          <div className="n-wrap relative flex flex-col items-start gap-3 pb-8 text-on-media md:pb-12">{words}</div>
        </header>
      ) : (
        <header className="n-wrap flex flex-col items-center gap-3 py-12 text-center md:py-20">{words}</header>
      )}
      <div className="n-wrap">
        <Breadcrumbs items={[{ label: "Collections", href: storePaths.collections }, { label: category.name }]} className="py-2" />
        {products.length === 0 ? (
          <Notice title="Nothing here yet" action={<ContinueShopping label="Shop all" />}>
            This collection has no products at the moment.
          </Notice>
        ) : (
          <ProductBrowser products={products} hideCategories />
        )}
        {others.length > 0 ? (
          <section aria-label="More collections" className="n-section">
            <SectionHead title="Collections" href={storePaths.collections} />
            <ul className="grid gap-2 md:grid-cols-3 md:items-center xl:gap-3">
              {others.map((entry, index) => (
                <li key={entry.id} className="min-w-0">
                  {/* The middle one of three stands taller. */}
                  <Panel href={entry.href} image={entry.image} title={entry.name} ratio={others.length === 3 && index === 1 ? "aspect-[4/5] md:aspect-[2/3]" : "aspect-[4/5]"} sizes="(min-width: 768px) 33vw, 100vw" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <div className="h-16 md:h-24" />
    </div>
  );
}
