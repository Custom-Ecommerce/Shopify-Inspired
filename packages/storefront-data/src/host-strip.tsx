"use client";

import { useEffect, useRef } from "react";

/*
 * S11-A: the thin notice strip a HOST puts above a theme: the Theme Lab (fake data) and the storefront's seller preview. It is not part of any theme: no theme
 * imports it, ThemeModule does not know it, and it is not exported from the package index, only from "@markaz/storefront-data/host-strip". The live storefront
 * never renders it (test/host-strip.check.ts).
 *
 * It sits in normal flow at the very top and scrolls away with the page. A theme with a sticky header needs nothing. A theme whose header is position: fixed
 * (Stiletto) would cover it, so the strip publishes how much of itself is still on screen as --host-strip-offset and pushes that header down by as much.
 *
 * The look is self-contained (its own class names, fixed colours: #1c1917 on #fde68a, the same in light and dark) so a theme's stylesheet does not restyle it.
 * Nothing in it is focusable. The moving copies are decorative; the sentence is read once from the hidden text. Reduced motion: one still, centred sentence.
 */

const TEXT = {
  demo: "All data on this page is demo data",
  preview: "Preview mode: this is not your live store",
} as const;

/** Enough copies in each half to fill a very wide screen. The track holds two equal halves and moves by one of them. */
const COPIES = 12;

const CSS = `
:root{--host-strip-offset:28px}
.mz-host-strip{display:block;position:relative;box-sizing:border-box;height:28px;margin:0;padding:0;overflow:hidden;background:#fde68a;color:#1c1917;font:600 12px/28px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0.02em;text-transform:none;white-space:nowrap;direction:ltr}
.mz-host-strip__track{display:flex;width:max-content;animation:mz-host-strip-move 70s linear infinite}
.mz-host-strip__half{display:flex}
.mz-host-strip__item{display:block;padding:0 24px}
.mz-host-strip:hover .mz-host-strip__track{animation-play-state:paused}
.mz-host-strip__text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@keyframes mz-host-strip-move{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){
.mz-host-strip__track{width:100%;justify-content:center;animation:none}
.mz-host-strip__half + .mz-host-strip__half,.mz-host-strip__item + .mz-host-strip__item{display:none}
}
header[data-section="header"].fixed{margin-top:var(--host-strip-offset,0px);transition-property:color,background-color,border-color,opacity}
`;

export function HostStrip({ kind }: { kind: keyof typeof TEXT }) {
  const ref = useRef<HTMLDivElement>(null);
  const text = TEXT[kind];

  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--host-strip-offset", Math.max(0, strip.getBoundingClientRect().bottom) + "px");
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--host-strip-offset");
    };
  }, []);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div ref={ref} className="mz-host-strip" role="status" data-host-strip={kind}>
        <span className="mz-host-strip__text">{text}</span>
        <div className="mz-host-strip__track" aria-hidden="true">
          {[0, 1].map((half) => (
            <div key={half} className="mz-host-strip__half">
              {Array.from({ length: COPIES }, (_, copy) => (
                <span key={copy} className="mz-host-strip__item">
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
