"use client";

import { Check, CloudOff, Heart, Search, Star, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { MAX_SEARCH_LENGTH, storePaths, type FeedbackPageProps, type NotFoundPageProps, type UnavailablePageProps } from "@markaz/storefront-data";
import { useFavouriteProducts, useReviewRequest } from "@markaz/storefront-data/client";
import { LookupLayout } from "../components/lookup-layout";
import { Picture } from "../components/picture";
import { ProductCard, ProductRow } from "../components/product-card";
import { ContinueShopping, GridSkeleton, Notice, PageHead, SectionHead } from "../components/states";
import { useRang } from "../components/store-context";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Field, FieldError, fieldClass } from "../ui/field";

export function NotFoundPage(_props: NotFoundPageProps) {
  const { products } = useRang();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim()) router.push(storePaths.searchFor(query.trim()));
  };
  const popular = [...products].sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0)).slice(0, 4);
  return (
    <>
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-12 text-center md:pt-16">
        <p aria-hidden className="rounded-panel px-8 py-3 font-heading text-numeral font-extrabold r-block-1">404</p>
        <h1 className="text-h1">Page not found</h1>
        <p className="text-subtle">The link may be wrong, or the page has been removed.</p>
        <form role="search" onSubmit={submit} className="flex w-full gap-2">
          <input aria-label="Search products" type="search" value={query} maxLength={MAX_SEARCH_LENGTH} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" dir="auto" className={cn(fieldClass, "min-w-0 flex-1 rounded-full")} />
          <Button type="submit" aria-label="Search" size="icon" className="size-13">
            <Search aria-hidden className="size-5" />
          </Button>
        </form>
        <Button asChild variant="outline">
          <Link href={storePaths.catalog}>Continue shopping</Link>
        </Button>
      </div>
      {popular.length > 0 ? (
        <section className="r-wrap r-section">
          <SectionHead title="Popular picks" href={storePaths.catalog} />
          <ProductRow products={popular} />
        </section>
      ) : null}
      <div className="r-tail" />
    </>
  );
}

/** No product row: the data may be what is down. */
export function UnavailablePage({ message, retryHref, onRetry }: UnavailablePageProps) {
  return (
    <Notice
      as="h1"
      role="alert"
      icon={CloudOff}
      title="This store is not available right now"
      action={
        onRetry ? (
          <Button onClick={onRetry}>Try again</Button>
        ) : retryHref ? (
          <Button asChild>
            <a href={retryHref}>Try again</a>
          </Button>
        ) : undefined
      }
    >
      {message ?? "Please try again in a moment."}
    </Notice>
  );
}

