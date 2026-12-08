import { PageHeader } from "@/components/marketing/layout/page-header";
import { NotPublished } from "@/components/marketing/pages/not-published";
import type { SiteView } from "@/lib/site-content-chain";
import { legalBlocks, legalModel, type LegalKey } from "@/lib/site-view";

/**
 * A legal page: the published document (title, effective date, version, text) and nothing else. No draft notice, no placeholder: when the owner has not published
 * the document the page says so in one plain sentence. The text is plain: it is drawn as paragraphs and "## " headings, never as markup.
 */
export function LegalBody({ site, docKey }: { site: SiteView; docKey: LegalKey }) {
  const doc = legalModel(site, docKey);
  if (doc === null) return <NotPublished />;
  const details = [doc.effectiveDate ? "Effective " + doc.effectiveDate : "", doc.version ? "Version " + doc.version : ""].filter(Boolean).join(" · ");
  return (
    <>
      <PageHeader title={doc.title} lead={details || undefined} />
      <div className="mx-auto w-full max-w-3xl px-4 pb-(--section-y) sm:px-6 lg:px-8">
        <div className="space-y-5 text-body leading-relaxed text-muted-foreground [&_h2]:mt-12 [&_h2]:mb-2 [&_h2]:text-h3 [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground">
          {legalBlocks(doc.body).map((block, i) => (block.kind === "heading" ? <h2 key={i}>{block.text}</h2> : <p key={i}>{block.text}</p>))}
        </div>
      </div>
    </>
  );
}
