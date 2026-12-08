import { PageHeader } from "@/components/marketing/layout/page-header";
import { NotPublished } from "@/components/marketing/pages/not-published";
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
        <div className="mx-auto w-full max-w-3xl px-4 pb-(--section-y) sm:px-6 lg:px-8">
          <div className="space-y-5 text-lead leading-relaxed text-muted-foreground">
            {about.paragraphs.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
