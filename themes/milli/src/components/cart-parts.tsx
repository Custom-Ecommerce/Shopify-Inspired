"use client";

import { Check, ChevronDown, PackageCheck, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { freeDeliveryProgress, storePaths, taxLineLabel, useCart, type CartLineNotice, type CartLineVM, type CartQuoteVM, type Money, type TaxLineVM } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { fieldClass, FieldError } from "../ui/field";
import { Picture } from "./picture";
import { QuantityStepper } from "./quantity";

/** The server's line for a cart line, when it has answered. */
export function quotedLine(quote: CartQuoteVM | null, line: CartLineVM) {
  return quote?.lines.find((item) => item.variantId?.toLowerCase() === line.variantId.toLowerCase() && item.productId.toLowerCase() === line.productId.toLowerCase()) ?? null;
}

/**
 * Removing a line can be taken back, exactly as it was. The offer is shown in the cart itself (not in a toast), so it is inside the drawer's keyboard trap
 * and stays until the shopper moves on.
 */
export function useUndoRemove() {
  const { add, remove } = useCart();
  const [removed, setRemoved] = useState<CartLineVM | null>(null);
  return {
    removed,
    remove(line: CartLineVM) {
      remove(line.id);
      setRemoved(line);
    },
    undo() {
      if (!removed) return;
      add(
        { id: removed.productId, slug: removed.slug, title: removed.title, image: removed.image, price: removed.unitPrice, defaultVariantId: removed.variantId, hasVariants: false },
        removed.qty,
        removed.variantTitle ? { id: removed.variantId, title: removed.variantTitle, price: removed.unitPrice } : undefined,
      );
      setRemoved(null);
    },
    forget: () => setRemoved(null),
  };
}

export function RemovedNote({ line, onUndo, className }: { line: CartLineVM | null; onUndo: () => void; className?: string }) {
  return (
    <div role="status" className={className}>
      {line ? (
        <p className="flex items-center justify-between gap-3 rounded-field bg-muted ps-3 pe-1 text-small animate-rise">
          <span dir="auto" className="min-w-0 truncate py-2">
            Removed {line.title}
          </span>
          <button type="button" onClick={onUndo} className="min-h-11 shrink-0 rounded-field px-3 font-bold underline underline-offset-4">
            Undo
          </button>
        </p>
      ) : null}
    </div>
  );
}

export function CartLineRow({ line, total, notice, large = false, onNavigate, onRemove }: { line: CartLineVM; total: Money; notice: CartLineNotice | null; large?: boolean; onNavigate?: () => void; onRemove: (line: CartLineVM) => void }) {
  const { setQty } = useCart();
  const image = line.image ? { ...line.image, url: large ? line.image.url : smallOf(line.image.url) } : null;
  return (
    <li className="flex gap-4 border-b border-border py-4 last:border-b-0">
      <Link href={storePaths.product(line.slug)} onClick={onNavigate} className={cn("block shrink-0 self-start", large ? "w-24 md:w-28" : "w-20")} tabIndex={-1} aria-hidden>
        <Picture image={image} label={line.title} sizes="112px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <Link href={storePaths.product(line.slug)} onClick={onNavigate} dir="auto" className="line-clamp-2 text-h4 underline-offset-4 hover:underline">
            {line.title}
          </Link>
          <span className="shrink-0 text-price tabular-nums">{total.formatted}</span>
        </div>
        <p className="text-small text-muted-foreground">
          {line.variantTitle ? <span dir="auto">{line.variantTitle} · </span> : null}
          {line.unitPrice.formatted} each
        </p>
        {notice ? <p className={cn("text-small font-semibold", notice.tone === "blocked" ? "text-destructive" : "text-warning")}>{notice.text}</p> : null}
        <div className="flex items-center justify-between gap-3 pt-2">
          <QuantityStepper value={line.qty} min={1} size="md" onChange={(qty) => setQty(line.id, qty)} label={line.title} />
          <button type="button" aria-label={"Remove " + line.title} onClick={() => onRemove(line)} className="inline-flex min-h-11 items-center gap-1.5 rounded-field px-2 text-small text-muted-foreground hover:text-foreground">
            <Trash2 aria-hidden className="size-4" />
            <span className="underline underline-offset-4">Remove</span>
          </button>
        </div>
      </div>
    </li>
  );
}

/**
 * The free-delivery bar, a filled track with a running stitch sewn along it: how much more the shopper needs, then a plain "you have it". Amounts come from the store's threshold
 * and the server's quote through freeDeliveryProgress; the theme adds nothing up.
 */
export function FreeDelivery({ threshold, quote, fallback, className }: { threshold: number | null | undefined; quote: CartQuoteVM | null; fallback: Money; className?: string }) {
  const items = quote ? quote.subtotal.amount - quote.discount.amount : fallback.amount;
  const progress = freeDeliveryProgress(threshold, items);
  if (!progress) return null;
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <p aria-live="polite" className="flex items-center gap-2 text-small">
        {progress.reached ? <Check aria-hidden className="size-4 text-success" strokeWidth={3} /> : <PackageCheck aria-hidden className="size-4" />}
        <span>
          {progress.reached ? (
            <strong className="text-success">You have free delivery</strong>
          ) : (
            <>
              Add <strong>{progress.remaining.formatted}</strong> more for free delivery
            </>
          )}
        </span>
      </p>
      <div role="progressbar" aria-label="Free delivery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("flex h-full items-center overflow-hidden rounded-full px-1 transition-[width] duration-(--duration-slow) ease-out-soft", progress.reached ? "bg-success text-success-foreground" : "bg-primary text-primary-foreground")} style={{ width: progress.percent + "%" }}>
          <div className="m-stitch w-full shrink-0 opacity-70" />
        </div>
      </div>
    </div>
  );
}

