import type { ReactNode } from "react";

/*
 * The look-up pages (order, tracking, review): a centred title that says what the page is for and what is needed, then one narrow form under it.
 */
export function LookupLayout({ title, note, points = [], children }: { title: string; note: string; points?: string[]; children: ReactNode }) {
  return (
    <div className="n-wrap flex flex-col items-center n-tail">
      <header className="flex max-w-xl flex-col items-center gap-3 pt-10 pb-8 text-center md:pt-20">
        <h1 className="text-h1">{title}</h1>
        <p className="text-subtle">{note}</p>
        {points.length > 0 ? (
          <ul className="flex flex-col gap-1 pt-1 text-caption text-muted-foreground">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </header>
      <div className="flex w-full min-w-0 max-w-xl flex-col gap-4">{children}</div>
    </div>
  );
}
