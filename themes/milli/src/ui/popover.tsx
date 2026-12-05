"use client";

import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/* shadcn/ui Popover: the filter and sort menus above a product grid. */
export function MenuPopover({ label, badge, align = "start", active = false, children }: { label: ReactNode; badge?: number; align?: "start" | "end"; active?: boolean; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger className={cn("group inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-small font-semibold transition-colors duration-(--duration-fast) hover:border-foreground data-[state=open]:border-foreground", active ? "border-foreground" : "border-border")}>
        {label}
        {badge ? <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-caption text-primary-foreground">{badge}</span> : null}
        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform duration-(--duration-base) group-data-[state=open]:rotate-180" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className="z-(--z-popover) max-h-80 min-w-56 overflow-y-auto rounded-soft border border-border bg-popover p-2 font-sans text-body text-popover-foreground shadow-md duration-(--duration-base) data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
