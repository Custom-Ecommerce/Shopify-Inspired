import { PageHeader } from "@/components/marketing/layout/page-header";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import { NotPublished } from "@/components/marketing/pages/not-published";
import { Container } from "@/components/shared/container";
import type { SiteView } from "@/lib/site-content-chain";
import { legalBlocks, legalModel, type LegalKey } from "@/lib/site-view";

/**
 * A legal page: the published document (title, effective date, version, text) and nothing else. No draft notice, no placeholder: when the owner has not published
 * the document the page says so in one plain sentence. The text is plain: it is drawn as paragraphs and "## " headings, never as markup. A long document (three
 * headings or more) starts with a list of its parts.
 */
export function LegalBody({ site, docKey }: { site: SiteView; docKey: LegalKey }) {
  const doc = legalModel(site, docKey);
  if (doc === null) return <NotPublished />;
  const blocks = legalBlocks(doc.body);
  const headings = blocks.flatMap((block, i) => (block.kind === "heading" ? [{ id: "part-" + i, text: block.text }] : []));
  const details = [doc.effectiveDate ? "Effective " + doc.effectiveDate : "", doc.version ? "Version " + doc.version : ""].filter(Boolean);
  return (
    <>
      <PageHeader title={doc.title}>
        {details.length > 0 ? (
          <p className="flex flex-wrap gap-x-6 text-base text-muted-foreground">
            {details.map((detail) => (
              <span key={detail}>{detail}</span>
            ))}
          </p>
        ) : null}
      </PageHeader>
      <Container className="pb-(--mk-section)">
        {headings.length >= 3 ? (
          <nav aria-label="On this page" className="mb-8 max-w-[60ch] border-y border-border py-2">
            <ul>
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a href={"#" + heading.id} className={TEXT_LINK}>
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <div className="space-y-5 text-foreground">
          {blocks.map((block, i) =>
            block.kind === "heading" ? (
              <h2 key={i} id={"part-" + i} className="mk-h3 max-w-[48ch] scroll-mt-20 pt-6">
                {block.text}
              </h2>
            ) : (
              <p key={i} className="mk-body whitespace-pre-line">
                {block.text}
              </p>
            ),
          )}
        </div>
      </Container>
    </>
  );
}
