"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

/** Sprint 15 phase 5: a page that failed to render, inside the root layout (same colour theme and font pairing). The error itself is never shown. */
export default function ErrorScreen({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start justify-center gap-4 px-6 py-12">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Something went wrong</h1>
      <p role="alert" className="text-muted-foreground">
        This page could not be shown. Try again; if it keeps happening, go back to the start page.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11 px-4" onClick={reset}>
          Try again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", className: "min-h-11 px-4" })}>
          Go to the start page
        </Link>
      </div>
    </main>
  );
}
