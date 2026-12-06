import { cn } from "@/lib/utils";

/**
 * AuthProofPanel: the left column of /login and /signup, shown on lg screens and wider.
 * Sprint 15 phase 1: plain words only. It used to draw a dashboard with invented visitors, conversion and revenue, a WhatsApp "Reply YES" order card and an
 * "EasyPaisa payment received" chip: none of that is a real feature or a real number, so there is nothing drawn here.
 */
export function AuthProofPanel({ className }: { className?: string }) {
  return (
    <div className={cn("relative z-10 hidden lg:flex lg:flex-col lg:justify-center lg:gap-3 lg:pr-12", className)}>
      <p className="font-heading text-4xl font-semibold leading-tight tracking-tight text-foreground">
        Your store,
        <br />
        from one dashboard.
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">Manage your products, orders and customers in one place.</p>
    </div>
  );
}
