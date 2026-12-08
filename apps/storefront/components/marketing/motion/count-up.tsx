"use client";

import { useEffect, useRef, useState } from "react";
import { motionAllowed } from "@/lib/motion-allowed";

const DURATION_MS = 600;

/**
 * Sprint 15 phase 5: a REAL number (a plan's own limit) that counts up as it scrolls into view. The page is sent with the number itself; it only counts when the
 * number was below the fold, so nobody watches a right figure turn into zero.
 */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const element = ref.current;
    if (element === null || value < 2 || !motionAllowed() || element.getBoundingClientRect().top <= window.innerHeight) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      // Both ends of the sum come from the frame clock: it need not agree with performance.now().
      let start: number | null = null;
      const step = (now: number) => {
        start ??= now;
        const done = Math.min(1, (now - start) / DURATION_MS);
        setShown(Math.round(value * (1 - (1 - done) ** 3)));
        if (done < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setShown(value);
    };
  }, [value]);

  // The width of the final number is held from the start, so the words beside it never move.
  return (
    <span ref={ref} className="inline-block tabular-nums" style={{ minWidth: `${String(value).length}ch` }}>
      {shown}
    </span>
  );
}
