"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PlatformBannerBar } from "@markaz/storefront-data/platform-banner";
import type { AdminPlatformBannerResponse } from "@markaz/contracts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePlatformBanner } from "@/lib/api/client";
import { PLATFORM_BANNER_BUTTON_MAX, PLATFORM_BANNER_LINK_MAX, PLATFORM_BANNER_REASON_MAX, PLATFORM_BANNER_TEXT_MAX } from "@/lib/contracts";
import { formatDateTime } from "@/lib/format";
import { useAdminMutation } from "@/lib/hooks/use-admin-mutation";
import {
  BANNER_STATE_TEXT,
  bannerFormChanged,
  bannerFormFrom,
  bannerIssuesToErrors,
  bannerPreview,
  bannerReachText,
  toBannerRequest,
  validateBannerForm,
  type BannerFormErrors,
  type BannerFormField,
  type BannerFormValues,
} from "@/lib/platform-banner";

const LEAVE_MESSAGE = "You have unsaved changes to the banner. Leave without saving?";
const FIELD_ORDER: readonly BannerFormField[] = ["textEn", "textUr", "linkUrl", "buttonEn", "buttonUr", "startsAt", "endsAt", "audience", "reason"];

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

function TextField({
  field,
  label,
  value,
  max,
  hint,
  error,
  type = "text",
  placeholder,
  disabled,
  onChange,
}: {
  field: BannerFormField;
  label: string;
  value: string;
  max?: number;
  hint?: string;
  error: string | undefined;
  type?: string;
  placeholder?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = "banner-" + field;
  const described = [hint || max ? id + "-hint" : "", error ? id + "-error" : ""].filter(Boolean).join(" ");
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        dir="auto"
        autoComplete="off"
        maxLength={max}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        aria-invalid={error !== undefined}
        aria-describedby={described || undefined}
        className="h-11"
        onChange={(event) => onChange(event.target.value)}
      />
      {hint || max ? (
        <p id={id + "-hint"} className="flex justify-between gap-3 text-xs text-muted-foreground">
          <span>{hint}</span>
          {max && type === "text" ? (
            <span className="shrink-0 tabular-nums">
              {value.length}/{max}
            </span>
          ) : null}
        </p>
      ) : null}
      <FieldError id={id + "-error"} message={error} />
    </div>
  );
}

