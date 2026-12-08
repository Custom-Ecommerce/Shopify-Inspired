import { Check } from "lucide-react";
import { ORDER_STATUS_LABEL } from "@/components/dashboard/shared/StatusBadge";
import { formatDate } from "@/lib/format";
import { stepsOf } from "@/lib/order-steps";
import { cn } from "@/lib/utils";

/**
 * Sprint 15 phase 5 (C3): where the order is on its way from placed to delivered. A cancelled or returned order is not on that way, so nothing is shown (its
 * badge and its own card say what happened). On a phone the five names do not fit: the bar is shown with the current step named under it.
 */
export function StatusSteps({ status, createdAt, history }: { status: string; createdAt: string; history: ReadonlyArray<{ to: string; at: string }> }) {
  const steps = stepsOf(status, createdAt, history);
  if (steps.length === 0) return null;
  const current = steps.findIndex((step) => step.state === "current");
  return (
    <div data-slot="order-steps" className="flex flex-col gap-2">
      <ol aria-label="Order progress" className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {steps.map((step) => (
          <li key={step.status} aria-current={step.state === "current" ? "step" : undefined} className="flex min-w-0 flex-col gap-1.5">
            <span className={cn("h-1.5 rounded-full", step.state === "ahead" ? "bg-border" : "bg-primary")} aria-hidden="true" />
            <span className={cn("sr-only items-center gap-1 text-xs sm:not-sr-only sm:flex", step.state === "ahead" ? "text-muted-foreground" : "font-medium text-foreground")}>
              {step.state === "done" ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
              <span className="truncate">{ORDER_STATUS_LABEL[step.status]}</span>
              <span className="sr-only">{step.state === "done" ? ", done" : step.state === "current" ? ", current step" : ", not yet"}</span>
            </span>
            {step.at ? <span className="hidden text-xs text-muted-foreground tabular-nums md:block">{formatDate(step.at)}</span> : null}
          </li>
        ))}
      </ol>
      {current >= 0 ? (
        <p className="text-sm sm:hidden" aria-hidden="true">
          Step {current + 1} of {steps.length}: <span className="font-medium">{ORDER_STATUS_LABEL[steps[current].status]}</span>
        </p>
      ) : null}
    </div>
  );
}
