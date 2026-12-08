import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  id: string;
  /** The admin's small label. Empty: not drawn. */
  eyebrow?: string;
  /** The admin's title. Empty: the heading is there for screen readers only, with `fallback` as its words, so the block still has a name. */
  title: string;
  fallback: string;
  lead?: string;
  className?: string;
}

/** The heading of a block: left aligned, the label in plain sentence case, the intro held to a readable width. */
export function SectionHeading({ id, eyebrow, title, fallback, lead, className }: SectionHeadingProps) {
  if (!title) {
    return (
      <h2 id={id} className="sr-only">
        {fallback}
      </h2>
    );
  }
  return (
    <div className={cn("mb-10 flex flex-col gap-3 md:mb-12", className)}>
      {eyebrow ? <p className="text-base font-medium text-muted-foreground">{eyebrow}</p> : null}
      <h2 id={id} data-slot="section-heading" className="mk-h2 max-w-3xl text-foreground">
        {title}
      </h2>
      {lead ? <p className="mk-lead text-muted-foreground">{lead}</p> : null}
    </div>
  );
}
