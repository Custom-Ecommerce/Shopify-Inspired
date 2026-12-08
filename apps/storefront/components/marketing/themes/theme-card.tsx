import Image from "next/image";
import Link from "next/link";
import { TEXT_LINK } from "@/components/marketing/cta/actions";
import type { ThemeItem } from "@/content/marketing/themes";

/**
 * One theme, on the home page and on /themes. With a picture from the Themes showcase it shows that picture (and the admin's label under it); without one it shows the
 * name and the description only: no stand-in screen.
 */
export function ThemeCard({
  theme,
  headingTag = "h3",
  exampleLabel = "",
  priority = false,
  compact = false,
}: {
  theme: ThemeItem;
  headingTag?: "h2" | "h3";
  /** The label under an uploaded picture ("Example store"): the admin's words, from the Themes showcase section. */
  exampleLabel?: string;
  priority?: boolean;
  /** The home page's strip: name, description and the way to the details, nothing else. */
  compact?: boolean;
}) {
  const Heading = headingTag;

  return (
    <article aria-labelledby={`theme-${theme.id}-title`} className="mk-lift flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card">
      {theme.image ? (
        <figure className="border-b border-border bg-muted">
          <div className="relative aspect-[4/3]">
            <Image src={theme.image.url} alt={theme.image.alt} fill priority={priority} sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw" className="object-cover object-top" />
          </div>
          {exampleLabel ? <figcaption className="px-5 py-2 text-sm text-muted-foreground">{exampleLabel}</figcaption> : null}
        </figure>
      ) : null}

      <div className="flex flex-1 flex-col gap-3 p-5">
        <Heading id={`theme-${theme.id}-title`} className="mk-h3 text-foreground">
          {theme.name}
        </Heading>
        <p className="text-base leading-relaxed text-muted-foreground">{theme.description}</p>
        {!compact && theme.suits.length > 0 ? <p className="text-base leading-relaxed text-foreground">For {theme.suits.join(", ").toLowerCase()}</p> : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-2">
          {compact ? null : <span className="text-base text-muted-foreground">Free on every plan</span>}
          <Link href={`/themes/${theme.id}`} className={TEXT_LINK}>
            Details
            <span className="sr-only"> of the {theme.name} theme</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
