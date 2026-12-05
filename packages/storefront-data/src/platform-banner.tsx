/*
 * S11-B9c (D-132): the look of the platform's announcement bar. It belongs to the HOST: the storefront draws it above a store's theme, and the admin
 * console draws the same component as its preview. It is not part of any theme: no theme imports it, ThemeModule does not know it, and it is not
 * exported from the package index, only from "@markaz/storefront-data/platform-banner" (test/platform-banner.check.ts).
 *
 * Normal flow, not sticky. The look is self-contained (own class names, fixed colours, a system font) so a theme's stylesheet does not restyle it. Every
 * colour pair is at least 4.5:1. Dark follows html[data-mode="dark"]; `forceMode` pins it for the console's preview. A scrolling message pauses on hover
 * and focus, and stands still and wraps with reduced motion; it is read once, from the hidden text, and the moving copies are decoration.
 *
 * Narrow (the bar's own width up to 480 px, a phone): smaller type and at most two lines. With Urdu, one line each and the button after the Urdu line;
 * without it, two lines of English with the button beside. Text that does not fit is cut with an ellipsis (screen readers still get all of it).
 */

import type { PublicPlatformBanner } from "@markaz/contracts/platform-banner";

const COPIES = 4;

const COLOURS = {
  info: {
    light: { bg: "#f1f5f9", text: "#0f172a", line: "#cbd5e1", pill: "#0f172a", pillText: "#ffffff" },
    dark: { bg: "#1e293b", text: "#f1f5f9", line: "#334155", pill: "#f1f5f9", pillText: "#0f172a" },
  },
  promo: {
    light: { bg: "#fdf0f3", text: "#4a0d23", line: "#f3c4d1", pill: "#a3224a", pillText: "#ffffff" },
    dark: { bg: "#3a1422", text: "#fde7ee", line: "#6b2740", pill: "#fbd0dd", pillText: "#3a1422" },
  },
} as const;

/** The colours as tested: exported so the check can measure their contrast. */
export const PLATFORM_BANNER_COLOURS = COLOURS;

/** One set of colours: the shape of every tone, not one tone's literal values (as const makes each value its own type). */
type Tone = Readonly<Record<"bg" | "text" | "line" | "pill" | "pillText", string>>;

const vars = (tone: Tone) =>
  `--mz-pb-bg:${tone.bg};--mz-pb-text:${tone.text};--mz-pb-line:${tone.line};--mz-pb-pill:${tone.pill};--mz-pb-pill-text:${tone.pillText}`;

const CSS = `
.mz-pb{box-sizing:border-box;container-type:inline-size;display:flex;align-items:center;gap:4px;width:100%;max-width:100%;margin:0;padding:0 4px 0 0;background:var(--mz-pb-bg);color:var(--mz-pb-text);border-bottom:1px solid var(--mz-pb-line);font:500 13px/20px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Naskh Arabic",sans-serif;letter-spacing:normal;text-transform:none;text-align:center;direction:ltr;position:relative}
.mz-pb[data-style="info"]{${vars(COLOURS.info.light)}}
.mz-pb[data-style="promo"]{${vars(COLOURS.promo.light)}}
.mz-pb[data-style="info"][data-force="dark"],html[data-mode="dark"] .mz-pb[data-style="info"]:not([data-force="light"]){${vars(COLOURS.info.dark)}}
.mz-pb[data-style="promo"][data-force="dark"],html[data-mode="dark"] .mz-pb[data-style="promo"]:not([data-force="light"]){${vars(COLOURS.promo.dark)}}
.mz-pb *{box-sizing:border-box}
.mz-pb__inner{display:flex;flex:1 1 auto;min-width:0;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:14px;min-height:44px;padding:4px 0 4px 16px}
.mz-pb__message{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:14px;min-width:0;margin:0;padding:0;font:inherit;color:inherit;overflow-wrap:anywhere}
.mz-pb__second{display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:14px;min-width:0}
.mz-pb__text{display:inline-block}
.mz-pb__ur{line-height:24px}
.mz-pb__button{display:inline-flex;flex:none;align-items:center;min-height:44px;margin:-4px 0;padding:0 2px;color:inherit;text-decoration:none}
.mz-pb__pill{display:inline-flex;align-items:center;gap:8px;padding:3px 14px;border-radius:999px;background:var(--mz-pb-pill);color:var(--mz-pb-pill-text);font-weight:600;white-space:nowrap}
.mz-pb__button:hover .mz-pb__pill{text-decoration:underline}
.mz-pb__button:focus-visible{outline:none}
.mz-pb__button:focus-visible .mz-pb__pill{outline:2px solid var(--mz-pb-text);outline-offset:2px}
.mz-pb__close{display:inline-flex;flex:none;align-items:center;justify-content:center;width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:8px;background:transparent;color:inherit;cursor:pointer}
.mz-pb__close:hover{background:var(--mz-pb-line)}
.mz-pb__close:focus-visible,.mz-pb__window:focus-visible{outline:2px solid var(--mz-pb-text);outline-offset:-2px}
.mz-pb[data-closable="false"] .mz-pb__inner{padding-right:12px}
.mz-pb__window{flex:1 1 200px;min-width:0;overflow:hidden;white-space:nowrap}
.mz-pb__track{display:flex;width:max-content;animation:mz-pb-move 40s linear infinite}
.mz-pb__half{display:flex}
.mz-pb__item{display:flex;column-gap:12px;padding:0 28px}
.mz-pb__window:hover .mz-pb__track,.mz-pb__window:focus .mz-pb__track,.mz-pb:focus-within .mz-pb__track{animation-play-state:paused}
.mz-pb__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@keyframes mz-pb-move{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){
.mz-pb__window{white-space:normal}
.mz-pb__track{width:100%;justify-content:center;animation:none}
.mz-pb__half{justify-content:center}
.mz-pb__half + .mz-pb__half,.mz-pb__item + .mz-pb__item{display:none}
.mz-pb__item{flex-wrap:wrap;justify-content:center;padding:0}
}
@container (max-width:480px){
.mz-pb__inner{flex-wrap:nowrap;column-gap:8px;padding:2px 0 2px 10px;font-size:11px;line-height:16px}
.mz-pb__message{flex:1 1 auto;flex-wrap:nowrap;column-gap:8px}
.mz-pb__message[data-lines="two"]{flex-direction:column;align-items:stretch}
.mz-pb__text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;min-width:0}
.mz-pb__message[data-lines="two"] .mz-pb__text{display:block;white-space:nowrap;text-overflow:ellipsis}
.mz-pb__ur{font-size:11.5px;line-height:20px}
.mz-pb__second{display:flex;flex-wrap:nowrap;column-gap:8px}
.mz-pb__button{position:relative;flex:none;max-width:42%;min-height:0;margin:0;padding:0}
.mz-pb__button::after{content:"";position:absolute;left:-6px;right:-6px;top:50%;height:44px;transform:translateY(-50%)}
.mz-pb__message[data-lines="two"] .mz-pb__button::after{top:auto;bottom:-6px;height:46px;transform:none}
.mz-pb__pill{display:block;max-width:100%;padding:0 8px;line-height:17px;overflow:hidden;text-overflow:ellipsis}
.mz-pb__pill [lang="ur"]{display:none}
.mz-pb__window{flex:1 1 0}
}
@media (prefers-reduced-motion:reduce){
@container (max-width:480px){
.mz-pb__window{white-space:nowrap}
.mz-pb__half{width:100%;min-width:0}
.mz-pb__item{flex-direction:column;flex-wrap:nowrap;width:100%;min-width:0}
.mz-pb__item .mz-pb__text{display:block;white-space:nowrap;text-overflow:ellipsis}
}
}
`;

