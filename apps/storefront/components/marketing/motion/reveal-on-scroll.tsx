"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { motionAllowed } from "@/lib/motion-allowed";

/**
 * Sprint 15 phase 5: a block marked data-reveal that is below the fold rises once as it scrolls in (marketing.css). What is already on screen is never touched,
 * and with no script, or when the visitor wants less motion, nothing waits at all.
 */
export function RevealOnScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (!motionAllowed() || !("IntersectionObserver" in window)) return;
    const fold = window.innerHeight;
    const waiting = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter((block) => block.getBoundingClientRect().top > fold);
    if (waiting.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.replace("mk-wait", "mk-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -48px 0px" },
    );
    for (const block of waiting) {
      block.classList.add("mk-wait");
      observer.observe(block);
    }
    return () => {
      observer.disconnect();
      for (const block of waiting) block.classList.remove("mk-wait", "mk-in");
    };
  }, [pathname]);
  return null;
}
