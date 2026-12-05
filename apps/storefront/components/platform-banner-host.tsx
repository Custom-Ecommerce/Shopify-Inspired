"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { PublicPlatformBanner } from "@markaz/contracts/platform-banner";
import { PlatformBannerBar } from "@markaz/storefront-data/platform-banner";
import { platformBannerCloseCookie, platformBannerHiddenOn } from "@markaz/storefront-data/platform-banner-rules";

/*
 * S11-B9c (D-132): the storefront's one place for the platform announcement bar. The tenant layout renders it above the theme; no theme knows about it
 * and the seller cannot remove it. It is not drawn on checkout or on an order's confirmation page.
 *
 * It sits in normal flow and scrolls away with the page. A theme with a sticky header needs nothing. A theme whose header is position: fixed (Stiletto)
 * would cover it, so while it is on screen the header is pushed down by what is still visible (the same technique as the preview strip). In a preview the
 * strip sits below this bar and its own offset already includes this bar's height, so its rule, which comes later, is the one that applies.
 */
const OFFSET_CSS = `header[data-section="header"].fixed{margin-top:var(--platform-banner-offset,0px);transition-property:color,background-color,border-color,opacity}`;

export function PlatformBannerHost({ banner, closed }: { banner: PublicPlatformBanner; closed: boolean }) {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(closed);
  const ref = useRef<HTMLDivElement>(null);
  const visible = !dismissed && !platformBannerHiddenOn(pathname);

  useEffect(() => {
    const element = ref.current;
    if (!visible || !element) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--platform-banner-offset", Math.max(0, element.getBoundingClientRect().bottom) + "px");
    update();
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    sizes?.observe(element);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      sizes?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--platform-banner-offset");
      // The preview strip below measures itself on resize: without this it would keep room for a bar that has gone.
      window.dispatchEvent(new Event("resize"));
    };
  }, [visible]);

  if (!visible) return null;

  const close = () => {
    document.cookie = platformBannerCloseCookie(banner.version, window.location.protocol === "https:");
    setDismissed(true);
  };

  return (
    <div ref={ref}>
      <style dangerouslySetInnerHTML={{ __html: OFFSET_CSS }} />
      <PlatformBannerBar banner={banner} onClose={close} />
    </div>
  );
}
