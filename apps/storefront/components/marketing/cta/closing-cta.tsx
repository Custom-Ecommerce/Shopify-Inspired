import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import type { SiteView } from "@/lib/site-content-chain";
import { closingModel } from "@/lib/site-view";
import { getSellerPortalUrl } from "@/lib/urls";

/** The call to action at the foot of a page: the closing fields of the "Home hero" section. Not published: not drawn. */
export function ClosingCta({ site }: { site: SiteView }) {
  const cta = closingModel(site);
  if (cta === null) return null;
  return (
    <Section labelledBy="cta-heading">
      <Reveal className="flex flex-col items-center text-center">
        <h2 id="cta-heading" className="font-heading text-h2 font-semibold tracking-tight text-balance">
          {cta.title}
        </h2>
        {cta.lead ? <p className="mt-4 max-w-xl text-lead text-muted-foreground text-pretty">{cta.lead}</p> : null}
        {cta.cta ? (
          <Button asChild size="xl" className="mt-8 rounded-full shadow-none">
            <a href={getSellerPortalUrl("signup")}>
              {cta.cta}
              <ArrowRight className="ml-2 size-5" aria-hidden="true" />
            </a>
          </Button>
        ) : null}
        {cta.note ? <p className="mt-5 text-sm text-muted-foreground">{cta.note}</p> : null}
      </Reveal>
    </Section>
  );
}
