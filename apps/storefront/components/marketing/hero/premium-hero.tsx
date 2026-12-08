import Image from "next/image";
import { Check } from "lucide-react";
import { SecondaryButton, SignupButton } from "@/components/marketing/cta/actions";
import { Container } from "@/components/shared/container";
import type { SiteView } from "@/lib/site-content-chain";
import { heroModel, isLinkLive } from "@/lib/site-view";
import { ShopIllustration } from "./shop-illustration";

/**
 * The first screen of the home page: what Markazify is (the headline and one sentence), the one primary action, and an honest picture: the one the owner uploaded,
 * or the drawing. Its words are the "Home hero" section of the site content; unpublished, the block is not drawn.
 */
export function PremiumHero({ site }: { site: SiteView }) {
  const hero = heroModel(site);
  if (hero === null) return null;
  const secondary = hero.secondaryCta && isLinkLive(site, "/themes") ? hero.secondaryCta : "";
  return (
    <section aria-labelledby="hero-heading" className="pb-14 pt-8 md:pb-20 md:pt-14">
      <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <div className="flex min-w-0 flex-col items-start">
          {hero.badge ? (
            <p className="mb-4 flex flex-wrap items-center gap-x-2 text-base text-muted-foreground">
              {hero.badge.strong ? <span className="font-semibold text-foreground">{hero.badge.strong}</span> : null}
              {hero.badge.detail ? <span>{hero.badge.detail}</span> : null}
            </p>
          ) : null}

          <h1 id="hero-heading" className="mk-display mk-hero-slide text-foreground">
            {hero.headline}
          </h1>

          {hero.lead ? <p className="mk-lead mk-hero-slide mt-5 text-muted-foreground">{hero.lead}</p> : null}

          {hero.primaryCta || secondary ? (
            <div className="mk-hero-rise mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              {hero.primaryCta ? <SignupButton label={hero.primaryCta} className="sm:min-w-44" /> : null}
              {secondary ? <SecondaryButton href="/themes" label={secondary} /> : null}
            </div>
          ) : null}

          {hero.note ? <p className="mt-4 text-base text-muted-foreground">{hero.note}</p> : null}

          {hero.trustPoints.length > 0 ? (
            <ul className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-base text-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
              {hero.trustPoints.map((label) => (
                <li key={label} className="flex items-start gap-2">
                  <Check className="mt-1 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className={"mx-auto w-full max-w-md min-w-0 lg:max-w-none " + (hero.screenshot ? "mk-hero-slide" : "mk-hero-rise")}>
          {hero.screenshot ? (
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-muted">
              <Image src={hero.screenshot.url} alt={hero.screenshot.alt} fill priority sizes="(min-width: 1024px) 46vw, (min-width: 640px) 448px, 90vw" className="object-cover object-top" />
            </div>
          ) : (
            <ShopIllustration className="h-auto w-full" />
          )}
        </div>
      </Container>
    </section>
  );
}
