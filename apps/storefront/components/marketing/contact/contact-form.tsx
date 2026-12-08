"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEND_OFFLINE, firstInvalidField, readContactAnswer, validateContact, type ContactErrors, type ContactField } from "@/lib/contact-form";

type Status = { kind: "idle" } | { kind: "submitting" } | { kind: "success" } | { kind: "error"; message: string };

const FIELD =
  "mt-2 block h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground disabled:opacity-60 aria-[invalid=true]:border-2 aria-[invalid=true]:border-destructive";
const LABEL = "block text-base font-medium text-foreground";

function FieldError({ field, errors }: { field: ContactField; errors: ContactErrors }) {
  const message = errors[field];
  return message === undefined ? null : (
    <p id={`contact-${field}-error`} className="mt-2 text-base font-medium text-(--status-danger)">
      {message}
    </p>
  );
}

/**
 * Contact form. Posts the same JSON payload as before to /api/contact (route unchanged). Phase 4: what is missing is said next to the field it belongs to, the
 * first such field gets the focus, nothing the visitor typed is lost on an error, and a sent message is confirmed in place of the form.
 */
export function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<ContactErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const submitting = status.kind === "submitting";

  useEffect(() => {
    if (status.kind === "success") successRef.current?.focus();
  }, [status.kind]);

  function showErrors(next: ContactErrors) {
    setErrors(next);
    const first = firstInvalidField(next);
    if (first === null) return;
    // After the render that enables the fields again and adds the message.
    requestAnimationFrame(() => (formRef.current?.elements.namedItem(first) as HTMLElement | null)?.focus());
  }

  /** A field that was wrong is cleared as soon as the visitor changes it. */
  function forget(field: string) {
    setErrors((current) => (current[field as ContactField] === undefined ? current : { ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Capture the data before any await: event.currentTarget is cleared after dispatch. The checkbox sends "on" when ticked; the route reads it as consent.
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const found = validateContact(data);
    if (firstInvalidField(found) !== null) {
      setStatus({ kind: "idle" });
      showErrors(found);
      return;
    }
    setErrors({});
    setStatus({ kind: "submitting" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      // Sprint 7 (S7-B4): the route answers an error when the message was NOT kept; say so in the words it gives.
      const outcome = readContactAnswer(res.ok, await res.json().catch(() => null));
      if (outcome.kind === "success") {
        setStatus({ kind: "success" });
      } else {
        setStatus({ kind: "error", message: outcome.message });
        showErrors(outcome.errors);
      }
    } catch {
      setStatus({ kind: "error", message: SEND_OFFLINE });
    }
  }

  if (status.kind === "success") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" data-testid="contact-success" className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-6 md:p-8">
        <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mk-h3 text-foreground">Message sent</h2>
        <p className="mk-body text-muted-foreground">Thanks. We have received your message.</p>
        <Button type="button" variant="outline" size="xl" className="rounded-full border-input" onClick={() => setStatus({ kind: "idle" })}>
          Send another message
        </Button>
      </div>
    );
  }

  const invalid = (field: ContactField) => (errors[field] === undefined ? {} : { "aria-invalid": true as const, "aria-describedby": `contact-${field}-error` });

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onChange={(event) => forget((event.target as unknown as { name: string }).name)}
      noValidate
      aria-busy={submitting}
      aria-label="Contact form"
      className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 md:p-8"
    >
      <div>
        <label htmlFor="contact-name" className={LABEL}>
          Name
        </label>
        <input id="contact-name" name="name" type="text" autoComplete="name" required readOnly={submitting} className={FIELD} {...invalid("name")} />
        <FieldError field="name" errors={errors} />
      </div>

      <div>
        <label htmlFor="contact-email" className={LABEL}>
          Email
        </label>
        <input id="contact-email" name="email" type="email" inputMode="email" autoComplete="email" required readOnly={submitting} className={FIELD} {...invalid("email")} />
        <FieldError field="email" errors={errors} />
      </div>

      <div>
        <label htmlFor="contact-topic" className={LABEL}>
          Topic
        </label>
        <select id="contact-topic" name="topic" className={FIELD}>
          <option>Sales inquiry</option>
          <option>Technical support</option>
          <option>Partnership</option>
          <option>Other</option>
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className={LABEL}>
          Message
        </label>
        <textarea id="contact-message" name="message" rows={5} required readOnly={submitting} className={FIELD + " h-auto py-3"} {...invalid("message")} />
        <FieldError field="message" errors={errors} />
      </div>

      {/* Honeypot: hidden from people and from keyboard focus. Bots tend to fill it in. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-bot">Leave this field empty</label>
        <input id="contact-bot" name="bot-field" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base text-foreground">
          <input type="checkbox" name="consent" required className="mt-0.5 size-6 shrink-0 accent-primary" {...invalid("consent")} />
          <span>I agree to be contacted by email about this message.</span>
        </label>
        <FieldError field="consent" errors={errors} />
      </div>

      {status.kind === "error" ? (
        <p role="alert" data-testid="contact-error" className="rounded-lg border-2 border-destructive p-3 text-base font-medium text-foreground">
          {status.message}
        </p>
      ) : null}

      <Button type="submit" size="xl" className="min-h-12 w-full rounded-full shadow-none" disabled={submitting}>
        {submitting ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}