export function FavouritesPage() {
  const { status, products } = useFavouriteProducts();
  return (
    <div className="r-wrap r-tail">
      <PageHead title="Favourites" crumbs={[{ label: "Favourites" }]} note={status === "ok" && products.length > 0 ? products.length + (products.length === 1 ? " saved item" : " saved items") + ", kept on this device" : undefined} />
      {status === "loading" ? (
        <GridSkeleton />
      ) : status === "unavailable" ? (
        <Notice role="alert" icon={TriangleAlert} title="We could not load your favourites" action={<Button onClick={() => window.location.reload()}>Try again</Button>}>
          They are still saved on this device.
        </Notice>
      ) : products.length === 0 ? (
        <Notice icon={Heart} title="Nothing saved yet" action={<ContinueShopping />}>
          Tap the heart on a product to keep it here.
        </Notice>
      ) : (
        <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8">
          {products.map((product) => (
            <li key={product.id} className="min-w-0">
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const CARD = "rounded-panel border border-border p-5 md:p-6";

export function FeedbackPage({ productSlug, orderId }: FeedbackPageProps) {
  const review = useReviewRequest();
  const { products, toast } = useRang();
  const [order, setOrder] = useState(orderId ?? "");
  const [phone, setPhone] = useState("");
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [missing, setMissing] = useState<string | null>(null);
  // A sent review empties the form, so its words never go to the next product, and says so where the shopper is looking (the send button is far down).
  const sent = review.created?.id;
  useEffect(() => {
    if (!sent) return;
    setRating(0);
    setTitle("");
    setBody("");
    setMissing(null);
    toast({ message: "Your review is published" });
  }, [sent, toast]);
  const wanted = products.find((product) => product.slug === productSlug)?.id;
  const items = (review.eligibility?.items ?? []).filter((item) => !review.reviewedProductIds.includes(item.productId));
  const chosen = items.find((item) => item.productId === productId) ?? items.find((item) => item.productId === wanted) ?? items[0];

  const find = (event: FormEvent) => {
    event.preventDefault();
    void review.load(order.trim(), phone.trim());
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!chosen) return;
    if (rating === 0) return setMissing("Choose a star rating.");
    if (body.trim() === "") return setMissing("Write a few words about the product.");
    setMissing(null);
    void review.submit({ orderId: order.trim(), phone: phone.trim(), productId: chosen.productId, rating, title: title.trim() || null, body: body.trim(), displayName: name.trim() || null });
  };

  return (
    <LookupLayout title="Write a review" note="Reviews are from delivered orders." points={["Your name is shown only if you give one.", "The store can reply to your review."]}>
      <form noValidate onSubmit={find} className={cn(CARD, "flex flex-col gap-4")}>
        <h2 className="font-sans text-h4">Find your order</h2>
        <Field label="Order number" value={order} onChange={(event) => setOrder(event.target.value)} dir="ltr" />
        <Field label="Mobile number used for the order" type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        <Button type="submit" variant={review.eligibility ? "outline" : "primary"} loading={review.status === "loading"} disabled={!order.trim() || !phone.trim()} className="w-full">
          {review.status === "loading" ? "Looking" : "Find my order"}
        </Button>
      </form>
      <div role="status">
        {review.status === "not_found" ? <FieldError>No order matches that number and phone.</FieldError> : null}
        {review.message ? <FieldError>{review.message}</FieldError> : null}
        {review.status === "done" ? (
          <p className="flex items-center gap-2 rounded-panel bg-surface p-5 font-bold">
            <Check aria-hidden className="r-heavy size-5 text-success" strokeWidth={3} /> Thank you. Your review is published.
          </p>
        ) : null}
        {review.eligibility && items.length === 0 && review.status !== "done" ? <p className="rounded-panel bg-surface p-5">There is nothing to review on this order yet.</p> : null}
      </div>
      {chosen ? (
        <form noValidate onSubmit={send} className={cn(CARD, "flex flex-col gap-4 animate-rise")}>
          <h2 className="font-sans text-h4">Your review</h2>
          <fieldset className="border-0 p-0">
            <legend className="pb-2 text-small font-bold">Product</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {items.map((item) => {
                const card = products.find((product) => product.id === item.productId);
                return (
                  <label key={item.productId} className={cn("flex min-h-16 cursor-pointer items-center gap-3 rounded-soft border-2 p-2 has-focus-visible:outline-2 has-focus-visible:outline-ring", item.productId === chosen.productId ? "border-foreground bg-secondary text-secondary-foreground" : "border-border hover:border-foreground")}>
                    <input type="radio" name="product" checked={item.productId === chosen.productId} onChange={() => setProductId(item.productId)} className="sr-only" />
                    <Picture image={card?.image ?? null} label={item.productTitle} className="w-12 shrink-0" sizes="48px" />
                    <span dir="auto" className="line-clamp-2 min-w-0 text-small font-semibold">
                      {item.productTitle}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="border-0 p-0">
            <legend className="text-small font-bold">Rating</legend>
            <div className="flex flex-wrap items-center">
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value} className="inline-flex size-12 cursor-pointer items-center justify-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-ring">
                  <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} className="sr-only" />
                  <Star aria-hidden className={cn("size-8 transition-transform duration-(--duration-fast)", value <= rating ? "fill-current text-star" : "text-input", value === rating && "scale-110")} />
                  <span className="sr-only">
                    {value} out of 5, {RATING_WORDS[value]}
                  </span>
                </label>
              ))}
              <span aria-hidden className="ps-2 text-small font-bold">
                {RATING_WORDS[rating]}
              </span>
            </div>
          </fieldset>
          <Field label="Title (optional)" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
          <Field label="Your review" multiline value={body} maxLength={1000} hint={body.length + " of 1000 characters"} onChange={(event) => setBody(event.target.value)} />
          <Field label="Name to show (optional)" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
          {missing ? (
            <div role="alert">
              <FieldError>{missing}</FieldError>
            </div>
          ) : null}
          <Button type="submit" loading={review.status === "submitting"} className="w-full">
            {review.status === "submitting" ? "Sending" : "Send review"}
          </Button>
        </form>
      ) : null}
      <p className="pt-2">
        <Button asChild variant="link" size="bare">
          <Link href={storePaths.catalog}>Continue shopping</Link>
        </Button>
      </p>
    </LookupLayout>
  );
}
