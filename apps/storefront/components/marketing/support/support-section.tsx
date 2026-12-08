import type { SiteView } from "@/lib/site-content-chain";
import { supportModel } from "@/lib/site-view";
import { SecondaryButton } from "@/components/marketing/cta/actions";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";

/** The support block of the home page: the "Support and contact" section of the site content. Not published (or no cards): not drawn. */
export function SupportSection({ site }: { site: SiteView }) {
  const model = supportModel(site);
  if (model === null) return null;
  const { heading, cards, buttonLabel } = model;
  return (
    <Section id="support" labelledBy="support-heading" tone="muted">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="min-w-0">
          <SectionHeading id="support-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="Support" lead={heading.lead} className="mb-0 md:mb-0" />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-6">
          <ul className="w-full divide-y divide-border border-y border-border">
            {cards.map((item) => (
              <li key={item.id} className="py-5">
                <h3 className="mk-h3 text-foreground">{item.title}</h3>
                {item.description ? <p className="mk-body mt-1.5 text-muted-foreground">{item.description}</p> : null}
              </li>
            ))}
          </ul>
          {buttonLabel ? <SecondaryButton href="/contact" label={buttonLabel} /> : null}
        </div>
      </div>
    </Section>
  );
}
