import type { ReactNode } from "react";

/*
 * The look-up pages (order, tracking, review): on a wide screen a dyed panel says what the page is for and what is needed, and the form stands beside it.
 * On a phone the panel is a short heading above the form. One heading, one form.
 */
export function LookupLayout({ title, note, points = [], children }: { title: string; note: string; points?: string[]; children: ReactNode }) {
  return (
    <div className="r-wrap grid items-start gap-6 pt-4 r-tail lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12 lg:pt-10">
      <header data-block="2" className="flex flex-col gap-3 rounded-panel px-5 py-6 r-block-2 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:min-h-96 lg:justify-end lg:p-10">
        <h1 className="text-h1">{title}</h1>
        <p className="max-w-md">{note}</p>
        {points.length > 0 ? (
          <ul className="hidden flex-col gap-2 border-t border-current/25 pt-4 text-small lg:flex">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </header>
      <div className="flex min-w-0 max-w-xl flex-col gap-4">{children}</div>
    </div>
  );
}
