"use client";

import Link from "next/link";
import { ApplyThemeCookie } from "@/components/marketing/layout/apply-theme-cookie";
import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";

/** When a marketing page fails to render: say so plainly and offer a retry. Nothing about the failure is shown to the visitor. */
export default function MarketingError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="mk-section">
      <ApplyThemeCookie />
      <h1 id="page-title" className="mk-h1 max-w-3xl text-foreground">
        This page did not load
      </h1>
      <p className="mk-lead mt-4 text-muted-foreground">Something went wrong on our side. Try again, or go to the home page.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button type="button" size="xl" className="min-h-12 rounded-full shadow-none" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline" size="xl" className="min-h-12 rounded-full border-input">
          <Link href="/">Go to the home page</Link>
        </Button>
      </div>
    </Container>
  );
}
