import { SecondaryButton, SignupButton } from "@/components/marketing/cta/actions";
import { Section } from "@/components/shared/section";
import type { SiteView } from "@/lib/site-content-chain";
import { closingModel, isLinkLive } from "@/lib/site-view";

/**
 * The call to action at the foot of a page: the closing fields of the "Home hero" section. Not published: not drawn. The second action leads to the pricing page,
 * or to the themes when the page it is on IS the pricing page.
 */
export function ClosingCta({ site, secondary = "pricing" }: { site: SiteView; secondary?: "pricing" | "themes" }) {
  const cta = closingModel(site);
  if (cta === null) return null;
  const other = secondary === "themes" ? { href: "/themes", label: "See the themes" } : { href: "/pricing", label: "See pricing" };
  return (
    <Section labelledBy="cta-heading">
      <h2 id="cta-heading" className="mk-h2 max-w-3xl text-foreground">
        {cta.title}
      </h2>
      {cta.lead ? <p className="mk-lead mt-3 text-muted-foreground">{cta.lead}</p> : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {cta.cta ? <SignupButton label={cta.cta} className="sm:min-w-44" /> : null}
        {isLinkLive(site, other.href) ? <SecondaryButton href={other.href} label={other.label} /> : null}
      </div>
      {cta.note ? <p className="mt-4 text-base text-muted-foreground">{cta.note}</p> : null}
    </Section>
  );
}