function Message({ banner }: { banner: PublicPlatformBanner }) {
  return (
    <>
      <span className="mz-pb__text" lang="en" dir="auto">
        {banner.textEn}
      </span>
      {banner.textUr !== null && banner.textUr !== "" && (
        <span className="mz-pb__text mz-pb__ur" lang="ur" dir="auto">
          {banner.textUr}
        </span>
      )}
    </>
  );
}

export interface PlatformBannerBarProps {
  readonly banner: PublicPlatformBanner;
  /** Called by the close button. The button is drawn only for a banner a shopper may close. */
  readonly onClose?: () => void;
  /** Pins the colours (the console's light and dark previews). A store leaves it out and follows its own mode. */
  readonly forceMode?: "light" | "dark";
}

export function PlatformBannerBar({ banner, onClose, forceMode }: PlatformBannerBarProps) {
  const link = banner.linkUrl !== null && banner.buttonEn !== null ? banner.linkUrl : null;
  const urdu = banner.textUr !== null && banner.textUr !== "" ? banner.textUr : null;
  const button =
    link === null ? null : (
      <a className="mz-pb__button" href={link} rel="nofollow noopener">
        <span className="mz-pb__pill">
          <span lang="en" dir="auto">
            {banner.buttonEn}
          </span>
          {banner.buttonUr !== null && banner.buttonUr !== "" && (
            <span lang="ur" dir="auto">
              {banner.buttonUr}
            </span>
          )}
        </span>
      </a>
    );
  return (
    <div
      className="mz-pb"
      role="region"
      aria-label="Announcement from Markazify"
      data-platform-banner=""
      data-style={banner.style}
      data-force={forceMode}
      data-closable={banner.dismissible ? "true" : "false"}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mz-pb__inner">
        {banner.scroll ? (
          // Focusable so a tap or the keyboard can stop the movement; hover does the same.
          <div className="mz-pb__window" tabIndex={0}>
            <p className="mz-pb__sr">
              <Message banner={banner} />
            </p>
            <div className="mz-pb__track" aria-hidden="true">
              {[0, 1].map((half) => (
                <div key={half} className="mz-pb__half">
                  {Array.from({ length: COPIES }, (_, copy) => (
                    <span key={copy} className="mz-pb__item">
                      <Message banner={banner} />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="mz-pb__message" data-lines={urdu === null ? "one" : "two"}>
            <span className="mz-pb__text" lang="en" dir="auto">
              {banner.textEn}
            </span>
            {urdu === null ? (
              button
            ) : (
              <span className="mz-pb__second">
                <span className="mz-pb__text mz-pb__ur" lang="ur" dir="auto">
                  {urdu}
                </span>
                {button}
              </span>
            )}
          </p>
        )}
        {/* A moving message keeps its button beside it, still. */}
        {banner.scroll && button}
      </div>
      {banner.dismissible && (
        <button type="button" className="mz-pb__close" aria-label="Close announcement" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </svg>
        </button>
      )}
    </div>
  );
}
