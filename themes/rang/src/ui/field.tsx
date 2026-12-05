import { Check, ChevronDown, CircleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useId } from "react";
import { cn } from "../lib/cn";

/*
 * shadcn/ui Input, Textarea, Select, Checkbox and Radio. Every control has a visible label, a 3:1 edge (--input), a helper line when it helps and an error
 * line with an icon (never colour alone). Fields are 52px tall; checkbox and radio rows are at least 44px.
 */
export const fieldClass =
  "w-full min-h-control rounded-field border border-input bg-background px-4 text-body text-foreground placeholder:text-muted-foreground transition-[border-color] duration-(--duration-fast) hover:border-foreground/70 focus-visible:border-ring aria-[invalid=true]:border-destructive";

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-small font-semibold text-destructive">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function Field({ label, error, hint, className, multiline, rows, ...props }: { label: string; error?: string | null; hint?: ReactNode; multiline?: boolean; rows?: number } & ComponentProps<"input">) {
  const generated = useId();
  const id = props.id ?? generated;
  const errorId = id + "-error";
  const hintId = id + "-hint";
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const shared = { id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      {multiline ? (
        <textarea {...(props as unknown as ComponentProps<"textarea">)} {...shared} rows={rows ?? 5} dir="auto" className={cn(fieldClass, "py-3.5")} />
      ) : (
        <input {...props} {...shared} dir={props.dir ?? (props.type === "tel" || props.type === "email" ? "ltr" : "auto")} className={cn(fieldClass, "rtl:text-right")} />
      )}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      {hint ? (
        <p id={hintId} className="text-caption text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({ label, className, children, ...props }: { label: string } & ComponentProps<"select">) {
  const id = useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      <span className="relative block">
        <select id={id} {...props} dir="auto" className={cn(fieldClass, "appearance-none pe-11")}>
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </span>
    </div>
  );
}

/** A square box drawn over a real checkbox, so it keeps every keyboard and screen reader behaviour. */
export function CheckboxMark({ className, ...props }: ComponentProps<"input">) {
  return (
    <span className={cn("relative inline-flex size-5 shrink-0", className)}>
      <input type="checkbox" {...props} className="peer size-5 appearance-none rounded-xs border border-input bg-background transition-colors duration-(--duration-fast) checked:border-primary checked:bg-primary hover:border-foreground aria-[invalid=true]:border-destructive" />
      <Check aria-hidden strokeWidth={3} className="r-heavy pointer-events-none absolute inset-0 m-auto size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100" />
    </span>
  );
}

export function RadioMark(props: ComponentProps<"input">) {
  return <input type="radio" {...props} className="size-5 shrink-0 appearance-none rounded-full border border-input bg-background transition-[border-width,border-color] duration-(--duration-fast) checked:border-[6px] checked:border-primary hover:border-foreground" />;
}
