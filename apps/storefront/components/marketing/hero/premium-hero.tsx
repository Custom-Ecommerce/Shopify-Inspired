/* @markaz/storefront:phase2a-flat-premium-hero */
import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HeroStage } from "./hero-stage";
import { AnnouncementBadge } from "./announcement-badge";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import type { SiteView } from "@/lib/site-content-chain";
import { heroModel } from "@/lib/site-view";
import { getSellerPortalUrl } from "@/lib/urls";

/** The first screen of the home page. Its words are the "Home hero" section of the site content; unpublished, the block is not drawn. */
export function PremiumHero({ site }: { site: SiteView }) {
  const hero = heroModel(site);
  if (hero === null) return null;
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-background py-(--section-y) md:py-(--section-y-md)">
      <Container>
        <div className="grid grid-cols-1 items-center gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className={"flex min-w-0 flex-col items-start " + (hero.dashboard ? "lg:col-span-6" : "lg:col-span-12")}>
            {hero.badge ? <AnnouncementBadge strong={hero.badge.strong} detail={hero.badge.detail} /> : null}

            <h1
              id="hero-heading"
              className={(hero.badge ? "mt-6 " : "") + "motion-title font-heading text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.02em] text-balance text-foreground md:text-5xl lg:text-[4rem]"}
            >
              {hero.headline}
            </h1>

            {hero.lead ? <p className="mt-6 max-w-xl text-lead text-muted-foreground text-pretty">{hero.lead}</p> : null}

            {hero.primaryCta || hero.secondaryCta ? (
              <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                {hero.primaryCta ? (
                  <Button asChild size="xl" className="w-full gap-2 rounded-full shadow-none sm:w-auto">
                    <a href={getSellerPortalUrl("signup")}>
                      {hero.primaryCta} <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
                {hero.secondaryCta ? (
                  <Button asChild variant="outline" size="xl" className="w-full rounded-full shadow-none sm:w-auto">
                    <Link href="/themes">{hero.secondaryCta}</Link>
                  </Button>
                ) : null}
              </div>
            ) : null}

            {hero.note ? <p className="mt-4 text-sm text-muted-foreground">{hero.note}</p> : null}

            {hero.trustPoints.length > 0 ? (
              <ul className="mt-10 flex w-full flex-col divide-y divide-border border-y border-border text-sm text-muted-foreground sm:w-auto sm:flex-row sm:divide-x sm:divide-y-0">
                {hero.trustPoints.map((label) => (
                  <li key={label} className="py-3 sm:px-5 sm:py-0 sm:first:pl-0 sm:last:pr-0">
                    {label}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {hero.dashboard ? (
            <div className="motion-rise min-w-0 lg:col-span-6">
              <HeroStage dashboard={hero.dashboard} />
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
