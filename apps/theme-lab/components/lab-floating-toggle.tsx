"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { labCookies, type LabSettings } from "@/lib/settings";

export interface FloatingThemeChoice {
  slug: string;
  label: string;
  modes: string[];
  accents: string[];
}

/*
 * Theme Lab: the small floating toggle on a full-screen preview (/preview/<slug> or any store path opened on its own). Theme, light/dark/system and
 * accent stay one click away. It hides itself inside the /lab shell's frames (the shell has the full controls) and in screenshots (?shot=1).
 * Its look is fixed inline so a theme's stylesheet can neither restyle nor hide it.
 */

const ui: Record<string, CSSProperties> = {
  button: { position: "fixed", right: 12, bottom: 96, zIndex: 2147483646, font: "600 12px/1 system-ui, sans-serif", background: "#18181b", color: "#fafafa", border: "1px solid #3f3f46", borderRadius: 999, padding: "10px 14px", cursor: "pointer" },
  panel: { position: "fixed", right: 12, bottom: 140, zIndex: 2147483646, width: 240, font: "400 13px/1.4 system-ui, sans-serif", background: "#ffffff", color: "#18181b", border: "1px solid #d4d4d8", borderRadius: 12, padding: 12, boxShadow: "0 12px 32px -12px rgba(0,0,0,0.35)" },
  label: { display: "block", fontSize: 11, fontWeight: 600, color: "#52525b", margin: "8px 0 4px" },
  select: { width: "100%", font: "inherit", padding: "6px 8px", border: "1px solid #d4d4d8", borderRadius: 6, background: "#ffffff", color: "#18181b" },
  row: { display: "flex", gap: 4 },
  chip: { flex: 1, font: "inherit", padding: "6px 0", border: "1px solid #d4d4d8", borderRadius: 6, background: "#ffffff", color: "#18181b", cursor: "pointer" },
  link: { display: "inline-block", marginTop: 10, color: "#2563eb", fontSize: 12 },
};

export function LabFloatingToggle({ settings, themes }: { settings: LabSettings; themes: FloatingThemeChoice[] }) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const inFrame = window.self !== window.top;
    const shot = new URLSearchParams(window.location.search).get("shot") === "1";
    setVisible(!inFrame && !shot);
  }, []);
  if (!visible) return null;

  const theme = themes.find((choice) => choice.slug === settings.theme) ?? themes[0];
  const apply = (change: Partial<LabSettings>) => {
    const next = { ...settings, ...change };
    for (const cookie of labCookies(next)) document.cookie = cookie;
    window.location.reload();
  };
  const chip = (active: boolean, enabled: boolean): CSSProperties => ({ ...ui.chip, ...(active ? { background: "#18181b", color: "#fafafa", borderColor: "#18181b" } : {}), ...(enabled ? {} : { opacity: 0.35, cursor: "not-allowed" }) });

  return (
    <div data-lab-toggle="">
      {open ? (
        <div style={ui.panel} role="dialog" aria-label="Theme Lab controls">
          <label style={ui.label} htmlFor="lab-float-theme">Theme</label>
          <select id="lab-float-theme" style={ui.select} value={settings.theme} onChange={(event) => apply({ theme: event.target.value })}>
            {themes.map((choice) => (
              <option key={choice.slug} value={choice.slug}>{choice.label}</option>
            ))}
          </select>
          <span style={ui.label}>Mode</span>
          <div style={ui.row}>
            {(["light", "dark", "system"] as const).map((mode) => {
              const enabled = mode === "system" ? (theme?.modes.length ?? 0) > 1 : Boolean(theme?.modes.includes(mode));
              return (
                <button key={mode} type="button" style={chip(settings.mode === mode, enabled)} disabled={!enabled} aria-pressed={settings.mode === mode} onClick={() => apply({ mode })}>
                  {mode}
                </button>
              );
            })}
          </div>
          <label style={ui.label} htmlFor="lab-float-accent">Accent</label>
          <select id="lab-float-accent" style={ui.select} value={settings.accent} disabled={!theme || theme.accents.length === 0} onChange={(event) => apply({ accent: event.target.value as LabSettings["accent"] })}>
            <option value="default">Theme default</option>
            {(theme?.accents ?? []).map((accent) => (
              <option key={accent} value={accent}>{accent}</option>
            ))}
          </select>
          <a style={ui.link} href="/lab">Open the multi-size shell</a>
        </div>
      ) : null}
      <button type="button" style={ui.button} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Close" : "Lab: " + (theme?.label ?? settings.theme)}
      </button>
    </div>
  );
}
