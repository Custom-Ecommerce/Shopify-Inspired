"use client";

import Link from "next/link";
import { useEffect } from "react";
import { storePaths, useCart, type CartLineVM } from "@markaz/storefront-data";
import { useCartCheck, useCartQuote, useCodAvailable } from "@markaz/storefront-data/client";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { CartLineRow, DiscountCode, FreeDelivery, quotedLine, RemovedNote, useUndoRemove } from "./cart-parts";
import { CartSuggestions } from "./cart-suggestions";
import { ContinueShopping, Notice } from "./states";
import { useNoor } from "./store-context";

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
    <Sheet open={open} onOpenChange={onOpenChange} side="right" title={"Cart (" + cart.itemCount + ")"}>
      <RemovedNote line={undo.removed} onUndo={undo.undo} className="shrink-0 px-5 pt-3 empty:hidden" />
      {cart.isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center" onClick={(event) => (event.target as HTMLElement).closest("a") && close()}>
          <Notice title="Your cart is empty" action={<ContinueShopping />}>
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
  const { store } = useNoor();
  const cod = useCodAvailable();
  const { quote, status } = useCartQuote({ enabled: open });
  const check = useCartCheck(open);
  const discount = quote && quote.discount.amount > 0 ? quote.discount : null;
  // The button carries what the goods cost; delivery and tax are added at checkout, where the city is known.
  const goods = discount ? null : cart.subtotal;
  return (
    <>
      <FreeDelivery threshold={store?.freeDeliveryOver} quote={quote} fallback={cart.subtotal} className="mx-5 shrink-0 py-4" />
      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        <ul>
          {check.notices.map((notice) => (
            <li key={notice} role="status" className="mt-3 bg-muted px-3 py-2 text-small">
              {notice}
            </li>
          ))}
          {cart.lines.map((line) => (
            <CartLineRow key={line.id} line={line} total={quotedLine(quote, line)?.lineTotal ?? line.lineTotal} notice={check.noticeFor(line.variantId)} onNavigate={onNavigate} onRemove={onRemove} />
          ))}
        </ul>
        <div className="pb-3">
          <CartSuggestions onNavigate={onNavigate} />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-t border-border px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <DiscountCode stored={cart.discountCode} applied={quote?.discountCode ?? null} error={quote?.discountError ?? null} onApply={cart.setDiscountCode} />
        {discount ? (
          <p className="flex justify-between gap-3 text-small">
            <span className="text-muted-foreground">Discount</span>
            <span className="tabular-nums">-{discount.formatted}</span>
          </p>
        ) : null}
        <p className="text-caption text-muted-foreground">{status === "unavailable" ? "We could not check prices just now. They are confirmed at checkout." : cod ? "Cash on delivery available. Delivery and tax at checkout." : "Delivery and tax at checkout"}</p>
        {check.blockReason ? (
          <>
            <Button disabled>Check out</Button>
            <p role="alert" className="text-small text-destructive">
              {check.blockReason}
            </p>
          </>
        ) : (
          <Button asChild>
            <Link href={storePaths.checkout} onClick={onNavigate}>
              Check out{goods ? <span aria-hidden> ·</span> : null} {goods ? goods.formatted : null}
            </Link>
          </Button>
        )}
        <Link href={storePaths.cart} onClick={onNavigate} className="inline-flex min-h-11 items-center self-center text-small n-link">
          View cart
        </Link>
      </div>
    </>
  );
}
