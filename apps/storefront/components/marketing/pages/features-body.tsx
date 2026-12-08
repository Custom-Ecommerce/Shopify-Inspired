import { Banknote, Check, Globe, MessageCircle, Smartphone, Store, Truck, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/marketing/layout/page-header";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { SignupButton } from "@/components/marketing/cta/actions";
import { NotPublished } from "@/components/marketing/pages/not-published";
import { Container } from "@/components/shared/container";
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
      <PageHeader eyebrow={model.heading.eyebrow || undefined} title={model.heading.title} lead={model.heading.lead || undefined}>
        <div className="mt-2">
          <SignupButton />
        </div>
      </PageHeader>

      {model.items.length > 0 ? (
        <Container className="pb-(--mk-section)">
          <ul aria-label="Features" className="grid grid-cols-1 gap-x-16 md:grid-cols-2">
            {model.items.map((feature) => {
              const Icon = ICONS[feature.icon] ?? Check;
              return (
                <li key={feature.id} className="flex gap-4 border-t border-border-strong py-8">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                    <Icon className="size-5 text-foreground" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="mk-h3 text-foreground">{feature.title}</h2>
                    {feature.description ? <p className="mk-body mt-2 text-muted-foreground">{feature.description}</p> : null}
                    {feature.detail ? (
                      <p className="mt-3 flex items-start gap-2 text-base font-medium text-foreground">
                        <Check className="mt-1 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                        <span>{feature.detail}</span>
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Container>
      ) : null}

      <ClosingCta site={site} />
    </>
  );
}
