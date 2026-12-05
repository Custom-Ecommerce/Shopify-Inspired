"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { StoreSettings } from "@markaz/contracts/store-settings";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { useDashboard, useStoreHref } from "@/lib/dashboard-context";
import { formatRs } from "@/lib/format";
import { STORE_OPENING_HOURS_MAX } from "@/lib/online-store-form";
import { settingsTabsFor } from "@/lib/role-menu";
import { SellerText, type DraftTabProps } from "./fields";
import type { FooterPage } from "./ContentTabs";

const NOT_SET = <span className="text-muted-foreground">Not set</span>;

function Summary({ title, rows, edit, note }: { title: string; rows: Array<[string, ReactNode]>; edit: { href: string; label: string } | null; note?: string }) {
  return (
    <SectionCard
      title={title}
      headerAction={
        edit ? (
          <Link href={edit.href} className="inline-flex min-h-11 items-center text-sm font-medium underline">
            Edit<span className="sr-only"> {edit.label}</span>
          </Link>
        ) : undefined
      }
    >
      <dl className="grid gap-2 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="grid gap-0.5 sm:grid-cols-[10rem_1fr] sm:gap-3">
            <dt className="font-medium">{term}</dt>
            <dd dir="auto" className="min-w-0 break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-3 text-xs text-muted-foreground">{note}</p> : null}
    </SectionCard>
  );
}

/**
 * S11-B9b: what the storefront may tell a shopper about delivery, payment, returns and how to reach the store, as it is saved now. Each is edited where it
 * already lives; only the opening hours are written here.
 */
export function TrustTab({ draft, change, errors, settings, pages }: DraftTabProps & { settings: StoreSettings; pages: FooterPage[] | null }) {
  const href = useStoreHref();
  const { activeStore } = useDashboard();
  const allowed = settingsTabsFor(activeStore?.role, ["profile", "delivery", "payments", "seo", "returns"]);
  const edit = (tab: string, label: string) => (allowed.includes(tab) ? { href: href("/store?tab=" + tab), label } : null);
  const { profile, delivery, payments, returns, social } = settings;
  const socials = (["facebook", "instagram", "tiktok", "whatsapp"] as const).filter((key) => social[key]);
  const published = pages?.filter((page) => page.status === "published") ?? [];

  return (
    <div className="grid gap-6">
      <SectionCard title="Opening hours">
        <SellerText id="os-hours" label="Opening hours" max={STORE_OPENING_HOURS_MAX} value={draft.openingHours} onChange={(value) => change({ openingHours: value })} error={errors["content.openingHours"]} empty="no hours are shown. Example: Mon to Sat, 11am to 8pm." />
      </SectionCard>

      <Summary
        title="Contact"
        edit={edit("profile", "contact details")}
        rows={[
          ["Phone", profile.contactPhone ?? NOT_SET],
          ["WhatsApp", profile.whatsappNumber ?? NOT_SET],
          ["Email", profile.contactEmail ?? NOT_SET],
          ["Address", [profile.address, profile.city].filter(Boolean).join(", ") || NOT_SET],
        ]}
        note="Anything not set is simply not shown."
      />
      <Summary
        title="Delivery"
        edit={edit("delivery", "delivery")}
        rows={[
          ["Delivery charge", formatRs(delivery.defaultRate)],
          ["Free delivery", delivery.freeOver ? "On orders over " + formatRs(delivery.freeOver) : <span className="text-muted-foreground">No free-delivery limit: nothing is said about free delivery</span>],
          ["Delivery time", delivery.estimate ?? NOT_SET],
        ]}
      />
      <Summary title="Payment" edit={edit("payments", "payment methods")} rows={[["Cash on delivery", payments.codEnabled ? "On" : "Off"]]} />
      <Summary
        title="Returns and policies"
        edit={edit("returns", "the return window")}
        rows={[
          ["Return window", returns.returnWindowDays > 0 ? returns.returnWindowDays + " days after delivery" : "No returns"],
          ["Published pages", published.length > 0 ? published.map((page) => page.title).join(", ") : NOT_SET],
        ]}
        note="A return window is shown on your storefront only after you have saved it yourself."
      />
      <p className="-mt-4 text-sm">
        <Link href={href("/pages")} className="inline-flex min-h-11 items-center font-medium underline">
          Edit policy pages
        </Link>
      </p>
      <Summary title="Social links" edit={edit("seo", "social links")} rows={socials.length > 0 ? socials.map((key) => [key.charAt(0).toUpperCase() + key.slice(1), social[key]] as [string, ReactNode]) : [["Links", NOT_SET]]} />
    </div>
  );
}
