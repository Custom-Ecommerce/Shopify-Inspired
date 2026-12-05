"use client";

import { BadgeCheck, Check, MessageCircle, MessageSquare, PackageX } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPublishedDate, storePaths, type ProductDetailVM, type ProductPageProps, type StorefrontProductReviews, recommendFor, galleryFor, returnsLinkOf, whatsappHref } from "@markaz/storefront-data";
import { useBrowserProduct, useCodAvailable, useProductReviews, useProductViewEvent, useRecentlyViewed } from "@markaz/storefront-data/client";
import { BLOCK_LABELS, BuyButtons, BuyPrice, OptionPickers, useBuy, type Buy } from "../components/buy-box";
import { FavouriteButton } from "../components/favourite-button";
import { Gallery } from "../components/gallery";
import { Picture } from "../components/picture";
import { ProductRow } from "../components/product-card";
import { Breadcrumbs, ContinueShopping, Notice, SectionHead, Skeleton } from "../components/states";
import { Stars } from "../components/stars";
import { useRang } from "../components/store-context";
import { TrustCues, useTrustCues } from "../components/trust";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Accordion, type AccordionItem } from "../ui/accordion";
import { Button } from "../ui/button";

const COLUMNS = "md:r-wrap md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:items-start md:gap-6 md:pt-6 lg:grid-cols-2 lg:gap-11";

export function ProductPage({ slug, product, reviews }: ProductPageProps) {
  const loaded = useBrowserProduct(product ? null : slug);
  const shown = product ?? loaded.product;
  if (shown) return <ProductView key={shown.id} product={shown} reviews={reviews} />;
  if (loaded.status === "idle" || loaded.status === "loading") {
    return (
      <div role="status" className={cn(COLUMNS, "gap-1")}>
        <span className="sr-only">Loading the product</span>
        <Skeleton className="aspect-[3/4]" />
        <div className="flex flex-col gap-4 p-4 md:p-8">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-12" />
          <Skeleton className="h-control" />
        </div>
      </div>
    );
  }
  return (
    <Notice as="h1" icon={PackageX} title="This product is not available" action={<ContinueShopping />}>
      It may have been removed.
    </Notice>
  );
}

/** The values chosen so far, for the sticky bar: "M, Maroon". Empty for a product without options or before any choice. */
const chosenOf = (buy: Buy): string => buy.selection.options.flatMap((option) => option.values.filter((value) => value.selected).map((value) => value.value)).join(", ");

/*
 * Rang's own addition (Impulse's demos have none): once the main button has scrolled away, a bar with the picture, name, price, the chosen options and the
 * button stays at the bottom, at every width. It leaves again when the footer arrives, so it never covers it.
 */
