import { COMING_SOON_LABEL } from "@markaz/contracts/site-content";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import type { SiteView } from "@/lib/site-content-chain";
import { integrationsModel } from "@/lib/site-view";

/**
 * The integrations list: the "Integrations" section of the site content, the ONE place a "Coming soon" label may appear (only for a row whose status is Coming soon;
 * the label text is the contract's, so no marketing file types it). No rows: the whole block is absent.
 */
export function IntegrationsSection({ site }: { site: SiteView }) {
  const model = integrationsModel(site);
  if (model === null) return null;
  const { heading, items } = model;
  return (
    <Section id="integrations" labelledBy="integrations-heading">
      <SectionHeading id="integrations-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="Integrations" lead={heading.lead} />
      <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id} className="border-t border-border-strong py-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-semibold text-foreground">
              {item.name}
              {item.comingSoon ? <span className="rounded-full border border-border-strong px-2.5 py-0.5 text-sm font-medium text-muted-foreground">{COMING_SOON_LABEL}</span> : null}
            </p>
            {item.note ? <p className="mt-1 text-base text-muted-foreground">{item.note}</p> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
