"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { FONT_PAIRINGS, FONT_SAMPLE, fontPairing, type FontId, type FontPairing } from "@markaz/design-tokens";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, getPlatformFont, updatePlatformFont, type AdminPlatformFont } from "@/lib/api/client";
import { useAdminFetch } from "@/lib/hooks/use-admin-fetch";
import { cn } from "@/lib/utils";

/**
 * One pairing, shown in its own faces: [data-font-sample] gives this box the pairing's font tokens without changing the page around it. This page is the one place
 * that asks the browser for all five pairings' files.
 */
function FontCard({ pairing, selected, current, disabled, onSelect }: { pairing: FontPairing; selected: boolean; current: boolean; disabled: boolean; onSelect: () => void }) {
  return (
    <label
      className={cn(
        "relative flex min-w-0 cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        selected ? "border-primary-ink ring-1 ring-primary-ink" : "border-border hover:border-input",
        disabled && "cursor-not-allowed opacity-70",
      )}
    >
      <input type="radio" name="platform-font" value={pairing.id} checked={selected} disabled={disabled} onChange={onSelect} className="sr-only" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold">{pairing.label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{pairing.description}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {current ? <Badge variant="secondary">Current</Badge> : null}
          {selected && !current ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-ink">
              <Check className="size-3.5" aria-hidden="true" /> Selected
            </span>
          ) : null}
        </div>
      </div>
      <div data-font-sample={pairing.id} className="flex min-w-0 flex-col gap-1.5 border-t border-border pt-3 font-sans">
        <p className="font-heading text-2xl leading-tight" style={{ fontWeight: pairing.scale.headingWeight, letterSpacing: pairing.scale.headingTracking }}>
          {FONT_SAMPLE.heading}
        </p>
        <p className="text-sm text-muted-foreground" style={{ lineHeight: pairing.scale.textLeading }}>
          {FONT_SAMPLE.body}
        </p>
        <p className="text-lg font-semibold tabular-nums">{FONT_SAMPLE.price}</p>
        <p lang="ur" dir="rtl" className="text-right text-base leading-loose">
          {FONT_SAMPLE.urdu}
        </p>
      </div>
    </label>
  );
}

function FontForm({ initial }: { initial: AdminPlatformFont }) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminPlatformFont>(initial);
  const [choice, setChoice] = useState<FontId>(initial.font);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const dirty = choice !== saved.font;

  async function save() {
    setSaving(true);
    setProblem(null);
    try {
      const next = await updatePlatformFont(choice);
      setSaved(next);
      setChoice(next.font);
      toast.success("Default font pairing saved. It reaches everyone within about a minute.");
      router.refresh();
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : "The font pairing could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty && saved.canEdit) void save();
      }}
    >
      {!saved.canEdit ? (
        <p role="note" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          Only an owner can change the platform font pairing. You can see which one is in use.
        </p>
      ) : null}
      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={saving}>
        <legend className="sr-only">Platform font pairing</legend>
        {FONT_PAIRINGS.map((pairing) => (
          <FontCard key={pairing.id} pairing={pairing} selected={choice === pairing.id} current={saved.font === pairing.id} disabled={!saved.canEdit || saving} onSelect={() => setChoice(pairing.id)} />
        ))}
      </fieldset>

      {problem !== null ? (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {problem}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="min-h-11" disabled={!saved.canEdit || !dirty || saving}>
          {saving ? "Saving…" : "Save font"}
        </Button>
        {dirty && saved.canEdit ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={() => setChoice(saved.font)} disabled={saving}>
            Discard
          </Button>
        ) : null}
        <p className="text-sm text-muted-foreground">
          {saved.isDefault
            ? `No font pairing has been saved yet; ${fontPairing(saved.font).label} is in use.`
            : saved.updatedAt !== null
              ? `Last changed ${new Date(saved.updatedAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}${saved.updatedBy !== null ? " by " + saved.updatedBy : ""}.`
              : ""}
        </p>
      </div>
    </form>
  );
}

/** The "Font pairing" part of Settings, Platform theme: the default heading and text faces for everyone who has not picked their own. */
export function PlatformFontSection() {
  const { data, error, refetch } = useAdminFetch((signal) => getPlatformFont(signal), []);

  return (
    <section aria-labelledby="platform-font-heading" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="platform-font-heading" className="font-heading text-xl font-semibold">
          Font pairing
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">One face for headings and one for text, used with any colour theme.</p>
      </div>
      {data !== null ? (
        <FontForm initial={data} />
      ) : error !== null ? (
        <Card role="alert" className="border-destructive/20 bg-destructive/8">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <TriangleAlert className="size-6 text-destructive" aria-hidden="true" />
            <p className="max-w-sm text-sm font-medium text-foreground">{error.message}</p>
            <Button variant="outline" className="min-h-11" onClick={refetch}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading the font pairings">
          {FONT_PAIRINGS.map((pairing) => (
            <Skeleton key={pairing.id} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      )}
    </section>
  );
}
