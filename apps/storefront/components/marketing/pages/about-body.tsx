import { PageHeader } from "@/components/marketing/layout/page-header";
import { ClosingCta } from "@/components/marketing/cta/closing-cta";
import { NotPublished } from "@/components/marketing/pages/not-published";
import { Container } from "@/components/shared/container";
import type { SiteView } from "@/lib/site-content-chain";
import { aboutModel } from "@/lib/site-view";

/** The About page: the "About page" section of the site content. */
export function AboutBody({ site }: { site: SiteView }) {
  const about = aboutModel(site);
  if (about === null) return <NotPublished />;
  return (
    <>
      <PageHeader title={about.title} lead={about.lead || undefined} />
      {about.paragraphs.length > 0 ? (
        <Container className="pb-(--mk-section)">
          <div className="space-y-5 text-foreground">
            {about.paragraphs.map((paragraph, i) => (
              <p key={i} className="mk-body">
                {paragraph}
              </p>
            ))}
          </div>
        </Container>
      ) : null}
      <ClosingCta site={site} />
    </>
  );
}
