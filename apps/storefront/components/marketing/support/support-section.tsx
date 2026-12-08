import { Headset } from "lucide-react";
import type { SiteView } from "@/lib/site-content-chain";
import { supportModel } from "@/lib/site-view";
import { Reveal } from "@/components/shared/reveal";
import { staggerDelay } from "@/components/shared/motion";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";

/** The support block of the home page: the "Support and contact" section of the site content. Not published (or no cards): not drawn. */
export function SupportSection({ site }: { site: SiteView }) {
  const model = supportModel(site);
  if (model === null) return null;
  const { heading, cards, buttonLabel } = model;
  return (
    <Section id="support" labelledBy="support-heading">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col">
          {heading.title ? (
            <SectionHeading id="support-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="start" size="md" className="mb-8 md:mb-10" />
          ) : null}

          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {cards.map((item, i) => (
              <li key={item.id}>
                <Reveal delay={100 + staggerDelay(i)} className="flex items-start gap-4 py-6">
                  <Headset className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">{item.title}</h3>
                    {item.description ? <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p> : null}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>

          {buttonLabel ? (
            <Reveal delay={300} className="mt-8">
              <Button asChild size="xl" className="rounded-full shadow-none">
                <a href="/contact">{buttonLabel}</a>
              </Button>
            </Reveal>
          ) : null}
        </div>
      </div>
    </Section>
  );
}
