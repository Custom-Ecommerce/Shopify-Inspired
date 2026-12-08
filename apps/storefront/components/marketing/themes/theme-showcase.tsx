import Link from "next/link";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { galleryThemes, toThemeItem } from "@/content/marketing/themes";
import type { SiteView } from "@/lib/site-content-chain";
import { isLinkLive, themesModel } from "@/lib/site-view";
import { ThemeCard } from "./theme-card";

/** The home page shows the first four themes of the list at most; /themes has the full set. The list, its order and the pictures are the "Themes showcase" section. */
export function ThemeShowcase({ site }: { site: SiteView }) {
  const manifest = galleryThemes();
  const model = themesModel(site, manifest);
  // Without its own page (no page title) the strip would link to nothing, so it goes too.
  if (model === null || !isLinkLive(site, "/themes")) return null;
  const featured = model.items.slice(0, 4);
  return (
    <Section id="themes" labelledBy="themes-heading">
      <SectionHeading id="themes-heading" eyebrow={model.home.eyebrow} title={model.home.title} fallback="Themes" lead={model.home.lead} />

      <ul data-reveal-stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((card) => (
          <li key={card.id} className="flex">
            <ThemeCard theme={toThemeItem(manifest.find((entry) => entry.slug === card.id)!, card.image)} exampleLabel={model.exampleLabel} compact />
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <Link href="/themes" className={TEXT_LINK}>
          See all themes
        </Link>
      </div>
    </Section>
  );
}
