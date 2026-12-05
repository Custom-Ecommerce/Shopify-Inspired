"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";

/*
 * shadcn/ui Sheet and Dialog (Radix): focus is trapped and returned, Escape and a click outside close, the page behind does not scroll.
 * `side` places it: right (cart), left (menu), bottom (phone filters), center (search, quick view) and full (picture viewer).
 */
const SIDES = {
  right: "inset-y-0 right-0 h-dvh w-full sm:w-[30rem] sm:rounded-s-panel data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
  left: "inset-y-0 left-0 h-dvh w-[92%] max-w-sm rounded-e-panel data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
  bottom: "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-panel data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
  center:
    "inset-0 h-dvh w-full md:inset-auto md:left-1/2 md:top-24 md:h-auto md:max-h-[calc(100dvh-8rem)] md:w-[45rem] md:-translate-x-1/2 md:rounded-panel data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:fade-out-0",
  full: "inset-0 h-dvh w-full data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
} as const;

export function Sheet({ open, onOpenChange, side, title, hideTitle = false, closeButton = true, className, onOpenAutoFocus, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: keyof typeof SIDES;
  title: ReactNode;
  hideTitle?: boolean;
  closeButton?: boolean;
  className?: string;
  onOpenAutoFocus?: (event: Event) => void;
  children: ReactNode;
}) {
  /*
   * These sheets open from state, not from a Dialog.Trigger, so Radix has nothing to give focus back to. Remember what had focus when the sheet opened
   * (this runs before the sheet takes focus) and return there on close.
   */
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null;
  }, [open]);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-overlay) bg-overlay duration-(--duration-slow) data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener.current?.isConnected) opener.current.focus();
          }}
          className={cn("fixed z-(--z-overlay) flex flex-col overflow-hidden bg-popover font-sans text-body text-popover-foreground shadow-lg outline-none duration-(--duration-slow) ease-out-soft data-[state=open]:animate-in data-[state=closed]:animate-out", SIDES[side], className)}
        >
          <Dialog.Title className={hideTitle ? "sr-only" : "flex min-h-18 shrink-0 items-center gap-2 border-b border-border ps-4 pe-18 font-heading text-h3 md:ps-6"}>{title}</Dialog.Title>
          {closeButton ? (
            <Dialog.Close aria-label="Close" className="absolute end-3 top-3.5 z-(--z-raised) inline-flex size-11 items-center justify-center rounded-full bg-popover/85 text-popover-foreground transition-colors duration-(--duration-fast) hover:bg-accent">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          ) : null}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
