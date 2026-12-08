"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { BrandMark, type BrandView } from "@/components/shared/brand-mark";
import type { NavItem } from "@/content/marketing/nav";
import { getSellerPortalUrl } from "@/lib/urls";
import { ActiveLink } from "./active-link";

export function MobileNav({ brand, links }: { brand: BrandView; links: readonly NavItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" className="min-h-11 min-w-11 shrink-0 px-2 lg:hidden" aria-label="Open menu" />}>
        <Menu className="size-6" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="right"
        className="flex flex-col overflow-y-auto border-border bg-background px-6 pt-4 transition-[translate,opacity] duration-200 data-[side=right]:data-ending-style:translate-x-full data-[side=right]:data-starting-style:translate-x-full"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <div className="mb-4 flex min-h-11 items-center pe-12">
          <BrandMark brand={brand} onClick={close} className="min-h-11 min-w-0" />
        </div>
        <nav aria-label="Mobile navigation" className="flex flex-col">
          {links.map((link) => (
            <ActiveLink
              key={link.href}
              href={link.href}
              onClick={close}
              className="flex min-h-14 items-center border-b border-border text-lg font-medium text-foreground aria-[current=page]:underline aria-[current=page]:decoration-primary aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
            >
              {link.label}
            </ActiveLink>
          ))}
        </nav>
        <div className="mt-8 flex flex-col gap-3 pb-8">
          <Button asChild className="min-h-12 w-full rounded-full text-base font-semibold shadow-none">
            <a href={getSellerPortalUrl("signup")} onClick={close}>
              Start free
            </a>
          </Button>
          <Button asChild variant="outline" className="min-h-12 w-full rounded-full border-input text-base font-medium">
            <a href={getSellerPortalUrl("login")} onClick={close}>
              Log in
            </a>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
