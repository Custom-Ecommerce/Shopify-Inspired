"use client";

import { Banknote, MessageCircle, PackageCheck, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { storeFacts, type StoreFact, type StoreFactId, type StoreFactOptions, type StoreVM } from "@markaz/storefront-data";
import { useCodAvailable } from "@markaz/storefront-data/client";
import { cn } from "../lib/cn";

/*
 * Trust cues: the facts come from the shared rule (storeFacts), which says only what the store's data says. Noor adds the icons and two layouts.
 */
export interface Cue extends StoreFact {
  Icon: LucideIcon;
}

const ICONS: Record<StoreFactId, LucideIcon> = { cod: Banknote, fee: Truck, time: Truck, free: PackageCheck, returns: RotateCcw, whatsapp: MessageCircle };

export function useTrustCues(store: StoreVM | null, options: Omit<StoreFactOptions, "cod"> = {}): Cue[] {
  const cod = useCodAvailable();
  return storeFacts(store, { ...options, cod }).map((fact) => ({ ...fact, Icon: ICONS[fact.id] }));
}

function Wrap({ cue, className, children }: { cue: Cue; className: string; children: React.ReactNode }) {
  if (!cue.href) return <span className={className}>{children}</span>;
  if (cue.external) {
    return (
      <a href={cue.href} target="_blank" rel="noopener noreferrer" className={cn(className, "underline-offset-4 hover:underline")}>
        {children}
      </a>
    );
  }
  return (
    <Link href={cue.href} className={cn(className, "underline-offset-4 hover:underline")}>
      {children}
    </Link>
  );
}

/** `service` is the centred row before the footer, divided by hair lines; `list` the quiet column beside a summary or the buy button. */
export function TrustCues({ cues, layout = "list", className }: { cues: Cue[]; layout?: "list" | "service"; className?: string }) {
  if (cues.length === 0) return null;
  if (layout === "service") {
    return (
      <ul className={cn("grid sm:grid-cols-2 lg:flex", className)}>
        {cues.map((cue) => (
          <li key={cue.id} className="min-w-0 border-b border-border last:border-b-0 lg:flex-1 lg:border-s lg:border-b-0 lg:first:border-s-0">
            <Wrap cue={cue} className="flex h-full flex-col items-center gap-2 px-6 py-8 text-center">
              <cue.Icon aria-hidden className="size-6" />
              <span dir="auto" className="text-small font-semibold">
                {cue.title}
              </span>
              <span className="text-small text-muted-foreground">{cue.text}</span>
            </Wrap>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={cn("flex flex-col", className)}>
      {cues.map((cue) => (
        <li key={cue.id} className="min-w-0 border-b border-border last:border-b-0">
          <Wrap cue={cue} className="flex min-h-12 items-start gap-3 py-3 text-start">
            <cue.Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
            <span className="flex min-w-0 flex-col">
              <span dir="auto" className="text-small">
                {cue.title}
              </span>
              <span className="text-caption text-muted-foreground">{cue.text}</span>
            </span>
          </Wrap>
        </li>
      ))}
    </ul>
  );
}
