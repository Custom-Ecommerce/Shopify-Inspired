"use client";

import { Banknote, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { storePaths, useCart, type CartLineVM } from "@markaz/storefront-data";
import { useCartCheck, useCartQuote, useCodAvailable } from "@markaz/storefront-data/client";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { CartLineRow, DiscountCode, FreeDelivery, quotedLine, quoteRows, RemovedNote, Totals, useUndoRemove } from "./cart-parts";
import { CartSuggestions } from "./cart-suggestions";
import { ContinueShopping, Notice } from "./states";
import { useMilli } from "./store-context";

/** The slide-out cart. The server is asked only while it is open. */
export function CartDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const cart = useCart();
  const undo = useUndoRemove();
  const close = () => onOpenChange(false);
  const forget = undo.forget;
  useEffect(() => {
    if (!open) forget();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      title={
        <>
          Your cart{" "}
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-secondary px-2 font-sans text-caption font-bold text-secondary-foreground">{cart.itemCount}</span>
        </>
      }
    >
      <RemovedNote line={undo.removed} onUndo={undo.undo} className="shrink-0 px-4 pt-3 empty:hidden md:px-6" />
      {cart.isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center" onClick={(event) => (event.target as HTMLElement).closest("a") && close()}>
          <Notice icon={ShoppingBag} title="Your cart is empty" action={<ContinueShopping />}>
            Things you add will wait here.
          </Notice>
        </div>
      ) : (
        <DrawerBody open={open} onNavigate={close} onRemove={undo.remove} />
      )}
    </Sheet>
  );
}

function DrawerBody({ open, onNavigate, onRemove }: { open: boolean; onNavigate: () => void; onRemove: (line: CartLineVM) => void }) {
  const cart = useCart();
  const { store } = useMilli();
  const cod = useCodAvailable();
  const { quote, status } = useCartQuote({ enabled: open });
  const check = useCartCheck(open);
  return (
    <>
      <FreeDelivery threshold={store?.freeDeliveryOver} quote={quote} fallback={cart.subtotal} className="shrink-0 border-b border-border px-4 py-4 md:px-6" />
      <ul className="min-h-0 flex-1 overflow-y-auto px-4 md:px-6">
        {check.notices.map((notice) => (
          <li key={notice} role="status" className="mt-3 rounded-field bg-muted px-3 py-2 text-small">
            {notice}
          </li>
        ))}
        {cart.lines.map((line) => (
          <CartLineRow key={line.id} line={line} total={quotedLine(quote, line)?.lineTotal ?? line.lineTotal} notice={check.noticeFor(line.variantId)} onNavigate={onNavigate} onRemove={onRemove} />
        ))}
        {cart.lines.length <= 2 ? (
          <li className="pt-4 pb-3">
            <CartSuggestions onNavigate={onNavigate} />
          </li>
        ) : null}
      </ul>
      <div className="flex shrink-0 flex-col gap-2.5 border-t border-border bg-surface px-4 pt-0 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-6">
        <DiscountCode stored={cart.discountCode} applied={quote?.discountCode ?? null} error={quote?.discountError ?? null} onApply={cart.setDiscountCode} />
        <Totals dense rows={quoteRows(quote, check.tax)} total={(quote?.total ?? cart.subtotal).formatted} />
        <p className="flex items-center gap-2 text-caption text-muted-foreground">
          {cod ? <Banknote aria-hidden className="size-4 shrink-0 text-foreground" /> : null}
          {status === "unavailable" ? "We could not check prices just now. They are confirmed at checkout." : cod ? "Cash on delivery available" : "Delivery is confirmed with your city"}
        </p>
        {check.blockReason ? (
          <>
            <Button disabled>Check out</Button>
            <p role="alert" className="text-small font-semibold text-destructive">
              {check.blockReason}
            </p>
          </>
        ) : (
          <Button asChild>
            <Link href={storePaths.checkout} onClick={onNavigate}>
              Check out
            </Link>
          </Button>
        )}
        <Button asChild variant="link" size="bare" className="-mt-1 self-center text-small">
          <Link href={storePaths.cart} onClick={onNavigate}>
            View cart
          </Link>
        </Button>
      </div>
    </>
  );
}
