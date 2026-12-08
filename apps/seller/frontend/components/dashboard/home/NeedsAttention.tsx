import Link from "next/link";
import { ChevronRight, CircleCheck, CreditCard, MessageSquare, Package, PackageCheck, PhoneCall, ShoppingBasket, ShoppingCart, Truck, type LucideIcon } from "lucide-react";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import type { AttentionItem, AttentionKey } from "@/lib/home-view";
import { storeHref } from "@/lib/store-routes";

const ICON: Record<AttentionKey, LucideIcon> = {
  calls: PhoneCall,
  pending: ShoppingCart,
  pack: PackageCheck,
  handover: Truck,
  messages: MessageSquare,
  stock: Package,
  carts: ShoppingBasket,
  plan: CreditCard,
};

/** Sprint 15 phase 5 (C2): the first thing on the home page. Each line is a real number and a link to the place where it is dealt with. */
export function NeedsAttention({ storeId, items }: { storeId: string; items: AttentionItem[] }) {
  return (
    <SectionCard title="Needs your attention" noPadding>
      {items.length === 0 ? (
        <p className="flex items-center gap-3 px-5 py-4 text-sm text-muted-foreground sm:px-6">
          <CircleCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
          Nothing needs you right now.
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {items.map((item) => {
            const Icon = ICON[item.key];
            return (
              <li key={item.key} data-attention={item.key}>
                <Link href={storeHref(storeId, item.href)} className="flex min-h-14 items-center gap-3 px-5 py-3 text-sm outline-hidden transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 sm:px-6">
                  <Icon className="size-5 shrink-0 text-primary-ink" aria-hidden="true" />
                  <span className="min-w-0 flex-1 font-medium">{item.text}</span>
                  <span className="hidden shrink-0 text-xs font-medium text-primary-ink sm:inline">{item.action}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
