/* @markaz/storefront:phase2a-flat-hero-stage */
import * as React from "react";

/**
 * Right column of the hero: a plain list of what the seller dashboard has. Sprint 15 phase 3: the title and the rows come from the Home hero section of the site
 * content (the verified list from phase 1 is its seed: every row names a real area of the seller dashboard, with no numbers on purpose). No rows: nothing is drawn.
 */
export function HeroStage({ dashboard }: { dashboard: { title: string; items: ReadonlyArray<{ title: string; detail: string }> } | null }) {
  if (dashboard === null) return null;
  return (
    <section aria-labelledby="hero-dashboard-heading" className="relative mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-border bg-surface-1 lg:max-w-none">
      {dashboard.title ? (
        <div className="border-b border-border px-5 py-4">
          <h2 id="hero-dashboard-heading" className="text-sm font-medium text-foreground">
            {dashboard.title}
          </h2>
        </div>
      ) : null}
      <ul className="divide-y divide-border">
        {dashboard.items.map((area) => (
          <li key={area.title} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <span className="text-sm font-medium text-foreground">{area.title}</span>
            {area.detail ? <span className="text-sm text-muted-foreground sm:text-right">{area.detail}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
