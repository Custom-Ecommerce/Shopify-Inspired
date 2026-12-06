import { SUPPORT_HIGHLIGHTS } from "@/content/marketing/support";
import { Reveal } from "@/components/shared/reveal";
import { staggerDelay } from "@/components/shared/motion";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";

export function SupportSection() {
  return (
    <Section id="support" labelledBy="support-heading">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col">
          <SectionHeading
            id="support-heading"
            eyebrow="Support"
            title="Questions? Talk to us"
            lead="Have a question about setting up your store? Send us a message through the contact form."
            align="start"
            size="md"
            className="mb-8 md:mb-10"
          />

          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {SUPPORT_HIGHLIGHTS.map((item, i) => (
              <li key={item.id}>
                <Reveal delay={100 + staggerDelay(i)} className="flex items-start gap-4 py-6">
                  <item.icon className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal delay={300} className="mt-8">
            <Button asChild size="xl" className="rounded-full shadow-none">
              <a href="/contact">Talk to our team</a>
            </Button>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
