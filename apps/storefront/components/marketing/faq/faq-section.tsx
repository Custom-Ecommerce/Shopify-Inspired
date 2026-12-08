import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import { loadCardCheckout } from "@/lib/platform-payments";
import { marketingPaymentCopy } from "@/lib/marketing-payments";
import type { SiteView } from "@/lib/site-content-chain";
import { faqModel } from "@/lib/site-view";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";

/**
 * The questions and answers: the "FAQ" section of the site content. The answer marked to use the payment wording takes it from lib/marketing-payments.ts. Phase 4:
 * the browser's own disclosure (details/summary), so it opens without any script, with the keyboard, and every answer is in the page. The first one starts open.
 */
export async function FaqSection({ site }: { site: SiteView }) {
  const model = faqModel(site, marketingPaymentCopy(await loadCardCheckout()));
  if (model === null) return null;
  const { heading, items, contactLabel } = model;
  return (
    <Section id="faq" labelledBy="faq-heading">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="min-w-0">
          <SectionHeading id="faq-heading" eyebrow={heading.eyebrow} title={heading.title} fallback="Questions and answers" lead={heading.lead} className="mb-3 md:mb-3" />
          {contactLabel ? (
            <Link href="/contact" className={TEXT_LINK}>
              {contactLabel}
            </Link>
          ) : null}
        </div>

        <div className="min-w-0 border-t border-border-strong">
          {items.map((faq, index) => (
            <details key={faq.id} open={index === 0} className="mk-faq group border-b border-border">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{faq.question}</span>
                <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mk-body pb-5 text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
