"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPublishedDate, galleryFor, recommendFor, returnsLinkOf, storePaths, whatsappHref, type ProductDetailVM, type ProductPageProps, type StorefrontProductReviews } from "@markaz/storefront-data";
import { useBrowserProduct, useCodAvailable, useProductReviews, useProductViewEvent, useRecentlyViewed } from "@markaz/storefront-data/client";
import { BLOCK_LABELS, BuyButtons, BuyPrice, OptionPickers, useBuy, type Buy } from "../components/buy-box";
import { CartSuggestions } from "../components/cart-suggestions";
import { FavouriteButton } from "../components/favourite-button";
import { EditorialPair, Gallery } from "../components/gallery";
import { Picture } from "../components/picture";
import { ProductRow } from "../components/product-card";
import { Breadcrumbs, ContinueShopping, Notice, SectionHead, Skeleton } from "../components/states";
import { Stars } from "../components/stars";
import { useNoor } from "../components/store-context";
import { TrustCues, useTrustCues } from "../components/trust";
import { smallOf } from "../lib/assets";
import { Accordion, type AccordionItem } from "../ui/accordion";
import { Button } from "../ui/button";

const COLUMNS = "lg:grid lg:grid-cols-2 lg:items-start";

export function ProductPage({ slug, product, reviews }: ProductPageProps) {
  const loaded = useBrowserProduct(product ? null : slug);
  const shown = product ?? loaded.product;
  if (shown) return <ProductView key={shown.id} product={shown} reviews={reviews} />;
  if (loaded.status === "idle" || loaded.status === "loading") {
    return (
      <div role="status" className={COLUMNS}>
        <span className="sr-only">Loading the product</span>
        <Skeleton className="aspect-[4/5]" />
        <div className="mx-auto flex w-full max-w-114 flex-col items-center gap-4 p-5 lg:py-12">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-control w-full" />
        </div>
      </div>
    );
  }
  return (
    <Notice as="h1" title="This product is not available" action={<ContinueShopping />}>
      It may have been removed.
    </Notice>
  );
}

/** The values chosen so far, for the buy bar: "M, Maroon". Empty for a product without options or before any choice. */
const chosenOf = (buy: Buy): string => buy.selection.options.flatMap((option) => option.values.filter((value) => value.selected).map((value) => value.value)).join(", ");

/*
 * Prestige's buy bar: once the main button has scrolled away, the picture, name, price and button return. Under the header on wide screens, at the bottom on
 * phones and tablets (under the thumb). It leaves again when the footer arrives, so it never covers it.
 */
