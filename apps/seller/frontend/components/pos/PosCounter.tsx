"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Camera, History, Loader2, Minus, Plus, Search, ShoppingBag, Trash2, Wifi, WifiOff, X } from "lucide-react";
import type { ManagerApproval, PosCatalogProduct, PosCatalogVariant, PosCounterContext, PosReceipt, PosSaleView, PosShift } from "@markaz/contracts/pos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useDashboard } from "@/lib/dashboard-context";
import { formatRs } from "@/lib/format";
import { useOnline } from "@/lib/hooks/use-online";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { jsonInit, posPath, readAnswer } from "@/lib/pos-api";
import {
  EMPTY_CART,
  PAYMENT_METHOD_LABELS,
  addToCart,
  attemptFor,
  cartStorageKey,
  cartTotals,
  discountNeedsPin,
  finishBlockedReason,
  itemCount,
  lineKey,
  maxQtyOf,
  parseCounter,
  parseDiscount,
  parseRupees,
  paymentState,
  removeLine,
  saleBody,
  saleErrorText,
  serializeCounter,
  setQty,
  type Cart,
  type PendingAttempt,
} from "@/lib/pos-cart";
import { ScanBuffer, cameraScanSupported, enterAction } from "@/lib/pos-scanner";
import { storeHref } from "@/lib/store-routes";
import { ApprovalDialog } from "./ApprovalDialog";
import { CameraScanDialog } from "./CameraScanDialog";
import { CloseShiftDialog, OpenShiftScreen } from "./ShiftScreens";
import { RecentSalesSheet } from "./RecentSalesSheet";
import { SaleDonePanel } from "./SaleDonePanel";

/**
 * Sprint 10 (S10-B4, EP-34.US04): the counter. Full screen over the dashboard (Exit POS goes back). Search on the left keeps the focus, so a USB scanner's
 * code lands there and Enter adds the item; the cart, the payment and Finish on the right (a bottom drawer on a phone). No offline selling (D-124): without a
 * connection Finish is disabled and the cart stays on this device. One Idempotency-Key per attempt, sent again on a retry, so a sale is never made twice.
 *
 * Keys: F2 search, F4 cash received, F9 or Ctrl+Enter finish, Esc clears the search.
 */

type Done = { sale: PosSaleView; receipt: PosReceipt };
type Notice = { tone: "error" | "info"; text: string } | null;

