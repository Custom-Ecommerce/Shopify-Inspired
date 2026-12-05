"use client";

import { Banknote, Check, ChevronDown, CreditCard, Lock, ShoppingBag, TriangleAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ABANDONED_CART_CONSENT_LINE, CHECKOUT_DELIVERY_NOTE, CHECKOUT_TOTAL_UNKNOWN, storePaths, useCart, validateCheckout, type CheckoutFieldErrors, type CheckoutValues, type PaymentMethod } from "@markaz/storefront-data";
import { useCartCheck, useCartQuote, useCheckoutFlow, useCheckoutStartEvent, useRecentlyViewed } from "@markaz/storefront-data/client";
import { CartLineRow, DiscountCode, FreeDelivery, quotedLine, quoteRows, RemovedNote, Totals, useUndoRemove } from "../components/cart-parts";
import { Picture } from "../components/picture";
import { ProductRow } from "../components/product-card";
import { Breadcrumbs, ContinueShopping, Notice, SectionHead, Skeleton } from "../components/states";
import { useRang } from "../components/store-context";
import { blockTone, Tile } from "../components/tile";
import { TrustCues, useTrustCues } from "../components/trust";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { Field, FieldError, RadioMark } from "../ui/field";

/* Lines on the left, a tinted summary on the right that stays in view. */
const TWO_COLUMNS = "lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-12 xl:gap-16";
const SUMMARY = "flex flex-col gap-4 rounded-panel bg-secondary p-5 text-secondary-foreground md:p-6";
const STICKY = "lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]";

