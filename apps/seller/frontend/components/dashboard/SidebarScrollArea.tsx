"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Sprint 15a (round 2): the navigation list is the ONLY part of the sidebar that scrolls. The brand, store switcher, "Preview store", "View My Store" and the user
 * block stay where they are (the sidebar is a column: fixed top, a `min-h-0 flex-1` scroller, fixed bottom). So that a cut item is never mistaken for the end of
 * the list: a fade at the top and the bottom appears exactly while there is more to scroll in that direction, and the current page's item is scrolled into view
 * when the sidebar opens or the page changes.
 * The first child of this component must be the scroller (an element with overflow-y: auto). The same component is in the admin console (sidebar-scroll-area.tsx).
 */
export function SidebarScrollArea({ children, className }: { children: ReactNode; className?: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [fade, setFade] = useState({ top: false, bottom: false });

  const measure = useCallback(() => {
    const scroller = wrapper.current?.firstElementChild as HTMLElement | null | undefined;
    if (!scroller) return;
    const top = scroller.scrollTop > 2;
    const bottom = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2;
    setFade((before) => (before.top === top && before.bottom === bottom ? before : { top, bottom }));
  }, []);

  useEffect(() => {
    const scroller = wrapper.current?.firstElementChild as HTMLElement | null | undefined;
    if (!scroller) return;
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(scroller);
    if (scroller.firstElementChild) observer?.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [measure]);

  // The current page's item, centred in the list when it is not fully visible.
  useEffect(() => {
    const scroller = wrapper.current?.firstElementChild as HTMLElement | null | undefined;
    const active = scroller?.querySelector<HTMLElement>('[data-active], [aria-current="page"]');
    if (!scroller || !active) return;
    const box = scroller.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.top < box.top + 24 || item.bottom > box.bottom - 24) {
      scroller.scrollTop += item.top - box.top - (box.height - item.height) / 2;
    }
    measure();
  }, [pathname, measure]);

  return (
    <div ref={wrapper} className={cn("relative flex min-h-0 flex-1 flex-col", className)}>
      {children}
      <div
        aria-hidden="true"
        data-scroll-fade="top"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-sidebar to-transparent transition-opacity group-data-[collapsible=icon]:hidden",
          fade.top ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden="true"
        data-scroll-fade="bottom"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-sidebar to-transparent transition-opacity group-data-[collapsible=icon]:hidden",
          fade.bottom ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
