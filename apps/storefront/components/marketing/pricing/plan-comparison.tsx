import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { loadPublicPlans } from "@/lib/public-plans";
import { toComparisonRows } from "@/lib/plan-view";

/**
 * Plan comparison table. Sprint 15 phase 1: every cell is a real price or limit read from the platform's plans (lib/public-plans.ts, lib/plan-view.ts).
 * With no plans to compare (none published, or they could not be read: the pricing section above says which) the table is not drawn. Scrolls sideways
 * inside its own box on phones.
 */
export async function PlanComparison() {
  const load = await loadPublicPlans();
  if (load.status !== "ok" || load.plans.length === 0) return null;
  const plans = load.plans;
  const rows = toComparisonRows(plans);

  return (
    <Section id="compare" labelledBy="compare-heading">
      <div className="flex flex-col items-center">
        <SectionHeading
          id="compare-heading"
          eyebrow="Compare"
          title="Compare plans"
          lead="The limits of each plan, side by side."
          align="center"
          size="md"
        />

        <div className="w-full overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <caption className="sr-only">Compare the plans: {plans.map((plan) => plan.name).join(", ")}</caption>
            <thead>
              <tr className="border-b border-border bg-surface-1">
                <th scope="col" className="px-5 py-4 font-semibold text-foreground">
                  Feature
                </th>
                {plans.map((plan) => (
                  <th scope="col" key={plan.key} className="px-5 py-4 font-semibold text-foreground">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border last:border-b-0">
                  <th scope="row" className="px-5 py-4 font-medium text-foreground">
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td key={plans[index]!.key} className="px-5 py-4 text-muted-foreground">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Section>
  );
}
