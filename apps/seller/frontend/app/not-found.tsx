import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Sprint 15 phase 5: our own 404. Next's built-in one brings its own colours and system font; this one sits inside the root layout, so it has the visitor's colour
 * theme and font pairing like every other screen.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start justify-center gap-4 px-6 py-12">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">There is no page at this address. It may have been moved, or the link may be wrong.</p>
      <Link href="/" className={buttonVariants({ className: "min-h-11 px-4" })}>
        Go to the start page
      </Link>
    </main>
  );
}
