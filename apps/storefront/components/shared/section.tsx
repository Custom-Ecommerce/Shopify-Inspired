import { cn } from "@/lib/utils";
import { Container } from "./container";

interface SectionProps {
  id?: string;
  labelledBy: string;
  /** "muted" sets a block apart with the theme's quiet surface. */
  tone?: "default" | "muted";
  children: React.ReactNode;
  className?: string;
}

/** One block of a marketing page: the same rhythm, the same left edge, a hairline above. */
export function Section({ id, labelledBy, tone = "default", children, className }: SectionProps) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("mk-section border-t border-border", id && "scroll-mt-20", tone === "muted" && "bg-muted/50", className)}>
      {/* Phase 5: rises once as it scrolls into view (components/marketing/motion/reveal-on-scroll.tsx). */}
      <Container data-reveal>{children}</Container>
    </section>
  );
}
