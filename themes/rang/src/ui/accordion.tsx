"use client";

import { ChevronDown } from "lucide-react";
import { Accordion as Primitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/* shadcn/ui Accordion (Radix): folded details, delivery and returns, and the groups of the phone filter sheet. */
export interface AccordionItem {
  id: string;
  title: ReactNode;
  body: ReactNode;
}

/* idBase: for an accordion that is in the server's HTML. Radix's own ids came out different on the server and in the browser in the storefront (a hydration warning), so such an accordion names its rows itself. */
/* headingLevel (S11-VERIFY, V-16): the rows' heading level. 3 by default (Radix's own); 2 where the accordion sits right under the page's h1, so no level is skipped. */
export function Accordion({ items, defaultOpen = [], className, idBase, headingLevel = 3 }: { items: AccordionItem[]; defaultOpen?: string[]; className?: string; idBase?: string; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const ids = (item: string, part: "button" | "panel") => (idBase ? idBase + "-" + item + "-" + part : undefined);
  const named = (item: string) => (idBase ? { id: ids(item, "button"), "aria-controls": ids(item, "panel") } : {});
  const panel = (item: string) => (idBase ? { id: ids(item, "panel"), "aria-labelledby": ids(item, "button") } : {});
  return (
    <Primitive.Root type="multiple" defaultValue={defaultOpen} className={cn("border-t border-border", className)}>
      {items.map((item) => (
        <Primitive.Item key={item.id} value={item.id} className="border-b border-border">
          <Primitive.Header asChild>
            <Heading className="font-sans">
              <Primitive.Trigger {...named(item.id)} className="group flex min-h-control w-full items-center justify-between gap-4 text-start text-body font-bold">
                {item.title}
                <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-(--duration-base) ease-out-soft group-data-[state=open]:rotate-180" />
              </Primitive.Trigger>
            </Heading>
          </Primitive.Header>
          <Primitive.Content {...panel(item.id)} className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
            <div className="pb-5 text-subtle">{item.body}</div>
          </Primitive.Content>
        </Primitive.Item>
      ))}
    </Primitive.Root>
  );
}
