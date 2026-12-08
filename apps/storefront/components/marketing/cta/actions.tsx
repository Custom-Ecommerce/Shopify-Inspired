import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getSellerPortalUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

/**
 * Sprint 15 phase 4: the site's actions look and behave the same everywhere. One primary action (sign up), one quieter second one, one text link. They are 48 px tall
 * and may wrap, so a longer label (or an Urdu one) never pushes the page sideways.
 */
export const BUTTON_CLASS = "h-auto min-h-12 max-w-full whitespace-normal rounded-full px-6 py-3 text-center text-base shadow-none";

export const TEXT_LINK =
  "inline-flex min-h-11 min-w-11 items-center rounded-sm text-base font-medium text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground";

/** The primary action: the seller portal's sign-up page. */
export function SignupButton({ label = "Start free", className }: { label?: string; className?: string }) {
  return (
    <Button asChild size="xl" className={cn(BUTTON_CLASS, className)}>
      <a href={getSellerPortalUrl("signup")}>{label}</a>
    </Button>
  );
}

/** The second action: another page of this site. */
export function SecondaryButton({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Button asChild variant="outline" size="xl" className={cn(BUTTON_CLASS, "border-input", className)}>
      <Link href={href}>{label}</Link>
    </Button>
  );
}
