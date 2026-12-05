"use client";

import { Check, ChevronDown, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ABANDONED_CART_CONSENT_LINE, CHECKOUT_DELIVERY_NOTE, CHECKOUT_TOTAL_UNKNOWN, storePaths, useCart, validateCheckout, type CheckoutFieldErrors, type CheckoutValues, type PaymentMethod } from "@markaz/storefront-data";
import { useCartCheck, useCartQuote, useCheckoutFlow, useCheckoutStartEvent, useCodAvailable, useRecentlyViewed } from "@markaz/storefront-data/client";
import { CartLineRow, DiscountCode, FreeDelivery, quotedLine, quoteRows, RemovedNote, Totals, useUndoRemove } from "../components/cart-parts";
import { Panel } from "../components/panel";
import { Picture } from "../components/picture";
import { ProductRow } from "../components/product-card";
import { ContinueShopping, Notice, PageHead, SectionHead, Skeleton } from "../components/states";
import { useNoor } from "../components/store-context";
import { TrustCues, useTrustCues } from "../components/trust";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Field, FieldError, RadioMark } from "../ui/field";

export function CartPage() {
  const cart = useCart();
  const cod = useCodAvailable();
  const { store, products, categories, helpLinks } = useNoor();
  const recent = useRecentlyViewed(null);
  const { quote } = useCartQuote();
  const check = useCartCheck(true);
  const cues = useTrustCues(store, { links: helpLinks }).slice(0, 4);
  const inCart = new Set(cart.lines.map((line) => line.productId));
  // "Popular picks": what buyers rated best, then the newest.
  const popular = [...products.filter((product) => !inCart.has(product.id) && product.availability !== "out_of_stock")].sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0)).slice(0, 4);
  const total = (quote?.total ?? cart.subtotal).formatted;
  const undo = useUndoRemove();

  const checkOut = check.blockReason ? (
    <Button disabled className="w-full">
      Check out
    </Button>
  ) : (
    <Button asChild className="w-full">
      <Link href={storePaths.checkout}>Check out</Link>
    </Button>
  );

  return (
    <>
      {!cart.isHydrated ? (
        <div role="status" className="n-wrap mx-auto flex max-w-4xl flex-col gap-4 py-12">
          <span className="sr-only">Loading your cart</span>
          <Skeleton className="mx-auto h-12 w-40" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : cart.isEmpty ? (
        <>
          <RemovedNote line={undo.removed} onUndo={undo.undo} className="mx-auto max-w-md px-5 pt-6 empty:hidden" />
          <Notice as="h1" title="Your cart is empty" action={<ContinueShopping />}>
            Things you add will wait here.
          </Notice>
          {categories.length > 1 ? (
            <ul aria-label="Shop by collection" className="n-wrap grid grid-cols-2 gap-2 md:grid-cols-4 xl:gap-3">
              {categories.slice(0, 4).map((category) => (
                <li key={category.id} className="min-w-0">
                  <Panel href={category.href} image={category.image} title={category.name} sizes="(min-width: 768px) 25vw, 50vw" />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <div className="n-wrap">
          <div className="mx-auto max-w-4xl">
            <PageHead title="Cart" />
            <FreeDelivery threshold={store?.freeDeliveryOver} quote={quote} fallback={cart.subtotal} className="pb-4" />
            {check.notices.map((notice) => (
              <p key={notice} role="status" className="mt-3 bg-muted px-3 py-2 text-small">
                {notice}
              </p>
            ))}
            <RemovedNote line={undo.removed} onUndo={undo.undo} className="pt-3 empty:hidden" />
            <section aria-label="Items in your cart" className="min-w-0">
              <div aria-hidden className="flex justify-between border-b border-border py-3 text-caption text-muted-foreground">
                <span>Product</span>
                <span>Total</span>
              </div>
              <ul className="border-b border-border">
                {cart.lines.map((line) => (
                  <CartLineRow key={line.id} line={line} total={quotedLine(quote, line)?.lineTotal ?? line.lineTotal} notice={check.noticeFor(line.variantId)} large onRemove={undo.remove} />
                ))}
              </ul>
            </section>
            <section aria-label="Order summary" className="ms-auto flex w-full max-w-sm flex-col gap-3 pt-6">
              <DiscountCode stored={cart.discountCode} applied={quote?.discountCode ?? null} error={quote?.discountError ?? null} onApply={cart.setDiscountCode} />
              <Totals rows={quoteRows(quote, check.tax)} total={total} />
              <p className="text-caption text-muted-foreground">Delivery is confirmed when you enter your city.</p>
              <div className="max-md:hidden">{checkOut}</div>
              {cod ? <p className="text-center text-small">Cash on delivery: you pay when your order arrives.</p> : null}
              {check.blockReason ? (
                <p role="alert" className="text-small text-destructive">
                  {check.blockReason}
                </p>
              ) : null}
              <Link href={storePaths.catalog} className="inline-flex min-h-11 items-center self-center text-small n-link">
                Continue shopping
              </Link>
            </section>
          </div>
          {/* Phone: check out stays under the thumb while the cart is on screen. */}
          <div className="sticky bottom-0 z-(--z-sticky) -mx-5 mt-6 flex items-center gap-4 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
            <p className="flex shrink-0 flex-col">
              <span className="text-caption text-muted-foreground">Total</span>
              <span className="font-heading text-price-lg tabular-nums n-figures">{total}</span>
            </p>
            <div className="flex-1">{checkOut}</div>
          </div>
        </div>
      )}
      {recent.products.length > 0 ? (
        <section className="n-wrap n-section">
          <SectionHead small title="Recently viewed" />
          <ProductRow products={recent.products} />
        </section>
      ) : null}
      {popular.length > 0 ? (
        <section className="n-wrap n-section">
          <SectionHead small title="Popular picks" href={storePaths.catalog} />
          <ProductRow products={popular} />
        </section>
      ) : null}
      {cues.length > 0 ? (
        <section aria-label="Shopping with us" className="n-wrap n-section">
          <TrustCues cues={cues} layout="service" className="border-y border-border" />
        </section>
      ) : null}
      <div className="h-16 md:h-24" />
    </>
  );
}

const EMPTY: CheckoutValues = { customerName: "", phone: "", whatsapp: "", address: "", city: "", email: "", note: "" };

/* The form on the left, a quiet summary on the right that stays in view. */
const TWO_COLUMNS = "lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-16";

/** One part of checkout under its own heading and a hair line. A small tick shows once everything required in it is right. */
function Step({ title, done, children }: { title: string; done: boolean; children: ReactNode }) {
  const id = "checkout-" + title.toLowerCase();
  return (
    <section aria-labelledby={id} className="border-t border-border pt-6 pb-4">
      <h2 id={id} className="flex items-center gap-3 pb-5 text-h3">
        {title}
        {done ? <Check aria-hidden className="n-heavy size-4 text-success" strokeWidth={2.5} /> : null}
        {done ? <span className="sr-only">, complete</span> : null}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

export function CheckoutPage() {
  const router = useRouter();
  const cart = useCart();
  const { store, helpLinks } = useNoor();
  const [values, setValues] = useState<CheckoutValues>(EMPTY);
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [failedSubmits, setFailedSubmits] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const flow = useCheckoutFlow({ shippingCity: values.city, navigate: (path) => router.push(path) });
  const cues = useTrustCues(store, { links: helpLinks });
  useCheckoutStartEvent();

  const method: PaymentMethod = payment === "cod" && !flow.codAvailable && flow.cardAvailable ? "card" : payment === "card" && !flow.cardAvailable ? "cod" : payment;

  // After a refused submit, the keyboard lands on the first box that is wrong.
  useEffect(() => {
    if (failedSubmits > 0) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [failedSubmits]);
  useEffect(() => {
    if (flow.serverFieldError) setFailedSubmits((count) => count + 1);
  }, [flow.serverFieldError?.field, flow.serverFieldError?.message]);

  // Which fields are right as they stand, by the same rules the order is checked with: for the ticks only.
  const check = validateCheckout(values);
  const wrong: CheckoutFieldErrors = check.ok ? {} : check.errors;
  const stepDone = (names: Array<keyof CheckoutValues>, required: Array<keyof CheckoutValues>) => required.every((name) => (values[name] ?? "").trim() !== "") && names.every((name) => !wrong[name]);

  const field = (name: keyof CheckoutValues) => ({
    name,
    value: values[name] ?? "",
    error: errors[name] ?? (flow.serverFieldError?.field === name ? flow.serverFieldError.message : null),
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
    // Leaving a box that was filled wrongly says so at once, before the whole form is sent.
    onBlur: () => {
      if ((values[name] ?? "").trim() !== "" && wrong[name]) setErrors((current) => ({ ...current, [name]: wrong[name] }));
    },
  });
  const contactBlur = (name: "phone" | "email") => () => {
    field(name).onBlur();
    flow.noteContact({ phone: values.phone, email: values.email });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateCheckout(values);
    if (!result.ok) {
      setErrors(result.errors);
      setFailedSubmits((count) => count + 1);
      return;
    }
    setErrors({});
    void flow.place(values, method);
  };

  if (!cart.isHydrated) {
    return (
      <div role="status" className={cn("n-wrap py-10", TWO_COLUMNS)}>
        <span className="sr-only">Loading checkout</span>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64" />
        </div>
        <Skeleton className="mt-4 h-64" />
      </div>
    );
  }
  if (cart.isEmpty) {
    return flow.isSubmitting ? (
      <Notice as="h1" role="status" title="Placing your order" />
    ) : (
      <Notice as="h1" title="Your cart is empty" action={<ContinueShopping />}>
        Add something before you check out.
      </Notice>
    );
  }

  // S11-B9d2: no total without delivery.
  const total = flow.delivery === "ready" ? flow.money.grandTotal.formatted : CHECKOUT_TOTAL_UNKNOWN;
  const contactDone = stepDone(["customerName", "phone", "whatsapp", "email"], ["customerName", "phone"]);
  const deliveryDone = stepDone(["address", "city", "note"], ["address", "city"]);
  const summary = (
    <div className="flex flex-col gap-4">
      <ul className="max-h-80 overflow-y-auto pt-2">
        {cart.lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3 py-2">
            <span className="relative shrink-0">
              <Picture image={line.image ? { ...line.image, url: smallOf(line.image.url) } : null} label={line.title} className="w-14" sizes="56px" />
              <span aria-hidden className="absolute -end-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-count text-background">
                {line.qty}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p dir="auto" className="line-clamp-2 text-small">
                {line.title}
              </p>
              <p className="text-caption text-muted-foreground">
                {line.variantTitle ? line.variantTitle + " · " : ""}Quantity {line.qty}
              </p>
            </div>
            <span className="shrink-0 text-small tabular-nums">{(flow.lineTotalMoneyOf(line.productId, line.variantId) ?? line.lineTotal).formatted}</span>
          </li>
        ))}
      </ul>
      <DiscountCode stored={flow.storedCode} applied={flow.appliedCode} error={flow.codeError} onApply={flow.applyCode} />
      <Totals
        totalLabel="Total"
        total={total}
        rows={[
          { label: "Subtotal", value: flow.money.subtotal.formatted },
          ...(flow.money.discount.amount > 0 ? [{ label: "Discount", value: "-" + flow.money.discount.formatted }] : []),
          {
            label: flow.deliveryCityKnown ? "Delivery" : "Delivery (enter your city)",
            value: flow.delivery === "failed" ? "Not available" : !flow.deliveryPriced ? "Working out..." : flow.money.deliveryCharges.amount > 0 ? flow.money.deliveryCharges.formatted : "Free",
          },
          ...(flow.tax ? [{ label: flow.tax.label, value: flow.tax.amount.formatted }] : []),
        ]}
      />
    </div>
  );

  const methods: Array<{ id: PaymentMethod; label: string; text: string }> = [
    ...(flow.codAvailable ? [{ id: "cod" as const, label: "Cash on delivery", text: "Pay the courier when your order arrives." }] : []),
    ...(flow.cardAvailable ? [{ id: "card" as const, label: "Card", text: "You will pay on a secure payment page." }] : []),
  ];

  return (
    <div className="n-wrap n-tail">
      {/* The plain checkout header already has "Back to cart". */}
      <header className="py-6 md:py-10">
        <h1 className="text-h1">Checkout</h1>
      </header>
      <div className={TWO_COLUMNS}>
        <div className="mb-6 bg-surface px-4 lg:hidden">
          <button type="button" aria-expanded={summaryOpen} onClick={() => setSummaryOpen((value) => !value)} className="flex min-h-14 w-full items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-small">
              {summaryOpen ? "Hide order summary" : "Show order summary"}
              <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-(--duration-base)", summaryOpen && "rotate-180")} />
            </span>
            <span className="font-heading text-price-lg tabular-nums n-figures">{total}</span>
          </button>
          {summaryOpen ? <div className="pb-4 animate-fade">{summary}</div> : null}
        </div>

        <form ref={form} noValidate onSubmit={submit} className="flex w-full min-w-0 max-w-2xl flex-col gap-4">
          <Step title="Contact" done={contactDone}>
            <Field label="Full name" autoComplete="name" required {...field("customerName")} />
            <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="03001234567" required {...field("phone")} onBlur={contactBlur("phone")} hint={ABANDONED_CART_CONSENT_LINE + "."} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="WhatsApp, if different (optional)" type="tel" inputMode="tel" {...field("whatsapp")} />
              <Field label="Email (optional)" type="email" autoComplete="email" {...field("email")} onBlur={contactBlur("email")} />
            </div>
          </Step>
          <Step title="Delivery" done={deliveryDone}>
            <Field label="Address" autoComplete="street-address" placeholder="House, street, area" required {...field("address")} />
            <Field label="City" autoComplete="address-level2" required {...field("city")} />
            <Field label="Order note (optional)" multiline rows={2} {...(field("note") as object)} />
          </Step>
          <Step title="Payment" done={contactDone && deliveryDone && methods.length > 0}>
            <fieldset className="flex flex-col border-0 border-y border-border p-0">
              <legend className="sr-only">How you will pay</legend>
              {methods.map(({ id, label, text }) => (
                <label key={id} className={cn("flex min-h-18 cursor-pointer items-center gap-4 border-b border-border px-4 py-3 last:border-b-0", method === id ? "bg-surface" : "hover:bg-surface")}>
                  <RadioMark name="payment" checked={method === id} onChange={() => setPayment(id)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body font-medium">{label}</span>
                    <span className="text-small text-muted-foreground">{text}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </Step>

          {flow.orderError ? (
            <div role="alert" className="flex items-start gap-3 border border-destructive p-4">
              <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
              <p className="text-small text-destructive">{flow.orderError}</p>
            </div>
          ) : null}
          {flow.blockReason ? (
            <div role="alert" className="flex flex-col items-start gap-1">
              <FieldError>{flow.blockReason}</FieldError>
              <Link href={storePaths.cart} className="inline-flex min-h-11 items-center n-link">
                Go to your cart
              </Link>
            </div>
          ) : null}
          {Object.values(errors).some(Boolean) ? (
            <p role="alert" className="text-small text-destructive">
              Check the marked fields above.
            </p>
          ) : null}
          {flow.delivery !== "ready" ? (
            <div role={flow.delivery === "failed" ? "alert" : "status"} data-testid="delivery-note" className="flex flex-wrap items-center gap-x-3 text-small">
              <p className={flow.delivery === "failed" ? "font-semibold text-destructive" : "text-muted-foreground"}>{CHECKOUT_DELIVERY_NOTE[flow.delivery]}</p>
              {flow.delivery === "failed" ? (
                <button type="button" onClick={flow.retryDelivery} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                  Try again
                </button>
              ) : null}
            </div>
          ) : null}
          <Button type="submit" loading={flow.isSubmitting || flow.isChecking} disabled={flow.blockReason !== null || flow.delivery !== "ready"} className="w-full">
            {flow.isChecking ? "Checking your order" : flow.isSubmitting ? "Placing your order" : flow.canRetryUnconfirmed ? "Try again" : flow.delivery !== "ready" ? "Place order" : "Place order · " + total}
          </Button>
          <p className="text-center text-caption text-muted-foreground">{method === "cod" ? "Nothing to pay now. You pay when your order arrives." : "Your card details are entered on the payment page, not here."}</p>
        </form>

        <aside aria-label="Order summary" className="hidden lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:block">
          <div className="flex flex-col gap-2 bg-surface p-6">
            <h2 className="text-h3">Order summary</h2>
            {summary}
          </div>
          <TrustCues cues={cues} className="pt-2" />
        </aside>
      </div>
    </div>
  );
}
