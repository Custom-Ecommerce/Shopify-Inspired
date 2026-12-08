import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShareStoreButton } from "@/components/dashboard/home/ShareStoreButton";
import type { FirstStep } from "@/lib/home-view";
import { storeHref } from "@/lib/store-routes";

const LINK: Record<Exclude<FirstStep["key"], "share">, { href: string; label: string }> = {
  product: { href: "/products/new", label: "Add product" },
  theme: { href: "/online-store", label: "Choose theme" },
};

/** Sprint 15 phase 5 (C2): what a store with no orders yet can do next. Shown in place of the empty order list; finished steps are not listed. */
export function FirstSteps({ storeId, steps, url, storeName }: { storeId: string; steps: FirstStep[]; url: string; storeName: string }) {
  return (
    <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
      <p className="text-sm text-muted-foreground">
        No orders yet. Your first order shows here as soon as a customer places one.
      </p>
      {steps.length === 0 ? null : (
        <ul className="flex flex-col divide-y divide-border/60">
          {steps.map((step) => (
            <li key={step.key} data-first-step={step.key} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium">{step.title}</p>
                <p className="text-sm text-muted-foreground">{step.detail}</p>
              </div>
              {step.key === "share" ? (
                <ShareStoreButton url={url} storeName={storeName} label="Share link" className="w-full shrink-0 sm:w-auto" />
              ) : (
                <Button variant="clay-soft" className="min-h-11 w-full shrink-0 sm:w-auto" render={<Link href={storeHref(storeId, LINK[step.key].href)} />}>
                  {LINK[step.key].label}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
