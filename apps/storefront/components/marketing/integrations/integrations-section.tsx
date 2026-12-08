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
      {heading.title ? <SectionHeading id="integrations-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="center" /> : <h2 id="integrations-heading" className="sr-only">Integrations</h2>}
      <ul className="mx-auto grid max-w-3xl grid-cols-1 divide-y divide-border border-y border-border">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
            <span className="text-base font-medium text-foreground">{item.name}</span>
            <span className="flex items-baseline gap-3 text-sm text-muted-foreground">
              {item.note ? <span>{item.note}</span> : null}
              {item.comingSoon ? <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium">{COMING_SOON_LABEL}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
