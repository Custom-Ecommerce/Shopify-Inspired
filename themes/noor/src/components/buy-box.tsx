"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { initialSelection, toggleOption, toVariantSelectionVM, useCart, type ProductDetailVM, type VariantBlock, swatchPictures } from "@markaz/storefront-data";
import { smallOf } from "../lib/assets";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";
import { FieldError } from "../ui/field";
import { Badge } from "./badge";
import { Price } from "./price";
import { QuantityStepper } from "./quantity";

/*
 * Choosing options and buying, shared by the product page, the sticky bar and quick view. The variant rules come from the shared view model
 * (toVariantSelectionVM): this only draws them. Nothing is preselected when there is a choice: a shopper must never get a size they did not pick.
 * Pressing "Add to cart" before choosing does not fail silently: it says what is missing and goes there.
 */
export const BLOCK_LABELS: Record<VariantBlock, string> = { choose_options: "Choose options", out_of_stock: "Sold out", preview_only: "Preview only" };

const ADDED_MS = 1600;

export function useBuy(product: ProductDetailVM) {
  const [selected, setSelected] = useState<Array<string | null>>(() => initialSelection(product));
  const [qty, setQty] = useState(1);
  const [asked, setAsked] = useState(0);
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const view = toVariantSelectionVM(product, selected);
  // When nothing at all can be bought, say "Sold out" at once instead of asking the shopper to choose options first.
  const selection = view.block === "choose_options" && product.availability === "out_of_stock" ? { ...view, block: "out_of_stock" as const } : view;
  const missing = selection.options.filter((option) => !option.values.some((value) => value.selected)).map((option) => option.name);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), ADDED_MS);
    return () => window.clearTimeout(timer);
  }, [added]);

  return {
    selection,
    qty,
    setQty,
    added,
    /** Names of the options still to choose, once the shopper has pressed Add without them. */
    prompt: asked > 0 && selection.block === "choose_options" ? missing : [],
    asked,
    toggle: (index: number, value: string) => setSelected((current) => toggleOption(current, index, value)),
    /** True when the line was added. */
    addToCart(): boolean {
      if (selection.block === "choose_options") {
        setAsked((count) => count + 1);
        return false;
      }
      if (selection.block !== null || !selection.variant) return false;
      const variant = product.options.length > 0 ? { id: selection.variant.id, title: selection.variant.title, price: selection.variant.price } : undefined;
      const done = add(variant ? product : { ...product, defaultVariantId: selection.variant.id, hasVariants: false }, qty, variant);
      if (done) setAdded(true);
      return done;
    },
  };
}
export type Buy = ReturnType<typeof useBuy>;

export function BuyPrice({ product, buy }: { product: ProductDetailVM; buy: Buy }) {
  const { selection } = buy;
  return (
    <div className="flex flex-wrap items-center gap-3" aria-live="polite">
      <Price price={selection.price} compareAt={selection.compareAt} from={selection.priceFrom} size="lg" />
      {selection.discountPercent > 0 ? <Badge tone="sale">Save {selection.discountPercent}%</Badge> : null}
      {product.previewLabel ? <Badge tone="quiet">{product.previewLabel}</Badge> : null}
    </div>
  );
}

