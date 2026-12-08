import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import type { SiteView } from "@/lib/site-content-chain";
import { faqModel } from "@/lib/site-view";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Reveal } from "@/components/shared/reveal";
import { MessageCircle } from "lucide-react";

/** The questions and answers: the "FAQ" section of the site content. The answer marked to use the payment wording takes it from lib/marketing-payments.ts. */
export async function FaqSection({ site }: { site: SiteView }) {
  const model = faqModel(site, marketingPaymentCopy(await loadCardCheckout()));
  if (model === null) return null;
  const { heading, items, contactLabel } = model;
  return (
    <Section id="faq" labelledBy="faq-heading">
      <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-start w-full">
        <div className="flex flex-col lg:sticky lg:top-28 self-start w-full lg:w-[40%]">
          {heading.title ? <SectionHeading id="faq-heading" eyebrow={heading.eyebrow || undefined} title={heading.title} lead={heading.lead || undefined} align="start" /> : null}
          {contactLabel ? (
            <a
              href="/contact"
              className="-mt-4 inline-flex w-fit items-center gap-2 rounded-sm text-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MessageCircle className="size-4 text-muted-foreground" aria-hidden="true" />
              {contactLabel}
            </a>
          ) : null}
        </div>

        <div className="flex-1 w-full">
          <Reveal>
            <Accordion defaultValue={["item-1", "item-2"]} className="w-full">
              {items.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id} className="border-b border-border">
                  <AccordionTrigger className="min-h-14 rounded-sm text-left text-base font-medium transition-colors hover:text-muted-foreground hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
