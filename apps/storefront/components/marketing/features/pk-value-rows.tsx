import { Check } from "lucide-react";
import Link from "next/link";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { ORDER_FLOW_STATUSES } from "@/content/marketing/features";
import type { SiteView } from "@/lib/site-content-chain";
import { highlightsModel, isLinkLive, type HighlightRow } from "@/lib/site-view";
import { cn } from "@/lib/utils";

const PANEL = "w-full max-w-md rounded-xl border border-border bg-card p-5 sm:p-6";

/** The message Markazify prepares, with the order's own values left as {names} (the same wording as the seller dashboard, English first). No order, name or amount is invented. */
function CodWhatsappVisual() {
  return (
    <div className={PANEL}>
      <p className="text-base font-semibold text-foreground">The message Markazify prepares</p>
      <p className="mt-1 text-base text-muted-foreground">You open it in WhatsApp and press send.</p>
      <p className="mt-4 rounded-xl rounded-ss-sm border border-border bg-muted px-4 py-3 text-base leading-relaxed text-foreground">
        Hi {"{customer}"}, this is {"{store}"}. Please confirm your order {"{order number}"} ({"{total}"}, cash on delivery). Reply YES to confirm or tell us what to change.
      </p>
      <p className="mt-3 text-base text-muted-foreground">The same message follows in Urdu. Then you note the answer on the order.</p>
    </div>
  );
}

/** The order statuses of the product, in the order they happen. */
function OrderFlowVisual() {
  return (
    <div className={PANEL}>
      <p className="text-base font-semibold text-foreground">An order moves through</p>
      <ol className="mt-4">
        {ORDER_FLOW_STATUSES.map((status, index) => (
          <li key={status} className="relative flex items-center gap-3 py-2 text-base text-foreground">
            {index < ORDER_FLOW_STATUSES.length - 1 ? <span aria-hidden="true" className="absolute start-[0.4375rem] top-1/2 h-full w-px bg-border-strong" /> : null}
            <span aria-hidden="true" className="relative size-3.5 shrink-0 rounded-full border-2 border-primary bg-card" />
            {status}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-base text-muted-foreground">An order can also be Cancelled or Returned.</p>
    </div>
  );
}

/** A phone drawn from shapes only: not a screen of any store. */
function MobileStoreVisual() {
  return (
    <div aria-hidden="true" className="w-full max-w-[240px] rounded-[2rem] border-2 border-foreground bg-card p-3">
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-foreground" />
      <div className="grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile}>
            <div className="h-16 rounded-lg bg-muted" />
            <div className="mt-1.5 h-1.5 w-3/4 rounded-full bg-border-strong" />
          </div>
        ))}
      </div>
      <div className="mt-4 h-9 rounded-full bg-primary" />
    </div>
  );
}

/** The drawing that goes with a row (the "Picture" choice of the admin form). "none" draws nothing. */
function RowVisual({ kind }: { kind: HighlightRow["visual"] }) {
  if (kind === "cod-whatsapp") return <CodWhatsappVisual />;
  if (kind === "order-flow") return <OrderFlowVisual />;
  if (kind === "mobile-store") return <MobileStoreVisual />;
  return null;
}

/** What you get: the "Home highlights" section of the site content. Not published (or no rows): not drawn, heading included. */
export function PkValueRows({ site }: { site: SiteView }) {
  const model = highlightsModel(site);
  if (model === null) return null;
  const { heading, rows } = model;
  const featuresLive = isLinkLive(site, "/features");
  return (
    <Section id="features" labelledBy="pk-features-heading">
      <SectionHeading id="pk-features-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="What you get" lead={heading.lead} />

      <div className="flex flex-col divide-y divide-border">
        {rows.map((row, index) => (
          <div key={row.id} className="grid grid-cols-1 items-center gap-8 py-10 first:pt-0 last:pb-0 md:py-14 lg:grid-cols-2 lg:gap-16">
            <div className={cn("flex min-w-0 flex-col gap-4", row.visual !== "none" && index % 2 === 1 && "lg:order-2")}>
              {row.eyebrow ? <p className="text-base font-medium text-muted-foreground">{row.eyebrow}</p> : null}
              <h3 className="mk-h3 text-foreground md:text-2xl">{row.title}</h3>
              {row.description ? <p className="mk-body text-muted-foreground">{row.description}</p> : null}
              {row.bullets.length > 0 ? (
                <ul className="mk-body flex flex-col gap-2 text-foreground">
                  {row.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3">
                      <Check className="mt-1 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            {row.visual !== "none" ? (
              <div className="flex min-w-0 justify-center">
                <RowVisual kind={row.visual} />
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {featuresLive ? (
        <div className="mt-6">
          <Link href="/features" className={TEXT_LINK}>
            See all features
          </Link>
        </div>
      ) : null}
    </Section>
  );
}
