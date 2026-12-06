"use client";

import { Check } from "lucide-react";
import type { CSSProperties } from "react";
import { Field } from "@/components/dashboard/settings/shared";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { Input } from "@/components/ui/input";
import { COLOR_MODE_OPTIONS, accentOptions, colorModeAllowed, shownAccent, usesOwnColours, type AccentOption } from "@/lib/online-store-form";
import { FONT_LABELS, THEME_FONT_FAMILIES, checkColor } from "@/lib/theme-config-form";
import { cn } from "@/lib/utils";
import type { DraftTabProps } from "./fields";

const CHOICE = "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring has-[:checked]:border-primary-ink has-[:checked]:bg-primary/5";

/** A tiny drawing of the accent on a light and a dark page. The colours are the theme's own fixed values, never typed text. */
function AccentSample({ accent }: { accent: AccentOption }) {
  const sides = [
    { name: "Light", pair: accent.light, page: "#ffffff", ink: "#18181b" },
    { name: "Dark", pair: accent.dark, page: "#18181b", ink: "#fafafa" },
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-2" data-testid="accent-sample">
      {sides.map((side) => {
        const page: CSSProperties = { backgroundColor: side.page, color: side.ink };
        const button: CSSProperties = { backgroundColor: side.pair.primary, color: side.pair.primaryForeground };
        const line: CSSProperties = { textDecorationColor: side.pair.primary, borderColor: side.pair.primary };
        return (
          <figure key={side.name} className="m-0 grid gap-2 rounded-xl border p-3" style={page}>
            <figcaption className="text-xs opacity-70">{side.name}</figcaption>
            <span className="inline-flex min-h-9 items-center justify-center rounded-md px-4 text-sm font-medium" style={button}>
              Add to cart
            </span>
            <span className="text-sm underline decoration-2 underline-offset-4" style={line}>
              View the collection
            </span>
            <span className="inline-flex w-fit items-center rounded-md border-2 px-2 py-1 text-xs" style={line}>
              Selected size: M
            </span>
          </figure>
        );
      })}
    </div>
  );
}

function ColourField({ id, label, value, onChange, error }: { id: string; label: string; value: string; onChange: (value: string) => void; error?: string }) {
  const check = checkColor(value);
  const message = error ?? (check.ok ? undefined : check.message);
  return (
    <Field id={id} label={label} error={message}>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={label + " picker"} value={check.ok ? check.normalized : "#000000"} onChange={(event) => onChange(event.target.value)} className="size-11 shrink-0 cursor-pointer rounded-lg border bg-transparent p-1" />
        <Input id={id} className="h-11 font-mono" value={value} maxLength={7} onChange={(event) => onChange(event.target.value)} aria-invalid={message !== undefined} aria-describedby={message ? id + "-error" : undefined} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </div>
    </Field>
  );
}

/** S11-B9b: light or dark, the accent (only the chosen theme's own list), the font, and Stiletto's two colours. */
export function AppearanceTab({ draft, change, changeLook, errors, theme, themeName }: DraftTabProps & { theme: string; themeName: string }) {
  const accents = accentOptions(theme);
  const accent = shownAccent(theme, draft.accentPreset);

  return (
    <div className="grid gap-6">
      <SectionCard title="Light or dark" description="What a shopper sees first. They can still switch on their own phone.">
        <fieldset className="grid gap-2 sm:grid-cols-3">
          <legend className="sr-only">Default colour mode</legend>
          {COLOR_MODE_OPTIONS.map((option) => {
            const allowed = colorModeAllowed(theme, option.value);
            return (
              <label key={option.value} className={cn(CHOICE, !allowed && "cursor-not-allowed opacity-50")}>
                <input type="radio" name="color-mode" className="size-5 shrink-0" value={option.value} checked={draft.colorMode === option.value} disabled={!allowed} onChange={() => change({ colorMode: option.value })} />
                <span>
                  <span className="block font-medium">{option.label}</span>
                  <span className="block text-muted-foreground">{allowed ? option.hint : themeName + " has no " + option.label.toLowerCase() + " look."}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      </SectionCard>

      <SectionCard title="Accent colour" description={"The colour of buttons, links and highlights in " + themeName + ". Every choice is readable in light and dark."}>
        <div className="grid gap-4">
          <fieldset>
            <legend className="sr-only">Accent colour</legend>
            <div className="flex flex-wrap gap-2">
              {accents.map((option) => {
                const checked = accent.id === option.id;
                const swatch: CSSProperties = { backgroundColor: option.light.primary, color: option.light.primaryForeground };
                const dark: CSSProperties = { backgroundColor: option.dark.primary };
                return (
                  <label key={option.id} className="flex w-20 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 text-center text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                    <input type="radio" name="accent" className="sr-only" value={option.id} checked={checked} onChange={() => change({ accentPreset: option.id })} />
                    <span className={cn("relative flex size-12 items-center justify-center rounded-full border", checked && "ring-2 ring-foreground ring-offset-2 ring-offset-background")} style={swatch}>
                      {checked ? <Check className="size-5" aria-hidden="true" /> : null}
                      <span aria-hidden="true" className="absolute -end-0.5 -bottom-0.5 size-4 rounded-full border-2 border-background" style={dark} />
                    </span>
                    <span className={checked ? "font-semibold" : "text-muted-foreground"}>{option.label}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">The small dot is the shade used in dark mode.</p>
          </fieldset>
          <AccentSample accent={accent} />
        </div>
      </SectionCard>

      {usesOwnColours(theme) ? (
        <SectionCard title="Your two brand colours" description={themeName + " can also use your own colours. They apply in light mode only."}>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColourField id="os-primary" label="Main colour" value={draft.look.primaryColor} onChange={(value) => changeLook({ primaryColor: value })} error={errors["themeConfig.primaryColor"]} />
            <ColourField id="os-accent" label="Second colour" value={draft.look.accentColor} onChange={(value) => changeLook({ accentColor: value })} error={errors["themeConfig.accentColor"]} />
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title="Font">
        <Field id="os-font" label="Font" error={errors["themeConfig.fontFamily"]} hint={"The first choice keeps " + themeName + "'s own fonts."}>
          <select id="os-font" className="h-11 w-full rounded-lg border bg-background px-3 text-sm" value={draft.look.fontFamily} onChange={(event) => changeLook({ fontFamily: event.target.value as typeof draft.look.fontFamily })}>
            {THEME_FONT_FAMILIES.map((family) => (
              <option key={family} value={family}>
                {family === "theme" ? themeName + " (its own)" : FONT_LABELS[family]}
              </option>
            ))}
          </select>
        </Field>
      </SectionCard>
    </div>
  );
}
