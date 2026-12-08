import { ArrowRight } from "lucide-react";
import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import type { SiteView } from "@/lib/site-content-chain";
import { stepsModel } from "@/lib/site-view";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { getSellerPortalUrl } from "@/lib/urls";

/** "From sign-up to your first order": the "How it works" section of the site content. A step marked to use the payment wording takes it from lib/marketing-payments.ts. */
export async function HowItWorks({ site }: { site: SiteView }) {
  const model = stepsModel(site, marketingPaymentCopy(await loadCardCheckout()));
  if (model === null) return null;
  const { heading, items } = model;
  return (
    <Section id="how-it-works" labelledBy="process-heading">
      <div className="flex flex-col items-center">
        {heading.title ? (
          <SectionHeading id="process-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="center" />
        ) : null}

        <Reveal className="w-full">
          <ol className={"grid w-full divide-y divide-border border-y border-border md:divide-x md:divide-y-0 " + (items.length >= 3 ? "md:grid-cols-3" : items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-1")}>
            {items.map((step, i) => (
              <li key={step.title} className="py-8 md:px-8 md:first:pl-0 md:last:pr-0">
                <p className="font-mono text-sm text-muted-foreground">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-foreground">{step.title}</h3>
                {step.description ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p> : null}
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal delay={200} className="mt-12 flex justify-center">
          <Button asChild size="xl" className="rounded-full shadow-none">
            <a href={getSellerPortalUrl("signup")}>
              Start free
              <ArrowRight className="ml-2 size-4" aria-hidden="true" />
            </a>
          </Button>
        </Reveal>
      </div>
    </Section>
  );
}
