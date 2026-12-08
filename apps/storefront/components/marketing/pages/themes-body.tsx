import { PageHeader } from "@/components/marketing/layout/page-header";
import { ThemeCard } from "@/components/marketing/themes/theme-card";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { NotPublished } from "@/components/marketing/pages/not-published";
import { Container } from "@/components/shared/container";
import { galleryThemes, toThemeItem } from "@/content/marketing/themes";
import type { SiteView } from "@/lib/site-content-chain";
import { themesModel } from "@/lib/site-view";

/** The Themes page: which themes, in which order and with which pictures is the "Themes showcase" section of the site content. */
export function ThemesBody({ site }: { site: SiteView }) {
  const manifest = galleryThemes();
  const model = themesModel(site, manifest);
  if (model === null || model.page.title === "") return <NotPublished />;
  return (
    <>
      <PageHeader title={model.page.title} lead={model.page.lead || undefined} />

      <Container className="pb-(--mk-section)">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {model.items.map((card, i) => (
            <li key={card.id} className="flex">
              <ThemeCard theme={toThemeItem(manifest.find((entry) => entry.slug === card.id)!, card.image)} headingTag="h2" exampleLabel={model.exampleLabel} priority={i === 0} />
            </li>
          ))}
        </ul>
      </Container>

      <ClosingCta site={site} />
    </>
  );
}
