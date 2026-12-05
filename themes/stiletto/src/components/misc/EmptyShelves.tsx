/*
 * S11-VERIFY (V-09): what a Stiletto store with no products says on its home and catalog pages, in place of empty carousels and rows.
 * The same words as the other three themes; colours from the theme's own tokens.
 */
export function EmptyShelves() {
  return (
    <section data-empty-shelves="" className="px-4 md:px-12 py-16 md:py-20 text-center bg-[var(--featured-bg)]">
      <h2 className="font-heading text-[26px] md:text-[34px] uppercase tracking-[0.08em] text-[var(--featured-text)] leading-none">
        Products are coming soon
      </h2>
      <p className="mt-4 font-sans text-[15px] text-[var(--featured-card-muted)]">This shop is still filling its shelves.</p>
    </section>
  );
}
