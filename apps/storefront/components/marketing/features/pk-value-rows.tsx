import * as React from "react";
import Link from "next/link";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Card } from "@/components/shared/card";
import { Reveal } from "@/components/shared/reveal";
import { staggerDelay } from "@/components/shared/motion";
import { ORDER_FLOW_STATUSES } from "@/content/marketing/features";
import type { SiteView } from "@/lib/site-content-chain";
import { highlightsModel, type HighlightRow } from "@/lib/site-view";
import { cn } from "@/lib/utils";

/** The message Markazify prepares, with the order's own values left as {names} (the same wording as the seller dashboard, English first). No order, name or amount is invented. */
function CodWhatsappVisual() {
  return (
    <Card padding="md" className="w-full max-w-md">
      <div className="border-b border-border pb-3.5">
        <p className="text-sm font-medium text-foreground">The message Markazify prepares</p>
        <p className="text-xs text-muted-foreground">You open it in WhatsApp and press send.</p>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 text-xs sm:text-sm">
        <div className="max-w-[92%] self-start rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-foreground">
          Hi {"{customer}"}, this is {"{store}"}. Please confirm your order {"{order number}"} ({"{total}"}, cash on delivery). Reply YES to confirm or
          tell us what to change.
        </div>
        <p className="text-xs text-muted-foreground">The same message follows in Urdu. Then you note the answer on the order.</p>
      </div>
    </Card>
  );
}

function OrderFlowVisual() {
  return (
    <Card padding="md" className="w-full max-w-md">
      <div className="border-b border-border pb-3">
        <span className="text-xs text-muted-foreground">An order moves through</span>
      </div>

      <ol className="mt-4 flex flex-col gap-2">
        {ORDER_FLOW_STATUSES.map((status, index) => (
          <li key={status} className="flex items-center gap-3 rounded-md border border-border bg-surface-2 px-3 py-2">
            <span className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
            <span className="text-sm font-medium text-foreground">{status}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">An order can also be Cancelled or Returned.</p>
    </Card>
  );
}

function MobileStoreVisual() {
  return (
    <div className="w-full max-w-[260px]">
      <Card padding="sm" className="rounded-3xl border-border-strong">
        <div className="mx-auto mb-2 h-1 w-12 rounded-full bg-border" />
        <div className="overflow-hidden rounded-2xl border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border bg-surface-1 px-3 py-2">
            <span className="text-xs font-medium text-foreground">Your store</span>
          </div>
          <div className="space-y-2.5 p-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-md border border-border bg-surface-1 p-2">
                <div className="mb-1.5 h-12 rounded-sm bg-secondary" />
                <div className="h-1.5 w-3/4 rounded-full bg-border-strong" />
                <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-border" />
              </div>
              <div className="rounded-md border border-border bg-surface-1 p-2">
                <div className="mb-1.5 h-12 rounded-sm bg-secondary" />
                <div className="h-1.5 w-2/3 rounded-full bg-border-strong" />
                <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-border" />
              </div>
            </div>
            <div className="rounded-md bg-primary py-2 text-center text-xs font-medium text-primary-foreground">
              Place order
            </div>
          </div>
        </div>
      </Card>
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

/** The feature rows under the hero: the "Home highlights" section of the site content. Not published (or no rows): not drawn, heading included. */
export function PkValueRows({ site }: { site: SiteView }) {
  const model = highlightsModel(site);
  if (model === null) return null;
  const { heading, rows } = model;
  return (
    <Section id="features" labelledBy="pk-features-heading">
      {heading.title ? (
        <SectionHeading id="pk-features-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="center" />
      ) : null}

      <div className="flex flex-col">
        {rows.map((row, index) => {
          const isReversed = index % 2 === 1;
          return (
            <Reveal
              key={row.id}
              delay={100 + staggerDelay(index, 80)}
              className="grid grid-cols-1 gap-8 border-t border-border py-12 md:py-16 lg:grid-cols-12 lg:gap-x-8"
            >
              {/* Headline: 5 columns. Alternates between the left and the right side. */}
              <div
                className={cn(
                  "flex flex-col gap-4 lg:col-span-5 lg:row-start-1",
                  isReversed ? "lg:col-start-8" : "lg:col-start-1"
                )}
              >
                {row.eyebrow ? <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{row.eyebrow}</p> : null}
                <h3 className="font-heading text-h2-sm font-semibold tracking-tight text-balance">{row.title}</h3>
              </div>

              {/* Body, bullets and a text link: 6 columns. */}
              <div
                className={cn(
                  "flex min-w-0 flex-col gap-6 lg:col-span-6 lg:row-start-1",
                  isReversed ? "lg:col-start-1" : "lg:col-start-7"
                )}
              >
                {row.description ? <p className="text-body leading-relaxed text-muted-foreground">{row.description}</p> : null}
                {row.bullets.length > 0 ? (
                  <ul className="flex flex-col divide-y divide-border border-y border-border text-sm text-foreground">
                    {row.bullets.map((bullet) => (
                      <li key={bullet} className="py-3">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <Link
                  href="/features"
                  className="w-fit rounded-sm text-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 outline-none transition-colors hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Learn more
                </Link>
                {row.visual !== "none" ? (
                  <div aria-hidden="true">
                    <RowVisual kind={row.visual} />
                  </div>
                ) : null}
              </div>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}
