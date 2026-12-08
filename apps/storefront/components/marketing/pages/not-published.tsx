import { SecondaryButton, SignupButton } from "@/components/marketing/cta/actions";
import { Container } from "@/components/shared/container";

/**
 * What a page shows when the owner has not published its content (a legal document above all). One plain sentence: never a placeholder, never made-up text.
 * The page keeps its own address, so a link to it still lands somewhere that says what is going on, with the way on.
 */
export function NotPublished() {
  return (
    <Container className="mk-section">
      <h1 id="page-title" data-testid="not-published" className="mk-h1 max-w-3xl text-foreground">
        This page is not published yet
      </h1>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <SecondaryButton href="/" label="Back to the home page" />
        <SignupButton />
      </div>
    </Container>
  );
}
