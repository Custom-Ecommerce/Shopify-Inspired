import { SecondaryButton, SignupButton } from "@/components/marketing/cta/actions";
import { PlanFeature } from "@/components/marketing/motion/plan-feature";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { loadPublicPlans } from "@/lib/public-plans";
import { toPlanCard } from "@/lib/plan-view";

/**
 * The home page's short look at the plans: each real plan with its price and first limit, and the way to the full page. With no plan published the block is not drawn;
 * when the plans cannot be read it says so (never a made-up price).
 */
export async function PricingTeaser() {
  const load = await loadPublicPlans();
  if (load.status === "ok" && load.plans.length === 0) return null;
  const cards = load.status === "ok" ? load.plans.map(toPlanCard) : [];

  return (
    <Section id="pricing" labelledBy="pricing-heading" tone="muted">
      <SectionHeading id="pricing-heading" title="Simple pricing" fallback="Pricing" lead="The plans and prices in force today. Prices are in Pakistani rupees (PKR)." />

      {load.status === "unavailable" ? (
        <p role="status" data-testid="plans-unavailable" className="mk-body rounded-xl border border-border bg-card p-5 text-muted-foreground">
          The plans could not be loaded just now. Please try again in a moment.
        </p>
      ) : (
        <ul data-reveal-stagger className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
          {cards.map((plan) => (
            <li key={plan.key} className="flex flex-col gap-1 bg-card p-5">
              <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">{plan.priceText}</span>
                {plan.perText ? <span className="text-base text-muted-foreground">{plan.perText}</span> : null}
              </p>
              {plan.features[0] ? (
                <p className="text-base text-muted-foreground">
                  <PlanFeature text={plan.features[0]} />
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <SignupButton />
        <SecondaryButton href="/pricing" label="Compare the plans" />
      </div>
    </Section>
  );
}
