import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Reveal } from "@/components/shared/reveal";
import { ViewAllLink } from "@/components/shared/view-all-link";
import { galleryThemes, toThemeItem } from "@/content/marketing/themes";
import type { SiteView } from "@/lib/site-content-chain";
import { themesModel } from "@/lib/site-view";
import { ThemeCard } from "./theme-card";

/** The home page shows the first four themes of the list at most; /themes has the full set. The list, its order and the pictures are the "Themes showcase" section. */
export function ThemeShowcase({ site }: { site: SiteView }) {
  const manifest = galleryThemes();
  const model = themesModel(site, manifest);
  if (model === null) return null;
  const featured = model.items.slice(0, 4);
  return (
    <Section id="themes" labelledBy="themes-heading">
      <div className="flex flex-col items-center">
        {model.home.title ? <SectionHeading id="themes-heading" eyebrow={model.home.eyebrow || undefined} title={model.home.title} lead={model.home.lead || undefined} align="center" /> : <h2 id="themes-heading" className="sr-only">Themes</h2>}

        <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((card, i) => {
            const entry = manifest.find((candidate) => candidate.slug === card.id)!;
            return <ThemeCard key={card.id} theme={toThemeItem(entry, card.image)} index={i} exampleLabel={model.exampleLabel} />;
          })}
        </div>

        <Reveal delay={200} className="mt-12">
          <ViewAllLink href="/themes">View all themes</ViewAllLink>
        </Reveal>
      </div>
    </Section>
  );
}
