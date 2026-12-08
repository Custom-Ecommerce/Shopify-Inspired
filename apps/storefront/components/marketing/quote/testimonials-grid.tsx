import Image from "next/image";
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
      <SectionHeading id="testimonials-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="Testimonials" lead={heading.lead} />
      <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id} className="min-w-0">
            <figure className="flex h-full flex-col gap-4 border-s-4 border-primary ps-5">
              <blockquote className="mk-body text-foreground">{item.quote}</blockquote>
              <figcaption className="mt-auto flex items-center gap-3 text-base">
                {item.photo ? <Image src={item.photo.url} alt={item.photo.alt} width={44} height={44} className="size-11 shrink-0 rounded-full border border-border object-cover" /> : null}
                <span>
                  <span className="block font-semibold text-foreground">{item.name}</span>
                  {item.role ? <span className="block text-muted-foreground">{item.role}</span> : null}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