/** A choice with a 44px row to tap: a radio or a checkbox with its words. */
function Choice({ type, name, checked, disabled, onChange, children }: { type: "radio" | "checkbox"; name: string; checked: boolean; disabled: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-1.5 text-sm has-checked:border-primary-ink has-checked:bg-primary/5 has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} className="size-4 shrink-0 accent-primary-ink" />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

const PREVIEWS = [
  { id: "light", mode: "light", label: "Light store", width: undefined },
  { id: "dark", mode: "dark", label: "Dark store", width: undefined },
  { id: "phone", mode: "light", label: "On a phone (two lines; a longer message is cut with …)", width: 375 },
] as const;

function Preview({ values }: { values: BannerFormValues }) {
  const banner = bannerPreview(values);
  return (
    <div className="flex flex-col gap-3">
      {PREVIEWS.map(({ id, mode, label, width }) => (
        <div key={id} data-testid={"banner-preview-" + id} className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {/* Decoration only: nothing in a preview can be focused or clicked. The bar lays itself out by its own width, so 375 px shows the phone layout. */}
          <div inert className="w-full overflow-hidden rounded-lg border border-border" style={width ? { maxWidth: width } : undefined}>
            <PlatformBannerBar banner={banner} forceMode={mode} />
            {/* S11-B10: the sample store page in the chosen mode, whatever mode the console is in: its colours are tokens of app/globals.css. */}
            <div aria-hidden className={"flex h-9 items-center gap-2 bg-(--banner-preview-page) px-4 " + (mode === "light" ? "banner-preview-light" : "banner-preview-dark")}>
              <span className="h-2.5 w-20 rounded-full bg-(--banner-preview-mark)" />
              <span className="ml-auto h-2.5 w-8 rounded-full bg-(--banner-preview-soft)" />
              <span className="h-2.5 w-8 rounded-full bg-(--banner-preview-soft)" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * The banner's fields with a live preview. One draft; Save sends the whole banner with the revision it was loaded at and a reason, Discard puts the
 * saved values back. Nothing is shown as saved before the server answers. Without the capability (any level but owner) everything is read only.
 */
export function BannerForm({ initial, onReload }: { initial: AdminPlatformBannerResponse; onReload: () => void }) {
  const [saved, setSaved] = useState<AdminPlatformBannerResponse>(initial);
  const [values, setValues] = useState<BannerFormValues>(() => bannerFormFrom(initial.banner));
  const [errors, setErrors] = useState<BannerFormErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const mutation = useAdminMutation(updatePlatformBanner);

  const disabled = !saved.canEdit || mutation.pending;
  const dirty = bannerFormChanged(values, saved.banner);
  const serverError = mutation.error;
  const serverFields = serverError ? bannerIssuesToErrors(serverError.issues) : {};
  const shown: BannerFormErrors = { ...serverFields, ...errors };
  const generalError = serverError && Object.keys(serverFields).length === 0 ? serverError.message : null;
  const conflict = serverError !== null && serverError.status === 409;
  const state = BANNER_STATE_TEXT[saved.state];

  // Unsaved changes: warn on reload, closing the tab, and following a link inside the console.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || link.closest("[inert]")) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  function change<K extends keyof BannerFormValues>(key: K, value: BannerFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors({});
    setNotice(null);
    mutation.reset();
  }

  function discard() {
    setValues(bannerFormFrom(saved.banner));
    setErrors({});
    setNotice(null);
    mutation.reset();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saved.canEdit) return;
    setNotice(null);
    if (!dirty) {
      setErrors({});
      setNotice("Nothing has changed.");
      return;
    }
    const problems = validateBannerForm(values);
    setErrors(problems);
    // The first problem in the order of the form, not of the rules.
    const first = FIELD_ORDER.find((field) => problems[field] !== undefined);
    if (first !== undefined) {
      document.getElementById("banner-" + first)?.focus();
      return;
    }
    const result = await mutation.run(toBannerRequest(values, saved.banner.revision));
    if (result === null) return;
    setSaved(result);
    setValues(bannerFormFrom(result.banner));
    // At the top: the console's usual corner would sit on this page's Save bar.
    toast.success("Banner saved", { description: BANNER_STATE_TEXT[result.state].help, position: "top-center" });
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Platform banner" className="flex flex-col gap-6">
      {!saved.canEdit ? (
        <p role="note" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          Only an owner can change the banner. You can see it here.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Status</CardTitle>
            <Badge data-testid="banner-state" variant={saved.state === "live" ? "success" : saved.state === "scheduled" ? "warning" : "neutral"}>
              {state.label}
            </Badge>
          </div>
          <CardDescription>
            {state.help}{" "}
            {saved.updatedAt ? (
              <>
                Last changed <time dateTime={saved.updatedAt}>{formatDateTime(saved.updatedAt)}</time>
                {saved.updatedBy ? " by " + saved.updatedBy : ""}.
              </>
            ) : (
              "No banner has been saved yet: write a message, turn it on and save."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 has-disabled:cursor-not-allowed has-disabled:opacity-60">
            <span className="flex flex-col">
              <span className="text-sm font-medium">Show the banner on seller storefronts</span>
              <span className="text-xs text-muted-foreground">The master switch. Off hides it everywhere.</span>
            </span>
            <input type="checkbox" role="switch" className="peer sr-only" checked={values.enabled} disabled={disabled} onChange={(event) => change("enabled", event.target.checked)} />
            <span
              aria-hidden
              className="relative h-6 w-11 shrink-0 rounded-full bg-input transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-background after:shadow after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/60"
            />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Message</CardTitle>
          <CardDescription>Plain text. With both languages, a store shows both.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <TextField field="textEn" label="Message in English" value={values.textEn} max={PLATFORM_BANNER_TEXT_MAX} error={shown.textEn} disabled={disabled} onChange={(value) => change("textEn", value)} />
          <TextField field="textUr" label="Message in Urdu (optional)" value={values.textUr} max={PLATFORM_BANNER_TEXT_MAX} error={shown.textUr} disabled={disabled} onChange={(value) => change("textUr", value)} />
          <TextField
            field="linkUrl"
            label="Link (optional)"
            value={values.linkUrl}
            max={PLATFORM_BANNER_LINK_MAX}
            type="url"
            placeholder="https://… or /products"
            hint="A full https:// address, or a page of the store such as /products."
            error={shown.linkUrl}
            disabled={disabled}
            onChange={(value) => change("linkUrl", value)}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField field="buttonEn" label="Button label" value={values.buttonEn} max={PLATFORM_BANNER_BUTTON_MAX} hint="Needed with a link." error={shown.buttonEn} disabled={disabled} onChange={(value) => change("buttonEn", value)} />
            <TextField field="buttonUr" label="Button label in Urdu (optional)" value={values.buttonUr} max={PLATFORM_BANNER_BUTTON_MAX} error={shown.buttonUr} disabled={disabled} onChange={(value) => change("buttonUr", value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Look</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-medium">Style</legend>
            <Choice type="radio" name="style" checked={values.style === "info"} disabled={disabled} onChange={() => change("style", "info")}>
              Information (calm grey)
            </Choice>
            <Choice type="radio" name="style" checked={values.style === "promo"} disabled={disabled} onChange={() => change("style", "promo")}>
              Promotion (brand tint)
            </Choice>
          </fieldset>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-medium">Display</legend>
            <Choice type="radio" name="scroll" checked={!values.scroll} disabled={disabled} onChange={() => change("scroll", false)}>
              Still
            </Choice>
            <Choice type="radio" name="scroll" checked={values.scroll} disabled={disabled} onChange={() => change("scroll", true)}>
              Scrolling (stands still for shoppers who ask for less motion)
            </Choice>
          </fieldset>
          <Choice type="checkbox" name="dismissible" checked={values.dismissible} disabled={disabled} onChange={() => change("dismissible", !values.dismissible)}>
            Shoppers can close it (it comes back after you change the message, link, button or look)
          </Choice>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>When and where</CardTitle>
          <CardDescription>Times are Pakistan time. Leave them empty to show it until you switch it off.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField field="startsAt" label="Start (optional)" type="datetime-local" value={values.startsAt} error={shown.startsAt} disabled={disabled} onChange={(value) => change("startsAt", value)} />
            <TextField field="endsAt" label="End (optional)" type="datetime-local" value={values.endsAt} error={shown.endsAt} disabled={disabled} onChange={(value) => change("endsAt", value)} />
          </div>
          <fieldset id="banner-audience" tabIndex={-1} className="flex flex-col gap-2" aria-describedby={shown.audience ? "banner-audience-error" : undefined}>
            <legend className="mb-2 text-sm font-medium">Stores that show it</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice type="radio" name="audience" checked={values.audienceMode === "all"} disabled={disabled} onChange={() => change("audienceMode", "all")}>
                All stores
              </Choice>
              <Choice type="radio" name="audience" checked={values.audienceMode === "plans"} disabled={disabled} onChange={() => change("audienceMode", "plans")}>
                Stores on chosen plans
              </Choice>
            </div>
            {values.audienceMode === "plans" ? (
              <div role="group" aria-label="Plans" className="grid gap-2 sm:grid-cols-3">
                {saved.plans.map((plan) => (
                  <Choice
                    key={plan.key}
                    type="checkbox"
                    name="plan"
                    checked={values.planKeys.includes(plan.key)}
                    disabled={disabled}
                    onChange={() => change("planKeys", values.planKeys.includes(plan.key) ? values.planKeys.filter((key) => key !== plan.key) : [...values.planKeys, plan.key])}
                  >
                    {plan.name}
                  </Choice>
                ))}
              </div>
            ) : null}
            <FieldError id="banner-audience-error" message={shown.audience} />
            <p data-testid="banner-reach" aria-live="polite" className="text-sm text-muted-foreground">
              {bannerReachText(saved.reach, values)}
            </p>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>How it sits above a store&apos;s menu, from what you have typed.</CardDescription>
        </CardHeader>
        <CardContent>
          <Preview values={values} />
        </CardContent>
      </Card>

      {saved.canEdit ? (
        <Card className="flex flex-col gap-4 px-5 py-4 sm:px-6">
          <TextField
            field="reason"
            label="Reason for the change"
            value={values.reason}
            max={PLATFORM_BANNER_REASON_MAX}
            hint="Kept in the audit log with your name."
            error={shown.reason}
            disabled={mutation.pending}
            onChange={(value) => change("reason", value)}
          />
        </Card>
      ) : null}

      {saved.canEdit ? (
        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 rounded-t-xl border border-border bg-card px-4 py-3 shadow-lg">
          {generalError ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-destructive">
              <span>{generalError}</span>
              {conflict ? (
                <Button variant="outline" className="min-h-11" onClick={onReload}>
                  Reload
                </Button>
              ) : null}
            </div>
          ) : null}
          {Object.keys(errors).length > 0 ? (
            <p role="alert" className="text-sm text-destructive">
              Check the highlighted fields.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {notice ?? (dirty ? "You have unsaved changes." : "Everything is saved.")}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={discard} disabled={mutation.pending || (!dirty && values.reason === "")}>
                Discard
              </Button>
              <Button type="submit" className="min-h-11 min-w-24" disabled={mutation.pending || !dirty}>
                {mutation.pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Save
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
