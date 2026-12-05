"use client";

import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { storePaths, type ProductCardVM, type StorefrontReview, reviewedProducts, quoteOf } from "@markaz/storefront-data";
import { useProductReviews } from "@markaz/storefront-data/client";
import { smallOf } from "../../lib/assets";
import { Picture } from "../picture";
import { SectionHead, Skeleton } from "../states";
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

/** Real buyers' words about real products, each linked to its product. Hidden when there is nothing good to quote; a skeleton only while reading. */
export function ReviewsStrip({ products }: { products: ProductCardVM[] }) {
  const picks = reviewedProducts(products, 3);
  const [ref, near] = useNear<HTMLElement>();
  const [read, setRead] = useState<Record<string, StorefrontReview | null>>({});
  const onRead = useCallback((id: string, review: StorefrontReview | null) => setRead((current) => (id in current && current[id] === review ? current : { ...current, [id]: review })), []);
  if (picks.length === 0) return null;
  const done = picks.every((product) => product.id in read);
  const quotes = picks.flatMap((product) => {
    const review = read[product.id];
    return review ? [{ product, review }] : [];
  });
  if (done && quotes.length === 0) return null;

  return (
    <section ref={ref} aria-label="What buyers say" className="m-wrap m-section">
      {near ? picks.map((product) => <ReadReviews key={product.id} product={product} onRead={onRead} />) : null}
      <SectionHead title="What buyers say" />
      {!done ? (
        <div role="status" className="grid gap-4 md:grid-cols-3">
          <span className="sr-only">Loading reviews</span>
          {picks.map((product) => (
            <Skeleton key={product.id} className="h-56" />
          ))}
        </div>
      ) : (
        <ul className="m-strip -mx-4 scroll-px-4 gap-3 px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
          {quotes.map(({ product, review }) => (
            <li key={product.id} className="flex w-[82%] shrink-0 snap-start flex-col gap-4 rounded-soft border border-border p-5 md:w-auto md:p-6">
              <Stars value={review.rating} size="md" />
              <blockquote dir="auto" className="line-clamp-5 font-heading text-h3">
                {review.body}
              </blockquote>
              <p className="flex flex-wrap items-center gap-x-2 text-small">
                <strong dir="auto">{review.displayName}</strong>
                {review.verified ? (
                  <span className="inline-flex items-center gap-1 text-caption text-success">
                    <BadgeCheck aria-hidden className="size-4" /> Verified buyer
                  </span>
                ) : null}
              </p>
              <Link href={storePaths.product(product.slug)} className="mt-auto flex min-h-14 items-center gap-3 border-t border-border pt-4 text-small underline-offset-4 hover:underline">
                <Picture image={product.image ? { ...product.image, url: smallOf(product.image.url) } : null} label={product.title} className="w-11 shrink-0" sizes="44px" />
                <span dir="auto" className="line-clamp-2 min-w-0">
                  {product.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
