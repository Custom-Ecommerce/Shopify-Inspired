import Image from "next/image";
import Link from "next/link";
import { SignupButton, TEXT_LINK } from "@/components/marketing/cta/actions";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { PageHeader } from "@/components/marketing/layout/page-header";
import { Container } from "@/components/shared/container";
import { Section } from "@/components/shared/section";
import { galleryThemes, toThemeItem } from "@/content/marketing/themes";
import type { SiteView } from "@/lib/site-content-chain";
import { themesModel } from "@/lib/site-view";

/**
 * One theme's page. Only a theme the Themes showcase lists has one (the page file answers 404 for any other). The picture is the showcase's; without one the page is
 * the name, the description and the way to use it. The other themes are listed below, so there is no need to go back to choose another.
 */
export function ThemeDetailBody({ site, slug }: { site: SiteView; slug: string }) {
  const manifest = galleryThemes();
  const model = themesModel(site, manifest);
  const card = model?.items.find((item) => item.id === slug);
  const entry = manifest.find((candidate) => candidate.slug === slug);
  if (model === null || card === undefined || entry === undefined) return null;
  const theme = toThemeItem(entry, card.image);
  const others = model.items.filter((item) => item.id !== slug);

  return (
    <>
      <PageHeader title={`${theme.name} theme`} lead={theme.description}>
        {theme.suits.length > 0 ? <p className="mk-body text-foreground">For {theme.suits.join(", ").toLowerCase()}</p> : null}
        <p className="text-base text-muted-foreground">Free on every plan.</p>
        <div className="mt-2 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-6">
          <SignupButton />
          <Link href="/themes" className={TEXT_LINK}>
            All themes
          </Link>
        </div>
      </PageHeader>

      {theme.image ? (
        <Container className="pb-(--mk-section)">
          <figure className="overflow-hidden rounded-xl border border-border bg-muted">
            <div className="relative aspect-[16/10]">
              <Image src={theme.image.url} alt={theme.image.alt} fill priority sizes="(min-width: 1152px) 1088px, 95vw" className="object-cover object-top" />
            </div>
            {model.exampleLabel ? <figcaption className="px-5 py-3 text-base text-muted-foreground">{model.exampleLabel}</figcaption> : null}
          </figure>
        </Container>
      ) : null}

      {others.length > 0 ? (
        <Section labelledBy="other-themes-heading" tone="muted">
          <h2 id="other-themes-heading" className="mk-h2 mb-6 text-foreground">
            Other themes
          </h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {others.map((item) => (
              <li key={item.id}>
                <Link href={`/themes/${item.id}`} className={TEXT_LINK}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <ClosingCta site={site} />
    </>
  );
}
