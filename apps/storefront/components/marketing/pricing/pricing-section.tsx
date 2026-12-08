import { Check } from "lucide-react";
import { BUTTON_CLASS, SignupButton } from "@/components/marketing/cta/actions";
import { PlanFeature } from "@/components/marketing/motion/plan-feature";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/shared/container";
import { loadPublicPlans } from "@/lib/public-plans";
import { toPlanCard } from "@/lib/plan-view";
import { getSellerPortalUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

const NOTICE = "mk-body rounded-xl border border-border bg-card p-6 text-muted-foreground";

/**
 * The plan cards of /pricing. Sprint 15 phase 1: the plans, prices and feature lines are the real ones from the platform (lib/public-plans.ts), not typed copy. When
 * they cannot be read, or there are none, the section says that. Every plan button goes to seller signup. Phase 4: every card looks the same (no "most popular"
 * push); the primary button is on the free plan, because starting free is the site's one action.
 */
export async function PricingSection() {
  const load = await loadPublicPlans();
  const cards = load.status === "ok" ? load.plans.map(toPlanCard) : [];

  return (
    <section id="pricing" aria-labelledby="pricing-plans-heading" className="pb-(--mk-section)">
      <Container>
        <h2 id="pricing-plans-heading" className="sr-only">
          Plans and prices
        </h2>

        {load.status === "unavailable" ? (
          <div className="flex flex-col items-start gap-5">
            <p role="status" data-testid="plans-unavailable" className={NOTICE}>
              The plans could not be loaded just now. Please try again in a moment.
            </p>
            <SignupButton />
          </div>
        ) : cards.length === 0 ? (
          <div className="flex flex-col items-start gap-5">
            <p role="status" data-testid="plans-empty" className={NOTICE}>
              No plans are published yet.
            </p>
            <SignupButton />
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
            {cards.map((plan) => (
              <li key={plan.key} className="mk-lift mk-hero-rise flex flex-col rounded-xl border border-border bg-card p-6">
                <h3 className="mk-h3 text-foreground">{plan.name}</h3>

                <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{plan.priceText}</span>
                  {plan.perText ? <span className="text-base text-muted-foreground">{plan.perText}</span> : null}
                </p>

                {plan.features.length > 0 ? (
                  <ul className="mt-5 flex flex-col gap-3 border-t border-border pt-5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3 text-base text-foreground">
                        <Check className="mt-1 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                        <span>
                          <PlanFeature text={feature} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-auto pt-6">
                  <Button asChild variant={plan.isFree ? "default" : "outline"} size="xl" className={cn(BUTTON_CLASS, "w-full", !plan.isFree && "border-input")}>
                    <a href={getSellerPortalUrl("signup")}>{plan.isFree ? "Start free" : `Choose ${plan.name}`}</a>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}
