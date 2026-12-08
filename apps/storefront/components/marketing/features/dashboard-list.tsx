import { Section } from "@/components/shared/section";
import type { SiteView } from "@/lib/site-content-chain";
import { heroModel } from "@/lib/site-view";

/**
 * What is in the seller dashboard: the list of the "Home hero" section of the site content (every row of the seed names a real area, with no numbers). It sat
 * beside the headline before; the first screen now says one thing, and this list is read further down. No rows: nothing is drawn.
 */
export function DashboardList({ site }: { site: SiteView }) {
  const dashboard = heroModel(site)?.dashboard ?? null;
  if (dashboard === null) return null;
  return (
    <Section id="dashboard" labelledBy="dashboard-heading" tone="muted">
      <h2 id="dashboard-heading" className={dashboard.title ? "mk-h2 mb-8 text-foreground" : "sr-only"}>
        {dashboard.title || "In your seller dashboard"}
      </h2>
      <ul data-reveal-stagger className="grid grid-cols-2 gap-x-4 sm:gap-x-8 lg:grid-cols-4">
        {dashboard.items.map((area) => (
          <li key={area.title} className="min-w-0 border-t border-border-strong py-4 [overflow-wrap:anywhere]">
            <p className="text-base font-semibold text-foreground">{area.title}</p>
            {area.detail ? <p className="mt-1 text-base text-muted-foreground">{area.detail}</p> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