export function OptionPickers({ product, buy, idPrefix = "buy" }: { product: ProductDetailVM; buy: Buy; idPrefix?: string }) {
  const root = useRef<HTMLDivElement>(null);
  // Take the keyboard (and the view) to the first option still to choose.
  useEffect(() => {
    if (buy.asked === 0) return;
    const first = root.current?.querySelector<HTMLElement>("fieldset[data-missing] button");
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [buy.asked]);

  if (buy.selection.options.length === 0) return null;
  return (
    <div ref={root} className="flex flex-col gap-5">
      {buy.selection.options.map((option, index) => {
        const pictures = swatchPictures(product, index);
        const chosen = option.values.find((value) => value.selected)?.value;
        const needed = buy.prompt.includes(option.name);
        const errorId = idPrefix + "-option-" + index;
        return (
          <fieldset key={option.name} data-missing={needed || undefined} aria-describedby={needed ? errorId : undefined} className="min-w-0 border-0 p-0">
            <legend className="pb-2 text-small">
              {option.name}
              {chosen ? (
                <span dir="auto" className="ps-2 text-muted-foreground">
                  {chosen}
                </span>
              ) : null}
            </legend>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const unavailable = value.state !== "available";
                const picture = pictures?.get(value.value);
                const label = value.value + (value.state === "missing" ? " (not available)" : value.state === "out_of_stock" ? " (sold out)" : "");
                return (
                  <button
                    key={value.value}
                    type="button"
                    aria-pressed={value.selected}
                    aria-label={label}
                    title={label}
                    onClick={() => buy.toggle(index, value.value)}
                    className={cn(
                      "relative transition-[background-color,color,border-color,box-shadow] duration-(--duration-fast)",
                      picture
                        ? cn("size-11 rounded-full p-2 active:opacity-70", value.selected ? "[&>span]:outline-1 [&>span]:outline-offset-3 [&>span]:outline-foreground [&>span]:outline-solid" : "[&>span]:hover:outline-1 [&>span]:hover:outline-offset-3 [&>span]:hover:outline-input [&>span]:hover:outline-solid")
                        : cn("h-11 min-w-11 overflow-hidden border-b px-2 text-small active:bg-accent", value.selected ? "border-b-2 border-foreground" : "border-border hover:border-input", needed && "border-destructive"),
                      unavailable && !value.selected && "text-muted-foreground",
                    )}
                  >
                    {picture ? (
                      <span className="block size-full overflow-hidden rounded-full">
                        <img src={smallOf(picture)} alt="" width={28} height={28} className={cn("size-full origin-[50%_55%] scale-[2.6] object-cover", unavailable && "opacity-45")} />
                      </span>
                    ) : (
                      <span dir="auto">{value.value}</span>
                    )}
                    {/* A line through the corner: sold out is said by shape, not by colour alone. */}
                    {unavailable ? <span aria-hidden className="pointer-events-none absolute start-[10%] top-1/2 h-px w-4/5 -rotate-30 bg-current" /> : null}
                  </button>
                );
              })}
            </div>
            {needed ? (
              <div role="alert" className="pt-2">
                <FieldError id={errorId}>Choose a {option.name.toLocaleLowerCase()} to continue.</FieldError>
              </div>
            ) : null}
          </fieldset>
        );
      })}
    </div>
  );
}

function Stock({ buy }: { buy: Buy }) {
  const { stock } = buy.selection;
  const tone = stock.status === "out_of_stock" ? "text-destructive" : stock.status === "low_stock" ? "text-warning" : "text-success";
  return (
    <p role="status" className={cn("flex items-center gap-2 text-small", tone)}>
      <span aria-hidden className="size-2 rounded-full bg-current" />
      {stock.label}
    </p>
  );
}

export function BuyButtons({ buy, onAdded, buttonRef }: { buy: Buy; onAdded: () => void; buttonRef?: React.Ref<HTMLDivElement> }) {
  const { selection } = buy;
  const blocked = selection.block === "out_of_stock" || selection.block === "preview_only";
  return (
    <div className="flex flex-col gap-3">
      <Stock buy={buy} />
      <div ref={buttonRef} className="flex flex-wrap gap-3">
        {blocked ? null : <QuantityStepper value={buy.qty} onChange={buy.setQty} label="this product" />}
        <Button
          className="min-w-48 flex-1"
          disabled={blocked}
          onClick={() => {
            if (buy.addToCart()) onAdded();
          }}
        >
          {!blocked && buy.added ? <Check aria-hidden className="size-4" /> : null}
          {blocked && selection.block ? BLOCK_LABELS[selection.block] : buy.added ? "Added" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}
