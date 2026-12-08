"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import {
  DEFAULT_FONT_ID, DEFAULT_THEME_ID, FONT_FAMILIES, FONT_PAIRINGS, THEMES, fontPairing, isThemeId, type ColorMode, type FontId, type MotionChoice, type ThemeId,
  type ThemeInfo,
} from "@markaz/design-tokens";
import {
  chooseFont, chooseMotion, chooseTheme, clearFontChoice, clearMotionChoice, clearThemeChoice, platformDefaultFont, platformDefaultTheme, rememberMode, savedFontChoice,
  savedMotionChoice, savedThemeChoice,
} from "@markaz/design-tokens/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Sprint 15a (round 2): "Appearance" on the Account page. The same four themes as the platform's own list (THEMES, with their real swatches) plus Light, Dark and
 * System. A choice is applied at once (<html data-theme> and next-themes) and saved in the cookie `mz-theme`, so the server renders the next page already in it.
 * "Use platform default" removes the cookie: the theme the platform owner chose applies again, and a later change of it reaches this user too.
 * Phase 5: "Font" is the second, independent choice (cookie `mz-font`). Its options are names, not samples, so opening this page fetches no other pairing's files.
 * Phase 5: "Motion" follows the device's own setting unless the user says "Reduced" or "Full" (cookie `mz-motion`).
 * (This file is the same in the seller portal and in the admin console: there is no shared UI package.)
 */

/** Five swatches of one mode, in the order background, foreground, primary, secondary, accent. */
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

function ThemeOption({ theme, selected, platform, onSelect }: { theme: ThemeInfo; selected: boolean; platform: boolean; onSelect: () => void }) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        selected ? "border-primary-ink ring-1 ring-primary-ink" : "border-border hover:border-input",
      )}
    >
      <input type="radio" name="my-theme" value={theme.id} checked={selected} onChange={onSelect} className="sr-only" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading text-base font-semibold">{theme.label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{theme.description}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {selected ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-ink">
              <Check className="size-3.5" aria-hidden="true" /> In use
            </span>
          ) : null}
          {platform ? <span className="text-xs text-muted-foreground">Platform default</span> : null}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <SwatchRow label="Light" colors={theme.preview.light} />
        <SwatchRow label="Dark" colors={theme.preview.dark} />
      </div>
    </label>
  );
}

const MODES: ReadonlyArray<readonly [ColorMode, string, typeof Sun]> = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Monitor],
];

/** The five pairings and "Use platform default" (null), as radios. */
function FontChoice({ ready, own, platform, onSelect }: { ready: boolean; own: FontId | null; platform: FontId; onSelect: (font: FontId | null) => void }) {
  const options: Array<{ value: FontId | null; label: string; detail: string }> = [
    { value: null, label: "Use platform default", detail: ready ? `Now: ${fontPairing(platform).label}` : "" },
    ...FONT_PAIRINGS.map((pairing) => ({
      value: pairing.id,
      label: pairing.label,
      detail: pairing.heading === pairing.text ? FONT_FAMILIES[pairing.text].name : `${FONT_FAMILIES[pairing.heading].name} and ${FONT_FAMILIES[pairing.text].name}`,
    })),
  ];
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">Font</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value ?? "default"}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              ready && own === option.value ? "border-primary-ink bg-primary/10" : "border-border hover:border-input",
            )}
          >
            <input type="radio" name="my-font" value={option.value ?? ""} checked={ready && own === option.value} onChange={() => onSelect(option.value)} className="size-4 shrink-0 accent-primary-ink" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{option.label}</span>
              <span className={cn("block text-xs", ready && own === option.value ? "text-foreground" : "text-muted-foreground")}>{option.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const MOTION_OPTIONS: ReadonlyArray<{ value: MotionChoice | null; label: string; detail: string }> = [
  { value: null, label: "Follow system", detail: "What this device is set to" },
  { value: "reduced", label: "Reduced", detail: "Screens change at once" },
  { value: "full", label: "Full", detail: "Short fades and slides" },
];

/** How much the screens move: the device's setting (null) or the user's own, as radios. */
function MotionChoiceGroup({ ready, own, onSelect }: { ready: boolean; own: MotionChoice | null; onSelect: (choice: MotionChoice | null) => void }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">Motion</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {MOTION_OPTIONS.map((option) => (
          <label
            key={option.value ?? "system"}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              ready && own === option.value ? "border-primary-ink bg-primary/10" : "border-border hover:border-input",
            )}
          >
            <input type="radio" name="my-motion" value={option.value ?? ""} checked={ready && own === option.value} onChange={() => onSelect(option.value)} className="size-4 shrink-0 accent-primary-ink" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{option.label}</span>
              <span className={cn("block text-xs", ready && own === option.value ? "text-foreground" : "text-muted-foreground")}>{option.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AppearanceCard() {
  const { theme: mode, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [own, setOwn] = useState(false);
  const [platform, setPlatform] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [ownFont, setOwnFont] = useState<FontId | null>(null);
  const [platformFont, setPlatformFont] = useState<FontId>(DEFAULT_FONT_ID);
  const [ownMotion, setOwnMotion] = useState<MotionChoice | null>(null);

  // Read after mount: the server chose <html data-theme> from the cookie or the platform default.
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setShown(isThemeId(current) ? current : DEFAULT_THEME_ID);
    setOwn(savedThemeChoice().theme !== null);
    setPlatform(platformDefaultTheme());
    setOwnFont(savedFontChoice());
    setPlatformFont(platformDefaultFont());
    setOwnMotion(savedMotionChoice());
    setReady(true);
  }, []);

  const label = (id: ThemeId) => THEMES.find((theme) => theme.id === id)?.label ?? id;

  return (
    <Card id="appearance" data-testid="appearance-card">
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Pick how this app looks for you. It is saved on this device and does not change anything for other people or for your store.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-medium">Theme</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {THEMES.map((theme) => (
              <ThemeOption
                key={theme.id}
                theme={theme}
                selected={ready && shown === theme.id}
                platform={ready && platform === theme.id}
                onSelect={() => {
                  chooseTheme(theme.id);
                  setShown(theme.id);
                  setOwn(true);
                }}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-medium">Light or dark</legend>
          <div role="radiogroup" aria-label="Light or dark" className="flex flex-wrap gap-2">
            {MODES.map(([value, text, Icon]) => {
              const active = ready && mode === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary-ink bg-primary/10 text-primary-ink" : "border-border bg-background hover:bg-accent hover:text-accent-foreground",
                  )}
                  onClick={() => {
                    setTheme(value);
                    rememberMode(value);
                  }}
                >
                  <Icon className="size-4" aria-hidden="true" /> {text}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={!ready || !own}
            onClick={() => {
              setShown(clearThemeChoice());
              setOwn(false);
            }}
          >
            Use platform default
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {!ready ? "" : own ? `You chose ${label(shown)}. The platform default is ${label(platform)}.` : `You are using the platform default, ${label(platform)}.`}
          </p>
        </div>

        <FontChoice
          ready={ready}
          own={ownFont}
          platform={platformFont}
          onSelect={(font) => {
            if (font === null) clearFontChoice();
            else chooseFont(font);
            setOwnFont(font);
          }}
        />

        <MotionChoiceGroup
          ready={ready}
          own={ownMotion}
          onSelect={(choice) => {
            if (choice === null) clearMotionChoice();
            else chooseMotion(choice);
            setOwnMotion(choice);
          }}
        />
      </CardContent>
    </Card>
  );
}
