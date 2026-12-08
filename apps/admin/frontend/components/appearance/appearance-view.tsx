"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { THEMES, type ThemeId, type ThemeInfo } from "@markaz/design-tokens";
import { PlatformFontSection } from "@/components/appearance/platform-font-section";
import { PageHeader } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, getPlatformTheme, updatePlatformTheme, type AdminPlatformTheme } from "@/lib/api/client";
import { useAdminFetch } from "@/lib/hooks/use-admin-fetch";
import { cn } from "@/lib/utils";

/** Five swatches of one mode, in the order background, foreground, primary, secondary, accent. The colours are the theme's own real tokens (packages/design-tokens). */
function SwatchRow({ label, colors }: { label: string; colors: readonly string[] }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="flex overflow-hidden rounded-md border border-border" aria-hidden="true">
        {colors.map((color, index) => (
          <span key={index} className="h-6 w-8" style={{ backgroundColor: color }} />
        ))}
      </div>
    </div>
  );
}

function ThemeCard({ theme, selected, current, disabled, onSelect }: { theme: ThemeInfo; selected: boolean; current: boolean; disabled: boolean; onSelect: () => void }) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        selected ? "border-primary-ink ring-1 ring-primary-ink" : "border-border hover:border-input",
        disabled && "cursor-not-allowed opacity-70",
      )}
    >
      <input type="radio" name="platform-theme" value={theme.id} checked={selected} disabled={disabled} onChange={onSelect} className="sr-only" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading text-base font-semibold">{theme.label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{theme.description}</p>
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
      <div className="flex flex-col gap-1.5">
        <SwatchRow label="Light" colors={theme.preview.light} />
        <SwatchRow label="Dark" colors={theme.preview.dark} />
      </div>
    </label>
  );
}

function AppearanceBody({ initial }: { initial: AdminPlatformTheme }) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminPlatformTheme>(initial);
  const [choice, setChoice] = useState<ThemeId>(initial.theme);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const dirty = choice !== saved.theme;

  async function save() {
    setSaving(true);
    setProblem(null);
    try {
      const next = await updatePlatformTheme(choice);
      setSaved(next);
      setChoice(next.theme);
      toast.success("Default theme saved. It reaches everyone within about a minute.");
      router.refresh();
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : "The theme could not be saved. Try again.");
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
          Only an owner can change the platform theme. You can see which one is in use.
        </p>
      ) : null}
      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={saving}>
        <legend className="sr-only">Platform theme</legend>
        {THEMES.map((theme) => (
          <ThemeCard key={theme.id} theme={theme} selected={choice === theme.id} current={saved.theme === theme.id} disabled={!saved.canEdit || saving} onSelect={() => setChoice(theme.id)} />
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
          {saving ? "Saving…" : "Save"}
        </Button>
        {dirty && saved.canEdit ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={() => setChoice(saved.theme)} disabled={saving}>
            Discard
          </Button>
        ) : null}
        <p className="text-sm text-muted-foreground">
          {saved.isDefault ? "No theme has been saved yet; Amber Minimal is in use." : saved.updatedAt !== null ? `Last changed ${new Date(saved.updatedAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}${saved.updatedBy !== null ? " by " + saved.updatedBy : ""}.` : ""}
        </p>
      </div>
    </form>
  );
}

function AppearanceSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading the themes">
      {THEMES.map((theme) => (
        <Skeleton key={theme.id} className="h-36 w-full rounded-xl" />
      ))}
    </div>
  );
}

/** /settings/appearance: the platform's default colour theme and font pairing. A user's own choice (in the account menu) still wins for that user. */
export function AppearanceView() {
  const { data, error, refetch } = useAdminFetch((signal) => getPlatformTheme(signal), []);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="Platform theme"
        description="The default look of the seller portal, this console and the marketing site. Seller stores keep their own themes. Anyone can still pick another theme or font for themselves from their account menu."
      />
      <h2 className="font-heading text-xl font-semibold">Colour theme</h2>
      {data !== null ? (
        <AppearanceBody initial={data} />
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
        <AppearanceSkeleton />
      )}
      <PlatformFontSection />
    </div>
  );
}