function StickyBar({ product, buy, anchor, onAdded }: { product: ProductDetailVM; buy: Buy; anchor: React.RefObject<HTMLDivElement | null>; onAdded: () => void }) {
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
    <div role="region" aria-label="Add to cart" className="fixed inset-x-0 bottom-0 z-(--z-sticky) border-t-2 border-foreground bg-background shadow-lg duration-(--duration-base) animate-in slide-in-from-bottom">
      <div className="r-wrap flex items-center gap-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:gap-5">
        <Picture image={image} label={product.title} className="w-11 shrink-0 md:w-12" sizes="48px" />
        <div className="min-w-0 flex-1">
          <p dir="auto" className="truncate text-small font-semibold r-align-page">
            {product.title}
          </p>
          <p className="flex min-w-0 items-baseline gap-2 text-small">
            <strong className="shrink-0 tabular-nums">{buy.selection.price.formatted}</strong>
            {chosen ? (
              <span dir="auto" className="truncate text-muted-foreground">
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
    <div className="flex flex-col gap-4 rounded-panel bg-surface p-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
      <div className="flex items-center gap-4">
        <p className="font-heading text-display font-extrabold">{average}</p>
        <div>
          <Stars value={average} size="lg" />
          <p className="text-small text-muted-foreground">
            {count} {count === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>
      {complete ? (
        <ul className="flex flex-col gap-1.5">
          {[5, 4, 3, 2, 1].map((stars) => {
            const these = reviews.reviews.filter((review) => Math.round(review.rating) === stars).length;
            return (
              <li key={stars} className="flex items-center gap-3 text-caption tabular-nums">
                <span className="w-12 shrink-0">{stars} stars</span>
                <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-star" style={{ width: (these / count) * 100 + "%" }} />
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
    <section id="reviews" className="r-wrap r-section">
      <SectionHead title="Reviews" href={!isLoading && reviews.summary.count === 0 ? undefined : storePaths.feedback(slug)} linkLabel="Write a review" />
      {isLoading ? (
        <div role="status" className="grid gap-4 md:grid-cols-2">
          <span className="sr-only">Loading reviews</span>
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : reviews.summary.count === 0 ? (
        <Notice icon={MessageSquare} title="No reviews yet" className="py-8 md:py-10" action={<Button asChild variant="outline" size="md"><Link href={storePaths.feedback(slug)}>Be the first to review</Link></Button>}>
          Buyers can review after their order is delivered.
        </Notice>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
          <ReviewSummary reviews={reviews} />
          <ul className="grid content-start gap-4 md:grid-cols-2">
            {reviews.reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-2 rounded-soft border border-border p-5">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={review.rating} size="md" />
                  <span className="text-caption text-muted-foreground">{formatPublishedDate(review.createdAt)}</span>
                </div>
                {review.title ? (
                  <h3 dir="auto" className="font-sans text-h4">
                    {review.title}
                  </h3>
                ) : null}
                <p dir="auto" className="text-subtle">
                  {review.body}
                </p>
                <p className="mt-auto flex flex-wrap items-center gap-x-2 pt-1 text-small">
                  <strong dir="auto">{review.displayName}</strong>
                  {review.verified ? (
                    <span className="inline-flex items-center gap-1 text-caption text-success">
                      <BadgeCheck aria-hidden className="size-4" /> Verified buyer
                    </span>
                  ) : null}
                </p>
                {review.reply ? (
                  <p dir="auto" className="rounded-field bg-muted p-3 text-small">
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

/** Details, delivery and payment, and returns, folded. The returns row appears only when the store links a returns page. */
function useDetails(product: ProductDetailVM): AccordionItem[] {
  const { store, helpLinks } = useRang();
  const cod = useCodAvailable();
  const returns = returnsLinkOf(helpLinks);
  const items: AccordionItem[] = [];
  if (product.description) {
    items.push({
      id: "details",
      title: "Description",
      body: (
        <p dir="auto" className="whitespace-pre-line">
          {product.description}
        </p>
      ),
    });
  }
  if (product.highlights.length > 0) {
    items.push({
      id: "highlights",
      title: "Highlights",
      body: (
        <ul className="flex flex-col gap-2">
          {product.highlights.map((highlight) => (
            <li key={highlight} className="flex gap-2">
              <Check aria-hidden className="mt-1 size-4 shrink-0" />
              <span dir="auto">{highlight}</span>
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
        <dt className="font-bold">Delivery</dt>
        <dd>{product.deliveryLabel}</dd>
        {store?.deliveryEstimate ? (
          <>
            <dt className="font-bold">Time</dt>
            <dd>{store.deliveryEstimate}</dd>
          </>
        ) : null}
        <dt className="font-bold">Payment</dt>
        <dd>{cod ? "Cash on delivery, paid to the courier" : "Paid online at checkout"}</dd>
      </dl>
    ),
  });
  if (returns) {
    items.push({
      id: "returns",
      title: returns.label,
      body: (
        <Button asChild variant="link" size="bare">
          <Link href={returns.href}>Read the store's {returns.label.toLocaleLowerCase()} policy</Link>
        </Button>
      ),
    });
  }
  return items;
}

function ProductView({ product, reviews }: { product: ProductDetailVM; reviews?: StorefrontProductReviews | null }) {
  const { store, products, openCart, helpLinks } = useRang();
  const buy = useBuy(product);
  const buttons = useRef<HTMLDivElement>(null);
  const recent = useRecentlyViewed(product.id);
  const recommended = recommendFor(products, product);
  const cues = useTrustCues(store, { deliveryLabel: product.deliveryLabel, deliveryFree: product.deliveryFee.amount === 0, links: helpLinks });
  const details = useDetails(product);
  const category = product.categories?.[0];
  const whatsapp = store?.contact?.whatsapp;
  const soldOut = buy.selection.block === "out_of_stock";
  const showReviews = store?.themeConfig?.showReviews !== false;
  useProductViewEvent(product.slug);

  return (
    <>
      <div className={COLUMNS}>
        <div className="min-w-0 max-md:pt-2 md:sticky md:top-[calc(var(--header-h)+1rem)]">
          <Gallery images={galleryFor(product.gallery, buy.selection.imageId)} title={product.title} />
          {product.videos.map((video) => (
            <video key={video.id} src={video.url} poster={video.posterUrl ?? undefined} controls preload="none" className="mt-3 w-full rounded-soft bg-media max-md:rounded-none" />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-5 px-4 py-4 md:px-0 md:py-0">
          <div className="flex flex-col gap-2 border-b border-border pb-5 max-md:items-center max-md:text-center">
            <Breadcrumbs className="max-w-full max-md:hidden" items={[category ? { label: category.name, href: storePaths.collection(category.slug) } : { label: "All products", href: storePaths.catalog }, { label: product.title }]} />
            <h1 dir="auto" className="max-w-full font-heading text-product break-words md:r-align-page">
              {product.title}
            </h1>
            {showReviews && product.rating && product.rating.count > 0 ? (
              <a href="#reviews" className="inline-flex min-h-11 items-center gap-2 text-small underline-offset-4 hover:underline md:self-start">
                <Stars value={product.rating.average} size="md" />
                <span>
                  {product.rating.average} ({product.rating.count} {product.rating.count === 1 ? "review" : "reviews"})
                </span>
              </a>
            ) : null}
            <BuyPrice product={product} buy={buy} />
          </div>
          <OptionPickers product={product} buy={buy} />
          <div className="flex flex-col gap-1">
            <BuyButtons buy={buy} onAdded={openCart} buttonRef={buttons} />
            {/* Sold out: asking the store is then the one thing to do. */}
            {soldOut && whatsapp ? (
              <Button asChild className="mt-2">
                <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden className="size-4" /> Ask when it is back
                </a>
              </Button>
            ) : null}
            {/* The quiet second choices, side by side, so Add to cart stands alone. */}
            <div className="flex flex-wrap items-center justify-center gap-x-8 pt-1">
              {!soldOut && whatsapp ? (
                <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-small font-bold underline-offset-4 hover:underline">
                  <MessageCircle aria-hidden className="size-5" /> Ask on WhatsApp
                </a>
              ) : null}
              <FavouriteButton product={product} label className="self-center" />
            </div>
          </div>
          {/* WhatsApp has its own button above, so the facts leave it out. */}
          <TrustCues cues={cues.filter((cue) => cue.id !== "whatsapp")} layout="list" />
          <Accordion idBase="details" headingLevel={2} items={details} defaultOpen={["details"]} className="shrink-0" />
        </div>
      </div>
      {showReviews ? <Reviews slug={product.slug} initial={reviews} /> : null}
      {recommended.length > 0 ? (
        <section className="r-wrap r-section">
          <SectionHead small title="You may also like" href={category ? storePaths.collection(category.slug) : storePaths.catalog} />
          <ProductRow products={recommended} />
        </section>
      ) : null}
      {recent.products.length > 0 ? (
        <section className="r-wrap r-section">
          <SectionHead small title="Recently viewed" />
          <ProductRow products={recent.products} />
        </section>
      ) : null}
      <div className="r-tail" />
      <StickyBar product={product} buy={buy} anchor={buttons} onAdded={openCart} />
    </>
  );
}