export function PosCounter() {
  const { storeId, user, activeStore } = useDashboard();
  const storeFetch = useStoreFetch();
  const online = useOnline();
  const userId = String(user.id ?? "");
  const storageKey = cartStorageKey(storeId, userId);

  const [ctx, setCtx] = useState<PosCounterContext | null>(null);
  const [ctxError, setCtxError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [pending, setPending] = useState<PendingAttempt | null>(null);
  /** The last Finish got no answer: until it is answered the cart cannot change (a changed cart would be a new key, a possible second sale). */
  const [uncertain, setUncertain] = useState(false);
  const [restored, setRestored] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PosCatalogProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [discountText, setDiscountText] = useState("");
  const [cashText, setCashText] = useState("");
  const [splitOpen, setSplitOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const cashRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef(new ScanBuffer());
  const finishingRef = useRef(false);
  const cartRef = useRef<Cart>(EMPTY_CART);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const loadContext = useCallback(async () => {
    setCtxError(null);
    const answer = await readAnswer<PosCounterContext>(storeFetch(posPath(storeId, "context"), { cache: "no-store" }));
    if (answer.ok && answer.data) setCtx(answer.data);
    else setCtxError(answer.status === 403 ? "Your role in this store cannot use the counter." : answer.status === 0 ? "Could not reach the server. Check the connection and try again." : (answer.message ?? "The counter could not be loaded."));
  }, [storeFetch, storeId]);

  useEffect(() => {
    void loadContext();
    setCameraReady(cameraScanSupported());
  }, [loadContext]);

  // The cart (and a finish whose answer never came) survive a reload. Never a PIN.
  useEffect(() => {
    const kept = parseCounter(window.localStorage.getItem(storageKey));
    setCart(kept.cart);
    setPending(kept.pending);
    setUncertain(kept.pending !== null);
    if (kept.cart.discount) {
      setDiscountType(kept.cart.discount.type);
      setDiscountText(String(kept.cart.discount.value));
    }
    setRestored(true);
  }, [storageKey]);

  useEffect(() => {
    if (!restored) return;
    try {
      if (cart.lines.length === 0 && pending === null) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, serializeCounter(cart, pending));
    } catch {
      // A full or blocked storage only loses the reload safety; the counter keeps working.
    }
  }, [cart, pending, restored, storageKey]);

  const focusSearch = useCallback(() => {
    if (!approvalOpen && !closeOpen && !cameraOpen && !recentOpen) searchRef.current?.focus();
  }, [approvalOpen, closeOpen, cameraOpen, recentOpen]);

  useEffect(() => {
    if (ctx?.openShift && !done) focusSearch();
  }, [ctx?.openShift, done, focusSearch]);

  // Search as the cashier types (a short wait so a scan does not send a request per key).
  useEffect(() => {
    const q = query.trim();
    let alive = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const answer = await readAnswer<{ products: PosCatalogProduct[] }>(storeFetch(`${posPath(storeId, "products")}?q=${encodeURIComponent(q)}`, { cache: "no-store" }));
      if (!alive) return;
      setSearching(false);
      if (answer.ok && answer.data) setResults(answer.data.products);
    }, q === "" ? 0 : 180);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [query, storeFetch, storeId]);

  const totals = useMemo(() => cartTotals(cart, ctx?.tax ?? null), [cart, ctx?.tax]);
  const payment = useMemo(() => paymentState(cart, totals.total), [cart, totals.total]);
  const blocked = finishBlockedReason({ online, busy, shiftOpen: Boolean(ctx?.openShift), cart, payment });
  const locked = uncertain || busy;

  const edit = useCallback(
    (next: (current: Cart) => Cart) => {
      if (locked) {
        setNotice({ tone: "info", text: "Finish the last sale first: press Finish to check it." });
        return;
      }
      setCart(next);
    },
    [locked],
  );

  const add = useCallback(
    (product: PosCatalogProduct, variant: PosCatalogVariant) => {
      if (locked) {
        setNotice({ tone: "info", text: "Finish the last sale first: press Finish to check it." });
        return;
      }
      setDone(null);
      // From the ref, not the render's copy: two scans in a row each see the other's line.
      const result = addToCart(cartRef.current, product, variant);
      cartRef.current = result.cart;
      setCart(result.cart);
      setNotice(result.problem ? { tone: "error", text: result.problem } : null);
    },
    [locked],
  );

  /** Enter in the search box: an exact barcode or SKU (or the only match) goes into the cart. */
  const submitCode = useCallback(
    async (code: string, scanned: boolean) => {
      const q = code.trim();
      if (q === "") return;
      const answer = await readAnswer<{ products: PosCatalogProduct[] }>(storeFetch(`${posPath(storeId, "products")}?q=${encodeURIComponent(q)}`, { cache: "no-store" }));
      if (!answer.ok || !answer.data) {
        setNotice({ tone: "error", text: answer.status === 0 ? "Could not reach the server to look up the code." : "The search did not work. Try again." });
        return;
      }
      const action = enterAction(answer.data.products, q, scanned);
      if (action.kind === "add") {
        add(action.product, action.variant);
        setQuery("");
      } else if (action.kind === "not_found") {
        setNotice({ tone: "error", text: action.message });
        setQuery("");
      } else {
        setResults(answer.data.products);
      }
      searchRef.current?.focus();
    },
    [add, storeFetch, storeId],
  );

  const finish = useCallback(
    async (approval?: ManagerApproval) => {
      if (finishingRef.current) return; // a double click is one attempt
      if (finishBlockedReason({ online, busy: false, shiftOpen: Boolean(ctx?.openShift), cart, payment }) !== null) return;
      if (!approval && discountNeedsPin(cart, ctx?.discountLimitPercent ?? 0)) {
        setApprovalError(null);
        setApprovalOpen(true);
        return;
      }
      finishingRef.current = true;
      setBusy(true);
      setNotice(null);
      // After a lost answer the very same body goes again (not rebuilt: a price that changed since would make it another sale under a new key).
      const attempt = uncertain && pending ? pending : attemptFor(pending, saleBody(cart, totals.total));
      setPending(attempt);
      const answer = await readAnswer<Done>(
        storeFetch(posPath(storeId, "sales"), jsonInit("POST", approval ? { ...attempt.body, approval } : attempt.body, { "Idempotency-Key": attempt.key })),
      );
      finishingRef.current = false;
      setBusy(false);
      if (answer.ok && answer.data) {
        setDone(answer.data);
        setCart(EMPTY_CART);
        setPending(null);
        setUncertain(false);
        setDiscountText("");
        setCashText("");
        setSplitOpen(false);
        setApprovalOpen(false);
        setCartOpen(false);
        return;
      }
      if (answer.status === 0 || answer.status >= 500) {
        // No answer (or the server failed mid-way): the sale may exist. Keep the key and the cart; the next Finish asks again with the same key.
        setUncertain(true);
        setNotice({ tone: "error", text: saleErrorText(0, null, null) });
        return;
      }
      setUncertain(false);
      if (answer.code === "POS_APPROVAL_REQUIRED" || answer.code === "PIN_INVALID" || answer.code === "PIN_LOCKED" || answer.code === "PIN_NOT_SET") {
        setApprovalError(answer.code === "POS_APPROVAL_REQUIRED" ? null : saleErrorText(answer.status, answer.code, answer.message));
        setApprovalOpen(true);
        return;
      }
      setApprovalOpen(false);
      setNotice({ tone: "error", text: saleErrorText(answer.status, answer.code, answer.message) });
      if (answer.code === "SHIFT_NOT_OPEN") void loadContext();
    },
    [cart, ctx?.discountLimitPercent, ctx?.openShift, loadContext, online, payment, pending, storeFetch, storeId, totals.total, uncertain],
  );

  // Counter keys. A printable key typed while nothing is focused goes to the search box (a scanner never needs a click first).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (event.key === "F2") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === "F4") {
        event.preventDefault();
        cashRef.current?.focus();
      } else if (event.key === "F9" || (event.key === "Enter" && (event.ctrlKey || event.metaKey))) {
        event.preventDefault();
        void finish();
      } else if (!typing && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        focusSearch();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish, focusSearch]);

  function onSearchKey(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setQuery("");
      scanRef.current.reset();
      return;
    }
    const result = scanRef.current.push(event.key, event.timeStamp || performance.now());
    if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      void submitCode(event.currentTarget.value, result?.scanned ?? false);
    }
  }

  function applyDiscount(type: "percent" | "amount", text: string) {
    setDiscountType(type);
    setDiscountText(text);
    const parsed = parseDiscount(type, text);
    if (!parsed.problem) edit((current) => ({ ...current, discount: parsed.discount }));
  }

  function setCash(text: string) {
    setCashText(text);
    const amount = parseRupees(text);
    edit((current) => {
      const others = current.payments.filter((p) => p.method !== "cash");
      return { ...current, payments: amount && amount > 0 ? [{ method: "cash", amount }, ...others] : others };
    });
  }

  function setOther(method: "card" | "jazzcash" | "easypaisa" | "other", text: string) {
    const amount = parseRupees(text);
    edit((current) => {
      const rest = current.payments.filter((p) => p.method !== method);
      return { ...current, payments: amount && amount > 0 ? [...rest, { method, amount }] : rest };
    });
  }

  const exitHref = storeHref(storeId, "/");

  if (ctxError) {
    return (
      <CounterFrame exitHref={exitHref} title={activeStore.name} online={online}>
        <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-4 p-6 text-center">
          <p className="text-base">{ctxError}</p>
          <Button className="h-12 px-6" onClick={() => void loadContext()}>
            Try again
          </Button>
        </div>
      </CounterFrame>
    );
  }
  if (!ctx) {
    return (
      <CounterFrame exitHref={exitHref} title={activeStore.name} online={online}>
        <p className="mt-16 flex items-center justify-center gap-2 text-muted-foreground" aria-busy="true">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Opening the counter…
        </p>
      </CounterFrame>
    );
  }
  if (!ctx.openShift) {
    return (
      <CounterFrame exitHref={exitHref} title={ctx.storeName} online={online}>
        <OpenShiftScreen storeId={storeId} onOpened={(shift: PosShift) => setCtx({ ...ctx, openShift: shift })} />
      </CounterFrame>
    );
  }

  const shift = ctx.openShift;
  const count = itemCount(cart);
  const discountProblem = parseDiscount(discountType, discountText).problem;
  const otherPayments = cart.payments.filter((p) => p.method !== "cash");

  const renderCart = (prefix: "side" | "drawer") => (
    <section aria-label="Cart and payment" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {cart.lines.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <ShoppingBag className="size-8" aria-hidden="true" />
            <p>Scan a barcode or tap a product to start a sale.</p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y">
            {cart.lines.map((line) => {
              const key = lineKey(line);
              return (
                <li key={key} className="flex flex-col gap-2 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium" dir="auto">
                        {line.title}
                      </p>
                      <p className="text-sm text-muted-foreground" dir="auto">
                        {[line.variantTitle, formatRs(line.unitPrice)].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">{formatRs(line.unitPrice * line.qty)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" className="size-12" aria-label={`One less ${line.title}`} disabled={locked} onClick={() => edit((c) => setQty(c, key, line.qty - 1))}>
                      <Minus aria-hidden="true" />
                    </Button>
                    <Input
                      className="h-12 w-20 text-center text-base tabular-nums"
                      inputMode="numeric"
                      aria-label={`Quantity of ${line.title}`}
                      value={String(line.qty)}
                      disabled={locked}
                      onChange={(event) => {
                        const n = parseRupees(event.target.value);
                        if (n !== null) edit((c) => setQty(c, key, n));
                      }}
                    />
                    <Button
                      variant="outline"
                      className="size-12"
                      aria-label={`One more ${line.title}`}
                      disabled={locked || line.qty >= maxQtyOf(line)}
                      onClick={() => edit((c) => setQty(c, key, line.qty + 1))}
                    >
                      <Plus aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" className="ml-auto size-12" aria-label={`Remove ${line.title}`} disabled={locked} onClick={() => edit((c) => removeLine(c, key))}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t bg-card px-4 py-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${prefix}-discount`}>Discount</Label>
            <div className="flex">
              <Input
                id={`${prefix}-discount`}
                className="h-12 rounded-r-none text-base"
                inputMode="numeric"
                placeholder="0"
                value={discountText}
                disabled={locked}
                aria-invalid={discountProblem ? true : undefined}
                onChange={(event) => applyDiscount(discountType, event.target.value)}
              />
              <Button
                variant="outline"
                className="h-12 w-14 rounded-l-none border-l-0 text-base"
                disabled={locked}
                aria-label={discountType === "percent" ? "Discount in percent. Switch to rupees" : "Discount in rupees. Switch to percent"}
                onClick={() => applyDiscount(discountType === "percent" ? "amount" : "percent", discountText)}
              >
                {discountType === "percent" ? "%" : "Rs"}
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${prefix}-phone`}>Customer phone</Label>
            <Input
              id={`${prefix}-phone`}
              className="h-12 text-base"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="Optional"
              value={cart.customerPhone}
              disabled={locked}
              onChange={(event) => edit((c) => ({ ...c, customerPhone: event.target.value.slice(0, 20) }))}
            />
          </div>
        </div>
        {discountProblem ? <p className="text-sm text-destructive">{discountProblem}</p> : null}
        {totals.discount > 0 && discountNeedsPin(cart, ctx.discountLimitPercent) ? (
          <p className="text-sm text-muted-foreground">Above {ctx.discountLimitPercent}%: a manager PIN is asked at Finish.</p>
        ) : null}

        <dl className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatRs(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 ? (
            <div className="flex justify-between">
              <dt>Discount</dt>
              <dd className="tabular-nums">-{formatRs(totals.discount)}</dd>
            </div>
          ) : null}
          {totals.taxAmount > 0 ? (
            <div className="flex justify-between">
              <dt>
                {ctx.tax.label} {ctx.tax.ratePercent}%{totals.taxIncluded ? " (included)" : ""}
              </dt>
              <dd className="tabular-nums">{formatRs(totals.taxAmount)}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between pt-1">
            <dt className="text-base font-medium">Total</dt>
            <dd className="text-4xl font-semibold tabular-nums" aria-live="polite">
              {formatRs(totals.total)}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col gap-1">
          <Label htmlFor={`${prefix}-cash`}>Cash received</Label>
          <Input
            id={`${prefix}-cash`}
            ref={prefix === "side" ? cashRef : undefined}
            className="h-12 text-lg tabular-nums"
            inputMode="numeric"
            placeholder={otherPayments.length > 0 ? "0" : `${totals.total} (exact)`}
            value={cashText}
            disabled={locked}
            onChange={(event) => setCash(event.target.value)}
          />
        </div>
        <button type="button" className="min-h-12 self-start text-sm font-medium underline underline-offset-4" onClick={() => setSplitOpen((open) => !open)} aria-expanded={splitOpen}>
          {splitOpen ? "Hide other payments" : "Record other payments taken: card, JazzCash, Easypaisa"}
        </button>
        {splitOpen ? (
          <div className="grid grid-cols-2 gap-3">
            {(["card", "jazzcash", "easypaisa", "other"] as const).map((method) => (
              <div key={method} className="flex flex-col gap-1">
                <Label htmlFor={`${prefix}-pay-${method}`}>{PAYMENT_METHOD_LABELS[method]}</Label>
                <Input
                  id={`${prefix}-pay-${method}`}
                  className="h-12 text-base tabular-nums"
                  inputMode="numeric"
                  placeholder="0"
                  disabled={locked}
                  defaultValue={String(cart.payments.find((p) => p.method === method)?.amount ?? "")}
                  onChange={(event) => setOther(method, event.target.value)}
                />
              </div>
            ))}
          </div>
        ) : null}

        <div
          className={payment.ok && payment.change > 0 ? "rounded-lg bg-accent px-4 py-3 text-accent-foreground" : "rounded-lg bg-muted/50 px-4 py-3"}
          role="status"
          aria-live="polite"
        >
          {cart.lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">The change shows here.</p>
          ) : payment.ok ? (
            <p className="flex items-baseline justify-between">
              <span className="font-medium">Change</span>
              <span className="text-4xl font-semibold tabular-nums">{formatRs(payment.change)}</span>
            </p>
          ) : (
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-sm">{payment.message}</span>
              {payment.due > 0 ? <span className="text-2xl font-semibold tabular-nums">{formatRs(payment.due)} due</span> : null}
            </p>
          )}
        </div>

        {uncertain ? (
          <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3 text-sm">
            <p>The last Finish got no answer. Press Finish to check it: the same sale is never made twice.</p>
            <button
              type="button"
              className="min-h-12 self-start font-medium underline underline-offset-4"
              onClick={() => {
                if (window.confirm("Only do this if Recent sales shows the sale was NOT saved. Keep editing this cart?")) {
                  setPending(null);
                  setUncertain(false);
                }
              }}
            >
              It was not saved: keep editing
            </button>
          </div>
        ) : null}

        <Button className="h-14 text-lg" disabled={blocked !== null} onClick={() => void finish()} aria-describedby={`${prefix}-finish-why`}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {uncertain && !busy ? "Finish (check the last sale)" : "Finish sale"}
        </Button>
        <p id={`${prefix}-finish-why`} className="min-h-5 text-sm text-muted-foreground" role={online ? undefined : "alert"}>
          {blocked ?? "F9 or Ctrl+Enter"}
        </p>
      </div>
    </section>
  );

  return (
    <CounterFrame
      exitHref={exitHref}
      title={ctx.storeName}
      online={online}
      shift={shift}
      onCloseShift={() => setCloseOpen(true)}
      onRecent={() => setRecentOpen(true)}
    >
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Search and products */}
        <section aria-label="Products" className="flex min-h-0 flex-1 flex-col gap-3 p-4 pb-28 md:pb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                ref={searchRef}
                type="search"
                className="h-14 pl-10 text-lg"
                placeholder="Scan a barcode, or search by name or SKU"
                aria-label="Scan or search products"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onSearchKey}
              />
            </div>
            {cameraReady ? (
              <Button variant="outline" className="size-14" aria-label="Scan with the camera" onClick={() => setCameraOpen(true)}>
                <Camera aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          {notice ? (
            <div className={notice.tone === "error" ? "flex items-start justify-between gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive" : "flex items-start justify-between gap-3 rounded-lg bg-muted/60 p-3 text-sm"} role="alert">
              <span>{notice.text}</span>
              <button type="button" className="-m-2 p-2" aria-label="Dismiss" onClick={() => setNotice(null)}>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {done ? (
            <SaleDonePanel storeId={storeId} done={done} onNext={() => {
              setDone(null);
              searchRef.current?.focus();
            }} />
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {searching && results.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Searching…
              </p>
            ) : results.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                {query.trim() === "" ? "No products are set to sell at the counter yet. Choose POS or both on a product's sales channels." : `Nothing matches “${query.trim()}”.`}
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {results.flatMap((product) =>
                  product.variants.map((variant) => {
                    const out = variant.stock !== null && variant.stock <= 0;
                    return (
                      <li key={`${product.productId}|${variant.variantId}`}>
                        <button
                          type="button"
                          disabled={out || locked}
                          onClick={() => {
                            add(product, variant);
                            searchRef.current?.focus();
                          }}
                          className="flex min-h-16 w-full items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium" dir="auto">
                              {product.title}
                            </span>
                            <span className="block text-sm text-muted-foreground" dir="auto">
                              {[variant.title !== "Default" ? variant.title : null, variant.sku].filter(Boolean).join(", ") || " "}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-semibold tabular-nums">{formatRs(variant.price)}</span>
                            <span className={out ? "block text-sm text-destructive" : "block text-sm text-muted-foreground"}>
                              {variant.stock === null ? "" : out ? "Out of stock" : `${variant.stock} left`}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  }),
                )}
              </ul>
            )}
          </div>
        </section>

        {/* Cart: a column from tablet width, a bottom drawer on a phone */}
        <aside className="hidden min-h-0 w-full border-l bg-card md:flex md:w-[400px] lg:w-[440px]">{renderCart("side")}</aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card p-3 md:hidden">
        <Button className="h-14 w-full justify-between px-4 text-base" onClick={() => setCartOpen(true)} aria-label={`Open the cart: ${count} items, total ${formatRs(totals.total)}`}>
          <span>Cart ({count})</span>
          <span className="text-xl font-semibold tabular-nums">{formatRs(totals.total)}</span>
        </Button>
      </div>
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="bottom" className="flex h-[92dvh] flex-col p-0 md:hidden">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>Cart</SheetTitle>
          </SheetHeader>
          {renderCart("drawer")}
        </SheetContent>
      </Sheet>

      <ApprovalDialog
        open={approvalOpen}
        approvers={ctx.approvers}
        title="Manager approval"
        description={`This discount is above ${ctx.discountLimitPercent}%. A manager enters their PIN to allow it.`}
        error={approvalError}
        busy={busy}
        onCancel={() => {
          setApprovalOpen(false);
          setApprovalError(null);
        }}
        onApprove={(approval) => void finish(approval)}
      />
      <CloseShiftDialog
        storeId={storeId}
        shift={shift}
        open={closeOpen}
        onOpenChange={setCloseOpen}
        cartHasItems={cart.lines.length > 0 || uncertain}
        onClosed={() => setCtx({ ...ctx, openShift: null })}
      />
      <RecentSalesSheet storeId={storeId} open={recentOpen} onOpenChange={setRecentOpen} approvers={ctx.approvers} />
      {cameraReady ? (
        <CameraScanDialog
          open={cameraOpen}
          onOpenChange={setCameraOpen}
          onCode={(code) => {
            setCameraOpen(false);
            void submitCode(code, true);
          }}
        />
      ) : null}
    </CounterFrame>
  );
}

/** The full-screen frame over the dashboard: store, shift, connection, Recent sales, Close shift and Exit POS. */
function CounterFrame({
  children,
  exitHref,
  title,
  online,
  shift,
  onCloseShift,
  onRecent,
}: {
  children: React.ReactNode;
  exitHref: string;
  title: string;
  online: boolean;
  shift?: PosShift;
  onCloseShift?: () => void;
  onRecent?: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background text-foreground" data-pos-counter="">
      <header className="flex flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold" dir="auto">
            {title}
          </h1>
          {shift ? (
            <p className="truncate text-sm text-muted-foreground" dir="auto">
              {shift.register}, shift since {new Date(shift.openedAt).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" })}
            </p>
          ) : null}
        </div>
        <span
          className={online ? "flex items-center gap-1 text-sm text-muted-foreground" : "flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-1 text-sm font-medium text-destructive"}
          role="status"
        >
          {online ? <Wifi className="size-4" aria-hidden="true" /> : <WifiOff className="size-4" aria-hidden="true" />}
          {online ? "Online" : "Offline"}
        </span>
        {onRecent ? (
          <Button variant="outline" className="h-12 px-3" onClick={onRecent}>
            <History aria-hidden="true" />
            <span className="hidden sm:inline">Recent sales</span>
          </Button>
        ) : null}
        {onCloseShift ? (
          <Button variant="outline" className="h-12 px-3" onClick={onCloseShift}>
            Close shift
          </Button>
        ) : null}
        <Button variant="secondary" className="h-12 px-3" render={<Link href={exitHref} />}>
          Exit POS
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