/** "Discount code" row that opens. The server decides whether a code works. */
export function DiscountCode({ stored, applied, error, onApply }: { stored: string | null; applied: string | null; error: string | null; onApply: (code: string | null) => void }) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const expanded = open || stored !== null;
  return (
    <div className="border-b border-border">
      <button type="button" aria-expanded={expanded} onClick={() => setOpen((value) => !value)} className="flex min-h-12 w-full items-center justify-between gap-3 text-small font-bold">
        <span className="flex items-center gap-2">
          <Tag aria-hidden className="size-4" /> Discount code
        </span>
        <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-(--duration-base)", expanded && "rotate-180")} />
      </button>
      {expanded ? (
        <div className="pb-3 animate-in fade-in-0 slide-in-from-top-1 duration-(--duration-base)">
          {stored ? (
            <p className="flex items-center justify-between gap-2 text-small">
              <span aria-live="polite" className="flex items-center gap-1.5">
                {applied ? <Check aria-hidden className="size-4 text-success" strokeWidth={3} /> : null}
                <strong>{stored}</strong> {applied ? <span className="text-success">applied</span> : error ? "" : "checking"}
              </span>
              <button type="button" onClick={() => onApply(null)} className="min-h-11 underline underline-offset-4">
                Remove code
              </button>
            </p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.trim()) onApply(draft);
                setDraft("");
              }}
              className="flex gap-2"
            >
              <input aria-label="Discount code" value={draft} onChange={(event) => setDraft(event.target.value)} autoCapitalize="characters" className={cn(fieldClass, "min-h-11 min-w-0 flex-1 uppercase")} />
              <Button type="submit" variant="outline" size="md" disabled={!draft.trim()}>
                Apply
              </Button>
            </form>
          )}
          {error ? (
            <div role="alert" className="pt-2">
              <FieldError>{error}</FieldError>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface TotalLine {
  label: string;
  value: string;
}

export function Totals({ rows, total, totalLabel = "Estimated total", dense = false }: { rows: TotalLine[]; total: string; totalLabel?: string; dense?: boolean }) {
  return (
    <dl className={cn("flex flex-col text-small", dense ? "gap-0.5" : "gap-2")}>
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className={cn("tabular-nums", row.value === "Free" && "font-bold text-success")}>{row.value}</dd>
        </div>
      ))}
      <div className={cn("flex items-baseline justify-between gap-4", dense ? "pt-1" : "pt-2")}>
        <dt className="text-h4">{totalLabel}</dt>
        <dd className="text-price-lg tabular-nums">{total}</dd>
      </div>
    </dl>
  );
}

/** The cart's money rows: all from the server's quote, none worked out here. */
export function quoteRows(quote: CartQuoteVM | null, tax: TaxLineVM | null): TotalLine[] {
  if (!quote) return [];
  const rows: TotalLine[] = [{ label: "Subtotal", value: quote.subtotal.formatted }];
  if (quote.discount.amount > 0) rows.push({ label: "Discount", value: "-" + quote.discount.formatted });
  rows.push({ label: "Delivery", value: quote.deliveryCharges.amount > 0 ? quote.deliveryCharges.formatted : "Free" });
  if (tax) rows.push({ label: tax.label || taxLineLabel(null, tax.mode), value: tax.amount.formatted });
  return rows;
}
