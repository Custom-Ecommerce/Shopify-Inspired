import { Banknote, Check, Globe, MessageCircle, Smartphone, Store, Truck, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/marketing/layout/page-header";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { NotPublished } from "@/components/marketing/pages/not-published";
import { Card } from "@/components/shared/card";
import { Reveal } from "@/components/shared/reveal";
import { staggerDelay } from "@/components/shared/motion";
import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import type { SiteView } from "@/lib/site-content-chain";
import { featuresModel, type FeatureIcon } from "@/lib/site-view";

const ICONS: Record<FeatureIcon, LucideIcon> = { message: MessageCircle, banknote: Banknote, truck: Truck, phone: Smartphone, store: Store, globe: Globe, check: Check };

/** The Features page: the "Features page" section of the site content. The card marked to use the payment wording takes it from lib/marketing-payments.ts. */
export async function FeaturesBody({ site }: { site: SiteView }) {
  const model = featuresModel(site, marketingPaymentCopy(await loadCardCheckout()));
  if (model === null) return <NotPublished />;
  return (
    <>
      <PageHeader eyebrow={model.heading.eyebrow || undefined} title={model.heading.title} lead={model.heading.lead || undefined} />

      {model.items.length > 0 ? (
        <section aria-label="Feature list" className="mx-auto w-full max-w-7xl px-4 pb-(--section-y) sm:px-6 lg:px-8">
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {model.items.map((feature, i) => {
              const Icon = ICONS[feature.icon] ?? Check;
              return (
                <li key={feature.id} className="flex">
                  <Reveal delay={staggerDelay(i, 80)} className="flex h-full w-full">
                    <Card as="article" padding="responsive" className="flex h-full w-full flex-col gap-4">
                      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
                      <h2 className="text-xl font-semibold tracking-tight text-foreground">{feature.title}</h2>
                      {feature.description ? <p className="text-sm leading-relaxed text-muted-foreground">{feature.description}</p> : null}
                      {feature.detail ? (
                        <p className="mt-auto flex items-start gap-2 border-t border-border pt-4 text-sm font-medium text-foreground">
                          <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <span>{feature.detail}</span>
                        </p>
                      ) : null}
                    </Card>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <ClosingCta site={site} />
    </>
  );
}
