import Link from "next/link";
import { storePaths, type ArticleCardVM } from "@markaz/storefront-data";
import { SectionHead } from "../states";

/** The three newest articles. A post without a cover stands as its title on a quiet ground, never as an empty picture box. */
export function Journal({ articles }: { articles: ArticleCardVM[] }) {
  const shown = articles.slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <section aria-label="From the journal" className="n-wrap n-section">
      <SectionHead title="From the journal" href={storePaths.blog} />
      <ul className="grid gap-x-3 gap-y-10 md:grid-cols-3 xl:gap-x-6">
        {shown.map((article) => (
          <li key={article.id} className="group relative flex min-w-0 flex-col items-center gap-3 text-center">
            {article.coverUrl ? (
              <span className="block w-full overflow-hidden bg-media">
                <img src={article.coverUrl} alt="" loading="lazy" width={800} height={533} className="aspect-[3/2] w-full object-cover transition-transform duration-(--duration-picture) ease-out-soft group-hover:scale-[1.03]" />
              </span>
            ) : (
              <span aria-hidden className="flex aspect-[3/2] w-full items-center justify-center bg-surface p-6">
                <span dir="auto" className="line-clamp-3 font-heading text-h3">
                  {article.title}
                </span>
              </span>
            )}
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
              <p dir="auto" className="line-clamp-2 max-w-sm text-small text-subtle">
                {article.excerpt}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
