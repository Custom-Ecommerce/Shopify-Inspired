"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { quoteOf, reviewedProducts, storePaths, type ProductCardVM, type StorefrontReview } from "@markaz/storefront-data";
import { useProductReviews } from "@markaz/storefront-data/client";
import { Stars } from "../stars";

/** True once the element is close to the screen, and stays true: the reviews are read only for a shopper who gets this far. */
function useNear<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || near) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "400px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [near]);
  return [ref, near];
}

/** Reads one product's reviews through the shared hook and reports the one to quote. Draws nothing. */
function ReadReviews({ product, onRead }: { product: ProductCardVM; onRead: (id: string, review: StorefrontReview | null) => void }) {
  const { reviews, isLoading } = useProductReviews(product.slug);
  useEffect(() => {
    if (!isLoading) onRead(product.id, quoteOf(reviews.reviews));
  }, [isLoading, reviews, product.id, onRead]);
  return null;
}

/** One buyer's words at a time, large, on the dark band, each linked to its product. Only the arrows change it. Hidden when there is nothing good to quote. */
export function Quotes({ products }: { products: ProductCardVM[] }) {
  const picks = reviewedProducts(products, 3);
  const [ref, near] = useNear<HTMLElement>();
  const [read, setRead] = useState<Record<string, StorefrontReview | null>>({});
  const [at, setAt] = useState(0);
  const onRead = useCallback((id: string, review: StorefrontReview | null) => setRead((current) => (id in current && current[id] === review ? current : { ...current, [id]: review })), []);
  if (picks.length === 0) return null;
  const done = picks.every((product) => product.id in read);
  const quotes = picks.flatMap((product) => {
    const review = read[product.id];
    return review ? [{ product, review }] : [];
  });
  if (done && quotes.length === 0) return null;
  const index = quotes.length > 0 ? at % quotes.length : 0;
  const quote = done ? quotes[index] : undefined;
  const arrow = "inline-flex size-11 items-center justify-center transition-opacity hover:opacity-70";

  return (
    <section ref={ref} aria-label="In their words" data-inverse className="mt-16 px-5 py-16 text-center n-inverse md:mt-22 md:py-24 xl:mt-30">
      {near ? picks.map((product) => <ReadReviews key={product.id} product={product} onRead={onRead} />) : null}
      <h2 className="font-sans text-small font-semibold">In their words</h2>
      {!quote ? (
        <div role="status" className="mx-auto flex max-w-2xl flex-col items-center gap-4 pt-8">
          <span className="sr-only">Loading reviews</span>
          <span aria-hidden className="block h-8 w-full animate-pulse bg-current/10" />
          <span aria-hidden className="block h-8 w-2/3 animate-pulse bg-current/10" />
        </div>
      ) : (
        <div key={quote.product.id} aria-live="polite" className="mx-auto flex max-w-3xl flex-col items-center gap-5 pt-8 animate-fade">
          <Stars value={quote.review.rating} size="md" />
          <blockquote dir="auto" className="line-clamp-6 font-heading text-statement text-balance">
            {quote.review.body}
          </blockquote>
          <p className="text-small text-inverse-muted">
            <span dir="auto">{quote.review.displayName}</span>
            {quote.review.verified ? ", verified buyer" : ""}
          </p>
          <Link href={storePaths.product(quote.product.slug)} className="inline-flex min-h-11 items-center text-small n-link">
            <span dir="auto" className="line-clamp-1">
              {quote.product.title}
            </span>
          </Link>
        </div>
      )}
      {done && quotes.length > 1 ? (
        <div className="flex items-center justify-center gap-4 pt-4">
          <button type="button" aria-label="Previous quote" onClick={() => setAt((index - 1 + quotes.length) % quotes.length)} className={arrow}>
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
          </button>
          <span className="text-caption text-inverse-muted tabular-nums">
            {index + 1} / {quotes.length}
          </span>
          <button type="button" aria-label="Next quote" onClick={() => setAt((index + 1) % quotes.length)} className={arrow}>
            <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
