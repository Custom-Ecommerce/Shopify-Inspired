import Link from "next/link";
import { storePaths, type ArticleCardVM } from "@markaz/storefront-data";
import { SectionHead } from "../states";

/** The three newest articles. A post without a cover is set as words with a rule above, never as an empty picture box. */
export function Journal({ articles }: { articles: ArticleCardVM[] }) {
  const shown = articles.slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <section aria-label="From the journal" className="r-wrap r-section">
      <SectionHead title="From the journal" href={storePaths.blog} />
      <ul className="grid gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-5">
        {shown.map((article) => (
          <li key={article.id} className="group relative flex min-w-0 flex-col gap-2">
            {article.coverUrl ? (
              <span className="block overflow-hidden rounded-soft bg-media">
                <img src={article.coverUrl} alt="" loading="lazy" width={800} height={533} className="aspect-[3/2] w-full object-cover transition-transform duration-(--duration-slow) ease-out-soft group-hover:scale-[1.04]" />
              </span>
            ) : (
              // No cover: the block with the title on it, in the same proportions.
              <span aria-hidden className="flex aspect-[3/2] items-end rounded-soft p-5 r-block-1">
                <span dir="auto" className="line-clamp-3 font-heading text-h2">
                  {article.title}
                </span>
              </span>
            )}
            <div className="flex flex-col gap-2 pt-1">
              {article.dateLabel ? (
                <time dateTime={article.dateIso ?? undefined} className="text-caption text-muted-foreground">
                  {article.dateLabel}
                </time>
              ) : null}
              <h3 dir="auto" className="text-h3">
                <Link href={article.href} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">
                  {article.title}
                </Link>
              </h3>
              {article.excerpt ? (
                <p dir="auto" className="line-clamp-2 text-small text-subtle">
                  {article.excerpt}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
