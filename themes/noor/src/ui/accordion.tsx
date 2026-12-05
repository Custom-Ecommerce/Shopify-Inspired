"use client";

import { Minus, Plus } from "lucide-react";
import { Accordion as Primitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/* shadcn/ui Accordion (Radix): hair-line rows with a plus that becomes a minus. Product details, filter groups and the phone footer. */
export interface AccordionItem {
  id: string;
  title: ReactNode;
  body: ReactNode;
}

/* idBase: for an accordion that is in the server's HTML. Radix's own ids came out different on the server and in the browser in the storefront (a hydration warning), so such an accordion names its rows itself. */
export function Accordion({ items, defaultOpen = [], className, idBase }: { items: AccordionItem[]; defaultOpen?: string[]; className?: string; idBase?: string }) {
  const ids = (item: string, part: "button" | "panel") => (idBase ? idBase + "-" + item + "-" + part : undefined);
  const named = (item: string) => (idBase ? { id: ids(item, "button"), "aria-controls": ids(item, "panel") } : {});
  const panel = (item: string) => (idBase ? { id: ids(item, "panel"), "aria-labelledby": ids(item, "button") } : {});
  return (
    <Primitive.Root type="multiple" defaultValue={defaultOpen} className={cn("border-t border-border", className)}>
      {items.map((item) => (
        <Primitive.Item key={item.id} value={item.id} className="border-b border-border">
          <Primitive.Header className="font-sans">
            <Primitive.Trigger {...named(item.id)} className="group flex min-h-15 w-full items-center justify-between gap-4 text-start text-small font-medium active:opacity-70">
              {item.title}
              <Plus aria-hidden className="size-4 shrink-0 group-data-[state=open]:hidden" />
              <Minus aria-hidden className="hidden size-4 shrink-0 group-data-[state=open]:block" />
            </Primitive.Trigger>
          </Primitive.Header>
          <Primitive.Content {...panel(item.id)} className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
            <div className="pb-5 text-subtle">{item.body}</div>
          </Primitive.Content>
        </Primitive.Item>
      ))}
    </Primitive.Root>
  );
}
