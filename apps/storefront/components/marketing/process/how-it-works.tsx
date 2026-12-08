import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import type { SiteView } from "@/lib/site-content-chain";
import { stepsModel } from "@/lib/site-view";
import { SignupButton } from "@/components/marketing/cta/actions";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { cn } from "@/lib/utils";

/**
 * "From sign-up to your first order": the "How it works" section of the site content. The steps are a real sequence, so they are numbered and joined by a line:
 * down the side on a phone, across on a wide screen. A step marked to use the payment wording takes it from lib/marketing-payments.ts.
 */
export async function HowItWorks({ site }: { site: SiteView }) {
  const model = stepsModel(site, marketingPaymentCopy(await loadCardCheckout()));
  if (model === null) return null;
  const { heading, items } = model;
  const columns = items.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : items.length === 2 ? "md:grid-cols-2" : items.length === 1 ? "" : "md:grid-cols-3";
  return (
    <Section id="how-it-works" labelledBy="process-heading" tone="muted">
      <SectionHeading id="process-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="How it works" lead={heading.lead} />

      <ol data-reveal-stagger className={cn("grid grid-cols-1 gap-y-8 md:gap-x-8", columns)}>
        {items.map((step, i) => (
          <li key={step.title} className="relative flex gap-4 md:flex-col md:gap-5">
            {i < items.length - 1 ? <span aria-hidden="true" className="absolute start-5 top-11 h-[calc(100%-0.75rem)] w-px bg-border-strong md:start-14 md:top-5 md:h-px md:w-[calc(100%-2.5rem)]" /> : null}
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="mk-h3 text-foreground">{step.title}</h3>
              {step.description ? <p className="mk-body mt-2 text-muted-foreground">{step.description}</p> : null}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10">
        <SignupButton />
      </div>
    </Section>
  );
}
