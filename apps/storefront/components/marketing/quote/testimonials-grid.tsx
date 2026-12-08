import Image from "next/image";
import { Card } from "@/components/shared/card";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import type { SiteView } from "@/lib/site-content-chain";
import { testimonialsModel } from "@/lib/site-view";

/**
 * What sellers say: the "Testimonials" section of the site content. Every quote was ticked "this person agreed to be quoted" before it could be published, and
 * only such a quote is ever drawn. No testimonials: the whole block is absent, with no heading and no separator.
 */
export function TestimonialsGrid({ site }: { site: SiteView }) {
  const model = testimonialsModel(site);
  if (model === null) return null;
  const { heading, items } = model;
  return (
    <Section id="testimonials" labelledBy="testimonials-heading">
      {heading.title ? <SectionHeading id="testimonials-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="center" /> : <h2 id="testimonials-heading" className="sr-only">Testimonials</h2>}
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <Card as="article" padding="responsive" className="flex h-full flex-col justify-between gap-6">
              <p className="text-base leading-relaxed text-foreground">{item.quote}</p>
              <div className="flex items-center gap-3 text-sm">
                {item.photo ? <Image src={item.photo.url} alt={item.photo.alt} width={44} height={44} className="size-11 shrink-0 rounded-full border border-border object-cover" /> : null}
                <p>
                  <span className="block font-semibold text-foreground">{item.name}</span>
                  {item.role ? <span className="block text-muted-foreground">{item.role}</span> : null}
                </p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}
