"use client";

import { Field } from "@/components/dashboard/settings/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { OnlineStoreDraft } from "@/lib/online-store-form";

/** What every editing tab of the Online store page gets: the draft, a way to change part of it, and the problems by server field name. */
export interface DraftTabProps {
  draft: OnlineStoreDraft;
  change: (next: Partial<OnlineStoreDraft>) => void;
  changeLook: (next: Partial<OnlineStoreDraft["look"]>) => void;
  errors: Record<string, string>;
}

/**
 * One typed text with its limit, its problem and what shoppers see when it is empty. dir="auto": Urdu typed here reads right to left.
 */
export function SellerText({
  id,
  label,
  value,
  onChange,
  max,
  empty,
  error,
  multiline = false,
  disabled,
  ...input
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  /** What shoppers see when this is empty. */
  empty: string;
  error?: string;
  multiline?: boolean;
  disabled?: boolean;
  inputMode?: "text" | "url";
  autoCapitalize?: string;
  spellCheck?: boolean;
}) {
  const described = error ? id + "-error" : undefined;
  return (
    <Field id={id} label={label} error={error} counter={{ used: value.length, max }} hint={"When empty: " + empty}>
      {multiline ? (
        <Textarea id={id} dir="auto" rows={5} value={value} disabled={disabled} aria-invalid={error !== undefined} aria-describedby={described} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input id={id} dir="auto" className="h-11" value={value} disabled={disabled} aria-invalid={error !== undefined} aria-describedby={described} onChange={(event) => onChange(event.target.value)} {...input} />
      )}
    </Field>
  );
}

/** A section switch: a real checkbox in a row at least 44px tall. */
export function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
      <input id={id} type="checkbox" className="mt-0.5 size-5 shrink-0" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <span className="block font-medium">{label}</span>
        {hint ? <span className="block text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}