function BuyBar({ product, buy, anchor, onAdded }: { product: ProductDetailVM; buy: Buy; anchor: React.RefObject<HTMLDivElement | null>; onAdded: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // A scroll listener, not an observer: a jump from below the buttons to above them never crosses them, and an observer would leave the bar up.
    const update = () => {
      const past = (anchor.current?.getBoundingClientRect().bottom ?? 1) < 0;
      const footer = document.querySelector("footer");
      setShow(past && !(footer && footer.getBoundingClientRect().top < window.innerHeight));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [anchor]);
  if (!show) return null;
  const block = buy.selection.block;
  const closed = block === "out_of_stock" || block === "preview_only";
  const image = product.image ? { ...product.image, url: smallOf(product.image.url) } : null;
  const chosen = chosenOf(buy);
  return (
    <div role="region" aria-label="Add to cart" className="fixed inset-x-0 bottom-0 z-(--z-sticky) border-t border-border bg-background animate-fade lg:top-(--header-h) lg:bottom-auto lg:border-t-0 lg:border-b">
      <div className="n-wrap flex items-center gap-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:py-2">
        <Picture image={image} label={product.title} className="w-11 shrink-0" sizes="48px" />
        <div className="min-w-0 flex-1">
          <p dir="auto" className="truncate text-small n-align-page">
            {product.title}
          </p>
          <p className="flex min-w-0 items-baseline gap-2 text-caption text-muted-foreground">
            <span className="shrink-0 tabular-nums">{buy.selection.price.formatted}</span>
            {chosen ? (
              <span dir="auto" className="truncate">
                {chosen}
              </span>
            ) : null}
          </p>
        </div>
        <Button
          size="md"
          className="shrink-0 px-4 md:min-w-52"
          disabled={closed}
          onClick={() => {
            // With options still to choose, addToCart says which and takes the shopper there.
            if (buy.addToCart()) onAdded();
          }}
        >
          {closed && block ? BLOCK_LABELS[block] : block === "choose_options" ? "Choose options" : buy.added ? "Added" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}

function ReviewSummary({ reviews }: { reviews: StorefrontProductReviews }) {
  const { average, count } = reviews.summary;
  // Bars only when every review is here: a partial page would draw a wrong picture.
  const complete = reviews.reviews.length === count;
  return (
    <div className="flex flex-col items-center gap-3 border-y border-border py-8 text-center">
      <p className="font-heading text-h1 n-figures">{average}</p>
      <Stars value={average} size="lg" />
      <p className="text-small text-muted-foreground">
        {count} {count === 1 ? "review" : "reviews"}
      </p>
      {complete ? (
        <ul className="flex w-full max-w-xs flex-col gap-1.5">
          {[5, 4, 3, 2, 1].map((stars) => {
            const these = reviews.reviews.filter((review) => Math.round(review.rating) === stars).length;
            return (
              <li key={stars} className="flex items-center gap-3 text-caption tabular-nums">
                <span className="w-12 shrink-0">{stars} stars</span>
                <span aria-hidden className="h-0.5 flex-1 overflow-hidden bg-border">
                  <span className="block h-full bg-foreground" style={{ width: (these / count) * 100 + "%" }} />
                </span>
                <span className="w-5 shrink-0 text-end text-muted-foreground">{these}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function Reviews({ slug, initial }: { slug: string; initial?: StorefrontProductReviews | null }) {
  const { reviews, isLoading } = useProductReviews(slug, initial);
  return (
    <section id="reviews" className="n-wrap n-section">
      <SectionHead title="Reviews" href={!isLoading && reviews.summary.count === 0 ? undefined : storePaths.feedback(slug)} linkLabel="Write a review" />
      {isLoading ? (
        <div role="status" className="mx-auto grid max-w-2xl gap-4">
          <span className="sr-only">Loading reviews</span>
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : reviews.summary.count === 0 ? (
        <Notice title="No reviews yet" className="py-2 md:py-2" action={<Button asChild variant="outline" size="md"><Link href={storePaths.feedback(slug)}>Be the first to review</Link></Button>}>
          Buyers can review after their order is delivered.
        </Notice>
      ) : (
        <div className="mx-auto grid max-w-2xl gap-2">
          <ReviewSummary reviews={reviews} />
          <ul>
            {reviews.reviews.map((review) => (
              <li key={review.id} className="flex flex-col items-center gap-2 border-b border-border py-6 text-center">
                <Stars value={review.rating} size="md" />
                {review.title ? (
                  <h3 dir="auto" className="font-sans text-h4">
                    {review.title}
                  </h3>
                ) : null}
                <p dir="auto" className="text-subtle">
                  {review.body}
                </p>
                <p className="text-caption text-muted-foreground">
                  <span dir="auto">{review.displayName}</span>
                  {review.verified ? ", verified buyer" : ""}
                  {", " + formatPublishedDate(review.createdAt)}
                </p>
                {review.reply ? (
                  <p dir="auto" className="w-full bg-surface p-4 text-small">
                    <strong>Store reply: </strong>
                    {review.reply.text}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Highlights, delivery and payment, and returns, folded. The returns row appears only when the store links a returns page. */
function useDetails(product: ProductDetailVM): AccordionItem[] {
  const { store, helpLinks } = useNoor();
  const cod = useCodAvailable();
  const returns = returnsLinkOf(helpLinks);
  const items: AccordionItem[] = [];
  if (product.highlights.length > 0) {
    items.push({
      id: "highlights",
      title: "Highlights",
      body: (
        <ul className="flex list-disc flex-col gap-1 ps-5">
          {product.highlights.map((highlight) => (
            <li key={highlight} dir="auto">
              {highlight}
            </li>
          ))}
        </ul>
      ),
    });
  }
  items.push({
    id: "delivery",
    title: "Delivery and payment",
    body: (
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="font-medium">Delivery</dt>
        <dd>{product.deliveryLabel}</dd>
        {store?.deliveryEstimate ? (
          <>
            <dt className="font-medium">Time</dt>
            <dd>{store.deliveryEstimate}</dd>
          </>
        ) : null}
        <dt className="font-medium">Payment</dt>
        <dd>{cod ? "Cash on delivery, paid to the courier" : "Paid online at checkout"}</dd>
      </dl>
    ),
  });
  if (returns) {
    items.push({
      id: "returns",
      title: returns.label,
      body: (
        <Link href={returns.href} className="inline-flex min-h-11 items-center n-link">
          Read the store's {returns.label.toLocaleLowerCase()} policy
        </Link>
      ),
    });
  }
  return items;
}

function ProductView({ product, reviews }: { product: ProductDetailVM; reviews?: StorefrontProductReviews | null }) {
  const { store, products, openCart, helpLinks } = useNoor();
  const buy = useBuy(product);
  const buttons = useRef<HTMLDivElement>(null);
  const recent = useRecentlyViewed(product.id);
  // Two listings with the same first picture are one recommendation to the eye.
  const recommended = recommendFor(products.filter((entry, at) => !entry.image || products.findIndex((other) => other.image?.url === entry.image?.url) === at), product);
  const cues = useTrustCues(store, { deliveryLabel: product.deliveryLabel, deliveryFree: product.deliveryFee.amount === 0, links: helpLinks });
  const details = useDetails(product);
  const category = product.categories?.[0];
  const whatsapp = store?.contact?.whatsapp;
  const soldOut = buy.selection.block === "out_of_stock";
  const showReviews = store?.themeConfig?.showReviews !== false;
  const gallery = galleryFor(product.gallery, buy.selection.imageId);
  useProductViewEvent(product.slug);

  return (
    <>
      <div className={COLUMNS}>
        <div className="min-w-0 bg-surface lg:min-h-full">
          <Gallery images={gallery} videos={product.videos} title={product.title} />
        </div>
        <div className="min-w-0 px-5 py-6 lg:sticky lg:top-(--header-h) lg:self-start lg:px-8 lg:py-12">
          <div className="mx-auto flex w-full max-w-114 flex-col gap-6">
            <div className="flex flex-col items-start gap-2 border-b border-border pb-6">
              <Breadcrumbs className="max-w-full max-lg:hidden" items={[category ? { label: category.name, href: storePaths.collection(category.slug) } : { label: "All products", href: storePaths.catalog }, { label: product.title }]} />
              {store?.name ? (
                <p dir="auto" className="text-caption text-muted-foreground">
                  {store.name}
                </p>
              ) : null}
              <h1 dir="auto" className="max-w-full self-stretch text-product break-words n-align-page">
                {product.title}
              </h1>
              <BuyPrice product={product} buy={buy} />
              {showReviews && product.rating && product.rating.count > 0 ? (
                <a href="#reviews" className="inline-flex min-h-11 items-center gap-2 text-small underline-offset-4 hover:underline">
                  <Stars value={product.rating.average} size="md" />
                  <span>
                    {product.rating.average} ({product.rating.count} {product.rating.count === 1 ? "review" : "reviews"})
                  </span>
                </a>
              ) : null}
            </div>
            <OptionPickers product={product} buy={buy} />
            <div className="flex flex-col gap-2">
              <BuyButtons buy={buy} onAdded={openCart} buttonRef={buttons} />
              {/* Sold out: asking the store is then the one thing to do. */}
              {soldOut && whatsapp ? (
                <Button asChild>
                  <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer">
                    Ask when it is back
                  </a>
                </Button>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-8">
                {!soldOut && whatsapp ? (
                  <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-small n-link">
                    Ask on WhatsApp
                  </a>
                ) : null}
                <FavouriteButton product={product} label className="self-center" />
              </div>
            </div>
            {product.description ? (
              <p dir="auto" className="whitespace-pre-line text-small text-subtle">
                {product.description}
              </p>
            ) : null}
            <CartSuggestions exclude={product} />
            <Accordion idBase="details" items={details} className="shrink-0" />
            {/* WhatsApp has its own link above, so the facts leave it out. */}
            <TrustCues cues={cues.filter((cue) => cue.id !== "whatsapp" && cue.id !== "returns")} layout="list" />
          </div>
        </div>
      </div>
      <EditorialPair images={gallery} title={product.title} />
      {showReviews ? <Reviews slug={product.slug} initial={reviews} /> : null}
      {recommended.length > 0 ? (
        <section className="n-wrap n-section">
          <SectionHead small title="You may also like" href={category ? storePaths.collection(category.slug) : storePaths.catalog} />
          <ProductRow products={recommended} />
        </section>
      ) : null}
      {recent.products.length > 0 ? (
        <section className="n-wrap n-section">
          <SectionHead small title="Recently viewed" />
          <ProductRow products={recent.products} />
        </section>
      ) : null}
      <div className="h-16 md:h-24" />
      <BuyBar product={product} buy={buy} anchor={buttons} onAdded={openCart} />
    </>
  );
}
