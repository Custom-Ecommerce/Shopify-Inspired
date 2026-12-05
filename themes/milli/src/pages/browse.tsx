"use client";

import { Search as SearchIcon, SearchX, Store, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MAX_SEARCH_LENGTH, storePaths, type CatalogPageProps, type CategoryVM, type CollectionPageProps, type CollectionsPageProps, type HomePageProps, type SearchPageProps, customerFavourites, newArrivals, unseenProducts } from "@markaz/storefront-data";
import { useRecentSearches } from "@markaz/storefront-data/client";
import { Hero } from "../components/hero";
import { CategoryShowcase } from "../components/home/category-showcase";
import { Journal } from "../components/home/journal";
import { ReviewsStrip } from "../components/home/reviews-strip";
import { Story as StorySection } from "../components/home/story";
import { Picture } from "../components/picture";
import { ProductBrowser } from "../components/product-browser";
import { ProductRow } from "../components/product-card";
import { ContinueShopping, Notice, PageHead, SectionHead } from "../components/states";
import { useMilli } from "../components/store-context";
import { TrustCues, useTrustCues } from "../components/trust";
import { VisitBand } from "../components/visit-band";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";

const countOf = (count: number): string => count + (count === 1 ? " product" : " products");

/** The collections page: large picture tiles with the name and count on them. 2 across on a phone, 3 above. */
function CategoryTiles({ categories }: { categories: CategoryVM[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-5">
      {categories.map((category, index) => (
        // On a phone an odd last tile takes the whole row, so no gap is left beside it.
        <li key={category.id} className={cn("min-w-0", categories.length % 2 === 1 && index === categories.length - 1 && "max-md:col-span-2")}>
          <Link href={category.href} className="group relative block overflow-hidden">
            <Picture
              image={category.image}
              label={category.name}
              sizes="(min-width: 768px) 33vw, 50vw"
              ratio={categories.length % 2 === 1 && index === categories.length - 1 ? "aspect-square md:aspect-[4/5]" : "aspect-[4/5]"}
              imgClassName="transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.04]"
            />
            <span className={cn("absolute inset-x-0 bottom-0 flex flex-col p-3 md:p-5", category.image ? "bg-linear-to-t from-media-scrim to-transparent pt-16 text-on-media" : "bg-background/90 text-foreground")}>
              <h2 dir="auto" className="text-h3 md:text-h2">
                {category.name}
              </h2>
              <span className="text-caption md:text-small">{countOf(category.productCount)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/*
 * The home page tells the shop in order: what it is (hero), why it is safe to buy (cues), what is new, where to look, what buyers like, who the shop is,
 * what buyers say, what it writes, and how to reach it. Every part hides when the store has nothing for it.
 */
export function HomePage({ featured, picks = [], categories = [], products = [], articles = [] }: HomePageProps) {
  const { store, helpLinks } = useMilli();
  const config = store?.themeConfig;
  const catalogue = products.length > 0 ? products : featured;
  const arrivals = newArrivals(catalogue);
  const favourites = config?.showFeatured !== false ? customerFavourites(catalogue) : [];
  const cues = useTrustCues(store, { links: helpLinks });
  return (
    <>
      <Hero />
      {cues.length > 0 ? (
        <div className="border-b border-border">
          <TrustCues cues={cues} layout="band" />
        </div>
      ) : null}
      {arrivals.length === 0 ? (
        <Notice icon={Store} title="Products are coming soon" action={<Button asChild variant="outline"><Link href={storePaths.page("contact")}>Contact the store</Link></Button>}>
          This shop is still filling its shelves.
        </Notice>
      ) : (
        <section aria-label="New arrivals" className="m-wrap m-section">
          <SectionHead title="New arrivals" href={storePaths.catalog} />
          {/* A phone shows the newest four: the page stays short, and "View all" has the rest. */}
          <ProductRow products={arrivals} className="max-md:[&>li:nth-child(n+5)]:hidden" />
        </section>
      )}
      {/* S11-B9d1: the products the seller marked to feature. */}
      {config?.showFeatured !== false && picks.length > 0 ? (
        <section aria-label="Featured" className="m-wrap m-section">
          <SectionHead title="Featured" href={storePaths.catalog} />
          <ProductRow products={picks} />
        </section>
      ) : null}
      {config?.showCategories !== false ? <CategoryShowcase categories={categories} /> : null}
      {favourites.length > 0 ? (
        <section aria-label="Customer favourites" className="m-wrap m-section">
          <SectionHead title="Customer favourites" note="Best rated by buyers" href={storePaths.catalog} />
          <ProductRow products={favourites} />
        </section>
      ) : null}
      {store ? <StorySection store={store} products={unseenProducts(catalogue)} /> : null}
      {config?.showReviews !== false ? <ReviewsStrip products={catalogue} /> : null}
      {config?.showBlog !== false ? <Journal articles={articles} /> : null}
      <VisitBand store={store} />
      <div className="m-tail" />
    </>
  );
}

export function CatalogPage({ data }: CatalogPageProps) {
  const count = data.status === "unavailable" ? 0 : data.products.length;
  return (
    <div className="m-wrap m-tail">
      <PageHead title="Products" crumbs={[{ label: "Products" }]} note={count > 0 ? countOf(count) : undefined} />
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
  const { products, categories } = useMilli();
  const recent = useRecentSearches();
  const [value, setValue] = useState(query);
  useEffect(() => setValue(query), [query]);

  const categoryChips = (
    <ul className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <li key={category.id}>
          <Link href={category.href} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-small font-semibold hover:border-foreground">
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="m-wrap m-tail">
      <PageHead title={query ? "Search results" : "Search"} crumbs={[{ label: "Search" }]} note={query && results.length > 0 ? <span dir="auto">{countOf(results.length) + " for \"" + query + "\""}</span> : undefined} />
      <form
        role="search"
        action={storePaths.search}
        onSubmit={(event) => {
          event.preventDefault();
          const term = value.trim();
          if (term) recent.add(term);
          router.push(term ? storePaths.searchFor(term) : storePaths.search);
        }}
        className="mb-6 flex max-w-2xl gap-2"
      >
        <span className="flex h-13 min-w-0 flex-1 items-center gap-3 rounded-field border border-input ps-4 pe-1 focus-within:border-ring focus-within:outline-2 focus-within:outline-ring">
          <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input name="q" type="search" aria-label="Search products" value={value} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setValue(event.target.value)} placeholder="Search products" dir="auto" className="h-full min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden" />
          {value ? (
            <button type="button" aria-label="Clear search" onClick={() => setValue("")} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-accent">
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </span>
        <Button type="submit">Search</Button>
      </form>
      {!query ? (
        <>
          {categoryChips}
          {products.length > 0 ? (
            <section className="m-section">
              <SectionHead title="Popular now" href={storePaths.catalog} />
              <ProductRow products={products.slice(0, 4)} />
            </section>
          ) : null}
        </>
      ) : results.length === 0 ? (
        <>
          <Notice role="status" icon={SearchX} title={"Nothing found for \"" + query + "\""} action={<ContinueShopping label="See all products" />}>
            Check the spelling, try a shorter word, or choose a category below.
          </Notice>
          <div className="flex justify-center">{categoryChips}</div>
          {products.length > 0 ? (
            <section className="m-section">
              <SectionHead title="Discover something new" href={storePaths.catalog} />
              <ProductRow products={products.slice(0, 4)} />
            </section>
          ) : null}
        </>
      ) : (
        <ProductBrowser key={query} products={results} />
      )}
    </div>
  );
}

export function CollectionsPage({ categories }: CollectionsPageProps) {
  return (
    <div className="m-wrap m-tail">
      <PageHead title="Collections" crumbs={[{ label: "Collections" }]} />
      {categories.length === 0 ? (
        <Notice icon={Store} title="No collections yet" action={<ContinueShopping label="See all products" />} />
      ) : (
        <CategoryTiles categories={categories} />
      )}
    </div>
  );
}

export function CollectionPage({ category, products }: CollectionPageProps) {
  return (
    <div className="m-wrap m-tail">
      <PageHead title={category.name} crumbs={[{ label: "Collections", href: storePaths.collections }, { label: category.name }]} note={products.length > 0 ? countOf(products.length) : undefined} />
      {products.length === 0 ? (
        <Notice icon={Store} title="Nothing here yet" action={<ContinueShopping label="See all products" />}>
          This collection has no products at the moment.
        </Notice>
      ) : (
        <ProductBrowser key={category.slug} products={products} hideCategories />
      )}
    </div>
  );
}
