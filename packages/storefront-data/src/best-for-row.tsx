/*
 * S11-D: the "Best for" row a HOST puts under a theme's footer: the Theme Lab and the storefront's seller preview. Like the notice strip (host-strip.tsx) it is
 * not part of any theme: no theme imports it and it is not exported from the package index, only from "@markaz/storefront-data/best-for-row". The live
 * storefront never renders it (test/host-strip.check.ts). The words come from the theme manifest's optional `bestFor`; without it there is no row.
 *
 * Normal flow, not sticky, nothing focusable. The look is self-contained (own class names, neutral greys, a system font) so a theme's stylesheet does not
 * restyle it; dark follows html[data-mode="dark"]. The words are English, so the row says lang="en" and runs left to right in any store.
 */

export interface BestForRowProps {
  readonly bestFor: { readonly niches: readonly string[]; readonly summary: string } | undefined;
}

const CSS = `
.mz-best-for{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;width:100%;margin:0;padding:12px 16px;background:#f4f4f5;color:#18181b;border-top:1px solid #d4d4d8;font:400 13px/20px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:normal;text-transform:none;text-align:center}
.mz-best-for__label{margin:0;padding:0;font-weight:600}
.mz-best-for__chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0;padding:0;list-style:none}
.mz-best-for__chip{margin:0;padding:1px 10px;border:1px solid #d4d4d8;border-radius:999px;background:#fff;white-space:nowrap}
.mz-best-for__summary{margin:0;padding:0;font:inherit;color:#52525b}
@media (max-width:640px){
.mz-best-for{flex-direction:column;align-items:flex-start;text-align:left}
.mz-best-for__chips{justify-content:flex-start}
}
html[data-mode="dark"] .mz-best-for{background:#18181b;color:#f4f4f5;border-top-color:#3f3f46}
html[data-mode="dark"] .mz-best-for__chip{border-color:#3f3f46;background:#27272a}
html[data-mode="dark"] .mz-best-for__summary{color:#a1a1aa}
`;

export function BestForRow({ bestFor }: BestForRowProps) {
  if (!bestFor || bestFor.niches.length === 0) return null;
  return (
    <aside className="mz-best-for" aria-labelledby="mz-best-for-label" lang="en" dir="ltr">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <span id="mz-best-for-label" className="mz-best-for__label">
        Best for
      </span>
      <ul className="mz-best-for__chips">
        {bestFor.niches.map((niche) => (
          <li key={niche} className="mz-best-for__chip">
            {niche}
          </li>
        ))}
      </ul>
      <p className="mz-best-for__summary">{bestFor.summary}</p>
    </aside>
  );
}
