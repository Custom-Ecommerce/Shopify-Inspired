import Link from "next/link";
import { Container } from "@/components/shared/container";

/**
 * What a page shows when the owner has not published its content (a legal document above all). One plain sentence: never a placeholder, never made-up text.
 * The page keeps its own address, so a link to it still lands somewhere that says what is going on.
 */
export function NotPublished() {
  return (
    <Container className="py-24">
      <h1 id="page-title" data-testid="not-published" className="font-heading text-h2 font-semibold tracking-tight text-balance">
        This page is not published yet
      </h1>
      <p className="mt-6">
        <Link href="/" className="text-sm font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:text-muted-foreground">
          Back to the home page
        </Link>
      </p>
    </Container>
  );
}
