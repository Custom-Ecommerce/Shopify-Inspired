import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { loadPublicPlans } from "@/lib/public-plans";
import { toComparisonRows } from "@/lib/plan-view";

/**
 * Plan comparison. Sprint 15 phase 1: every cell is a real price or limit read from the platform's plans (lib/public-plans.ts, lib/plan-view.ts). With no plans to
 * compare (none published, or they could not be read: the pricing section above says which) it is not drawn. Phase 4: a table from tablet width up; on a phone the
 * same rows as a list (one limit, then each plan's value), so nothing is cut off or scrolls sideways. Only one of the two is shown, and read, at any width.
 */
export async function PlanComparison() {
  const load = await loadPublicPlans();
  if (load.status !== "ok" || load.plans.length < 2) return null;
  const plans = load.plans;
  const rows = toComparisonRows(plans);

  return (
    <Section id="compare" labelledBy="compare-heading" tone="muted">
      <SectionHeading id="compare-heading" title="Compare plans" fallback="Compare plans" lead="The limits of each plan, side by side." />

      <div data-testid="compare-list" className="flex flex-col gap-4 md:hidden">
        {rows.map((row) => (
          <div key={row.label} className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-base font-semibold text-foreground">{row.label}</h3>
            <dl className="mt-2 divide-y divide-border">
              {row.values.map((value, index) => (
                <div key={plans[index]!.key} className="flex items-baseline justify-between gap-4 py-2 text-base">
                  <dt className="min-w-0 text-muted-foreground">{plans[index]!.name}</dt>
                  <dd className="text-end font-medium text-foreground tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <div data-testid="compare-table" className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <table className="w-full border-collapse text-start text-base">
          <caption className="sr-only">Compare the plans: {plans.map((plan) => plan.name).join(", ")}</caption>
          <thead>
            <tr className="border-b border-border-strong">
              <th scope="col" className="px-5 py-4 text-start font-semibold text-foreground">
                Limit
              </th>
              {plans.map((plan) => (
                <th scope="col" key={plan.key} className="px-5 py-4 text-start font-semibold text-foreground">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-border last:border-b-0">
                <th scope="row" className="px-5 py-4 text-start font-medium text-foreground">
                  {row.label}
                </th>
                {row.values.map((value, index) => (
                  <td key={plans[index]!.key} className="px-5 py-4 text-muted-foreground tabular-nums">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
