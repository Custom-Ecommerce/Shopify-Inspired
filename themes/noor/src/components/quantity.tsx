"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_LINE_QTY } from "@markaz/storefront-data";
import { cn } from "../lib/cn";

/** One hair-line control with 44px steps. At a limit the step is plainly off. */
export function QuantityStepper({ value, onChange, label, min = 1, size = "lg", className }: { value: number; onChange: (value: number) => void; label: string; min?: number; size?: "lg" | "md"; className?: string }) {
  // -my-px: the steps also cover the group's 1px border, so each is a full 44px tall (V-16), with the control the same size as before.
  const step = "inline-flex -my-px w-11 self-stretch items-center justify-center transition-colors duration-(--duration-base) hover:bg-accent active:bg-secondary disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent";
  return (
    <div role="group" aria-label={"Quantity of " + label} className={cn("inline-flex shrink-0 items-stretch border border-input bg-background", size === "lg" ? "h-control" : "h-tap", className)}>
      <button type="button" aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(value - 1)} className={step}>
        <Minus aria-hidden className="size-4" />
      </button>
      <output aria-live="polite" className="inline-flex min-w-8 items-center justify-center text-small tabular-nums">
        {value}
      </output>
      <button type="button" aria-label="Increase quantity" disabled={value >= MAX_LINE_QTY} onClick={() => onChange(value + 1)} className={step}>
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
