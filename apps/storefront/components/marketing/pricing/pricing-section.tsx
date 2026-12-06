import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { loadPublicPlans } from "@/lib/public-plans";
import { toPlanCard } from "@/lib/plan-view";
import { getSellerPortalUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

/**
 * Plans as one hairline table. Used on the home page (with its heading) and on /pricing (heading supplied by the page header, so the section keeps a
 * visually hidden heading for its landmark). Sprint 15 phase 1: the plans, prices and feature lines are the real ones from the platform (lib/public-plans.ts),
 * not typed copy. When they cannot be read, or there are none, the section says that. Every plan button goes to seller signup.
 */
export async function PricingSection({ withHeading = true }: { withHeading?: boolean }) {
  const signupUrl = getSellerPortalUrl("signup");
  const load = await loadPublicPlans();
  const cards = load.status === "ok" ? load.plans.map(toPlanCard) : [];

  return (
    <Section id="pricing" labelledBy={withHeading ? "pricing-heading" : "pricing-plans-heading"}>
      <div className="flex flex-col items-center">
        {withHeading ? (
          <SectionHeading
            id="pricing-heading"
            eyebrow="Pricing"
            title="Simple pricing"
            lead="The plans and prices in force today. Prices are in Pakistani rupees (PKR)."
            align="center"
          />
        ) : (
          <h2 id="pricing-plans-heading" className="sr-only">
            Plans and prices
          </h2>
        )}

        {load.status === "unavailable" ? (
          <p role="status" data-testid="plans-unavailable" className="w-full max-w-4xl rounded-lg border border-border p-6 text-center text-sm text-muted-foreground md:p-8">
            The plans could not be loaded just now. Please try again in a moment.
          </p>
        ) : cards.length === 0 ? (
          <p role="status" data-testid="plans-empty" className="w-full max-w-4xl rounded-lg border border-border p-6 text-center text-sm text-muted-foreground md:p-8">
            No plans are published yet.
          </p>
        ) : (
          <Reveal delay={100} className="w-full max-w-4xl">
            <div
              className={cn(
                "grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border md:divide-x md:divide-y-0",
                cards.length === 1 ? "md:grid-cols-1" : cards.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
              )}
            >
              {cards.map((plan) => (
                <div key={plan.key} className="flex flex-col justify-between p-6 md:p-8">
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">{plan.name}</h3>

                    <p className="mt-6 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold tracking-tight text-foreground">{plan.priceText}</span>
                      {plan.perText && <span className="text-sm text-muted-foreground">{plan.perText}</span>}
                    </p>

                    {plan.features.length > 0 && (
                      <ul className="mt-6 divide-y divide-border border-y border-border">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-3 py-3 text-sm text-foreground">
                            <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-8">
                    <Button asChild variant={plan.isFree ? "outline" : "default"} size="xl" className="w-full rounded-full shadow-none">
                      <a href={signupUrl}>{plan.isFree ? "Start free" : `Choose ${plan.name}`}</a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </Section>
  );
}
