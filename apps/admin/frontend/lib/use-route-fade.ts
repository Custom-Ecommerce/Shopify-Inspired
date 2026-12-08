import { useLayoutEffect, useRef } from "react";

/**
 * Sprint 15 phase 5: the page that has just been swapped in fades up from faint (motion.css, .mz-page). Only the class is added, so nothing is mounted again and
 * no form loses what was typed. The first load does not fade, and neither does the POS counter (a "bleed" page).
 */
export function useRouteFade(pathname: string): void {
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const content = document.querySelector<HTMLElement>("[data-page-content]");
    if (content === null || content.parentElement?.dataset.pageVariant === "bleed") return;
    content.classList.remove("mz-page");
    void content.offsetWidth; // so the browser sees the class leave and come back, and plays it again
    content.classList.add("mz-page");
  }, [pathname]);
}