export function CartPage() {
  const cart = useCart();
  const { store, products, categories, helpLinks } = useRang();
  const recent = useRecentlyViewed(null);
  const { quote } = useCartQuote();
  const check = useCartCheck(true);
  const cues = useTrustCues(store, { links: helpLinks });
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
      <Link href={storePaths.checkout}>
        <Lock aria-hidden className="size-4" /> Check out
      </Link>
    </Button>
  );

  return (
    <>
      {!cart.isHydrated ? (
        <div role="status" className={cn("r-wrap py-10", TWO_COLUMNS)}>
          <span className="sr-only">Loading your cart</span>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="mt-4 h-64" />
        </div>
      ) : cart.isEmpty ? (
        <>
          <RemovedNote line={undo.removed} onUndo={undo.undo} className="mx-auto max-w-md px-4 pt-6 empty:hidden" />
          <Notice as="h1" icon={ShoppingBag} title="Your cart is empty" action={<ContinueShopping />}>
            Things you add will wait here.
          </Notice>
          {categories.length > 1 ? (
            <ul aria-label="Shop by category" className="r-wrap grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
              {categories.slice(0, 4).map((category, index) => (
                <li key={category.id} className="min-w-0">
                  <Tile href={category.href} image={category.image} title={category.name} tone={blockTone(index)} ratio="aspect-square" size="small" />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <div className="r-wrap">
          <header className="flex flex-col items-center gap-1 py-6 text-center md:py-9">
            <h1 className="text-h1">Your cart</h1>
            <Button asChild variant="link" size="bare" className="text-small">
              <Link href={storePaths.catalog}>Continue shopping</Link>
            </Button>
          </header>
          <div className={TWO_COLUMNS}>
            <section aria-label="Items in your cart" className="min-w-0">
              <FreeDelivery threshold={store?.freeDeliveryOver} quote={quote} fallback={cart.subtotal} className="rounded-soft p-4" />
              {check.notices.map((notice) => (
                <p key={notice} role="status" className="mt-3 rounded-field bg-muted px-3 py-2 text-small">
                  {notice}
                </p>
              ))}
              <RemovedNote line={undo.removed} onUndo={undo.undo} className="pt-3 empty:hidden" />
              <ul className="pt-2">
                {cart.lines.map((line) => (
                  <CartLineRow key={line.id} line={line} total={quotedLine(quote, line)?.lineTotal ?? line.lineTotal} notice={check.noticeFor(line.variantId)} large onRemove={undo.remove} />
                ))}
              </ul>
            </section>
            <aside aria-label="Order summary" className={cn("mt-6 lg:mt-0", STICKY)}>
              <div className={SUMMARY}>
                <h2 className="text-h3">Order summary</h2>
                <DiscountCode stored={cart.discountCode} applied={quote?.discountCode ?? null} error={quote?.discountError ?? null} onApply={cart.setDiscountCode} />
                <Totals rows={quoteRows(quote, check.tax)} total={total} />
                <p className="text-caption text-muted-foreground">Delivery is confirmed when you enter your city.</p>
                <div className="max-lg:hidden">{checkOut}</div>
                {check.blockReason ? (
                  <p role="alert" className="text-small font-semibold text-destructive">
                    {check.blockReason}
                  </p>
                ) : null}
              </div>
              <TrustCues cues={cues} className="mt-3 bg-transparent p-0" />
            </aside>
          </div>
          {/* Phone: check out stays under the thumb while the cart is on screen. */}
          <div className="sticky bottom-0 z-(--z-sticky) -mx-4 mt-6 flex items-center gap-4 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
            <p className="flex shrink-0 flex-col">
              <span className="text-caption text-muted-foreground">Total</span>
              <strong className="text-price tabular-nums">{total}</strong>
            </p>
            <div className="flex-1">{checkOut}</div>
          </div>
        </div>
      )}
      {recent.products.length > 0 ? (
        <section className="r-wrap r-section">
          <SectionHead title="Recently viewed" />
          <ProductRow products={recent.products} />
        </section>
      ) : null}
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

const EMPTY: CheckoutValues = { customerName: "", phone: "", whatsapp: "", address: "", city: "", email: "", note: "" };

/** One numbered step of checkout (a real order). The number turns into a tick once everything required in it is right. */
function Step({ number, title, done, children }: { number: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={"checkout-step-" + number} className="border-t-2 border-foreground pt-4 pb-3">
      <h2 id={"checkout-step-" + number} className="flex items-center gap-3 pb-5 text-h3">
        <span aria-hidden className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full font-sans text-small font-bold transition-colors duration-(--duration-base)", done ? "bg-success text-success-foreground" : "r-block-3")}>
          {done ? <Check className="r-heavy size-4 animate-pop" strokeWidth={3} /> : number}
        </span>
        {title}
        {done ? <span className="sr-only">, complete</span> : null}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

export function CheckoutPage() {
  const router = useRouter();
  const cart = useCart();
  const { store, helpLinks } = useRang();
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

  // Which fields are right as they stand, by the same rules the order is checked with: for the step ticks only.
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
      <div role="status" className={cn("r-wrap py-10", TWO_COLUMNS)}>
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
      <Notice as="h1" role="status" icon={Lock} title="Placing your order" />
    ) : (
      <Notice as="h1" icon={ShoppingBag} title="Your cart is empty" action={<ContinueShopping />}>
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
      <ul className="max-h-80 overflow-y-auto">
        {cart.lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3 py-2">
            <span className="relative shrink-0">
              <Picture image={line.image ? { ...line.image, url: smallOf(line.image.url) } : null} label={line.title} className="w-14" sizes="56px" />
              <span aria-hidden className="absolute -end-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-count font-bold text-background">
                {line.qty}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p dir="auto" className="line-clamp-2 text-small font-semibold">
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

  const methods: Array<{ id: PaymentMethod; label: string; text: string; Icon: LucideIcon }> = [
    ...(flow.codAvailable ? [{ id: "cod" as const, label: "Cash on delivery", text: "Pay the courier when your order arrives.", Icon: Banknote }] : []),
    ...(flow.cardAvailable ? [{ id: "card" as const, label: "Card", text: "You will pay on a secure payment page.", Icon: CreditCard }] : []),
  ];

  return (
    <div className="r-wrap r-tail">
      <header className="pt-2 pb-6">
        <Breadcrumbs items={[{ label: "Cart", href: storePaths.cart }, { label: "Checkout" }]} />
        <h1 className="text-h1">Checkout</h1>
      </header>
      <div className={TWO_COLUMNS}>
        <div className="mb-4 rounded-soft bg-secondary px-4 text-secondary-foreground lg:hidden">
          <button type="button" aria-expanded={summaryOpen} onClick={() => setSummaryOpen((value) => !value)} className="flex min-h-control w-full items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-small font-bold">
              {summaryOpen ? "Hide order summary" : "Show order summary"}
              <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-(--duration-base)", summaryOpen && "rotate-180")} />
            </span>
            <strong className="text-price tabular-nums">{total}</strong>
          </button>
          {summaryOpen ? <div className="pb-4 animate-in fade-in-0 slide-in-from-top-1">{summary}</div> : null}
        </div>

        <form ref={form} noValidate onSubmit={submit} className="flex w-full min-w-0 max-w-2xl flex-col gap-4">
          <Step number={1} title="Contact" done={contactDone}>
            <Field label="Full name" autoComplete="name" required {...field("customerName")} />
            <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="03001234567" required {...field("phone")} onBlur={contactBlur("phone")} hint={ABANDONED_CART_CONSENT_LINE + "."} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="WhatsApp, if different (optional)" type="tel" inputMode="tel" {...field("whatsapp")} />
              <Field label="Email (optional)" type="email" autoComplete="email" {...field("email")} onBlur={contactBlur("email")} />
            </div>
          </Step>
          <Step number={2} title="Delivery" done={deliveryDone}>
            <Field label="Address" autoComplete="street-address" placeholder="House, street, area" required {...field("address")} />
            <Field label="City" autoComplete="address-level2" required {...field("city")} />
            <Field label="Order note (optional)" multiline rows={2} {...(field("note") as object)} />
          </Step>
          <Step number={3} title="Payment" done={contactDone && deliveryDone && methods.length > 0}>
            <fieldset className="flex flex-col gap-3 border-0 p-0">
              <legend className="sr-only">How you will pay</legend>
              {methods.map(({ id, label, text, Icon }) => (
                <label key={id} className={cn("flex min-h-18 cursor-pointer items-center gap-4 rounded-soft border-2 p-4 transition-colors duration-(--duration-fast)", method === id ? "border-foreground bg-secondary text-secondary-foreground" : "border-border hover:border-foreground")}>
                  <RadioMark name="payment" checked={method === id} onChange={() => setPayment(id)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <strong className="text-h4">{label}</strong>
                    <span className="text-small text-muted-foreground">{text}</span>
                  </span>
                  <Icon aria-hidden className="size-6 shrink-0" />
                </label>
              ))}
            </fieldset>
          </Step>

          {flow.orderError ? (
            <div role="alert" className="flex items-start gap-3 rounded-soft border border-destructive p-4">
              <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
              <p className="text-small font-semibold text-destructive">{flow.orderError}</p>
            </div>
          ) : null}
          {flow.blockReason ? (
            <div role="alert" className="flex flex-col items-start gap-1">
              <FieldError>{flow.blockReason}</FieldError>
              <Button asChild variant="link" size="bare">
                <Link href={storePaths.cart}>Go to your cart</Link>
              </Button>
            </div>
          ) : null}
          {Object.values(errors).some(Boolean) ? (
            <p role="alert" className="text-small font-semibold text-destructive">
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
          <Button type="submit" loading={flow.isSubmitting || flow.isChecking} disabled={flow.blockReason !== null || flow.delivery !== "ready"} className="min-h-control w-full text-body">
            {flow.isChecking ? "Checking your order" : flow.isSubmitting ? "Placing your order" : flow.canRetryUnconfirmed ? "Try again" : flow.delivery !== "ready" ? "Place order" : "Place order · " + total}
          </Button>
          <p className="flex items-center justify-center gap-2 text-center text-caption text-muted-foreground">
            <Lock aria-hidden className="size-4 shrink-0" />
            {method === "cod" ? "Nothing to pay now. You pay when your order arrives." : "Your card details are entered on the payment page, not here."}
          </p>
        </form>

        <aside aria-label="Order summary" className={cn("hidden lg:block", STICKY)}>
          <div className={SUMMARY}>
            <h2 className="text-h3">Order summary</h2>
            {summary}
          </div>
          <TrustCues cues={cues} className="mt-3 bg-transparent p-0" />
        </aside>
      </div>
    </div>
  );
}
