"use client";

import { useCallback, useState } from "react";
import type { LabPage } from "@/lib/lab-pages";
import { labCookies, type LabSettings } from "@/lib/settings";

interface ThemeChoice {
  slug: string;
  label: string;
  modes: string[];
  accents: string[];
}

const box = "w-full rounded-md border border-[var(--lab-line)] bg-white px-2 py-1.5 text-sm";
const label = "block text-xs font-medium text-[var(--lab-muted)] mb-1";

/**
 * The Theme Lab shell (S11-B4, EP-35.US03.T04). Every switch writes the one settings cookie and reloads the frames; the frames are the store pages of
 * the lab itself, so a theme's own links and the cart work inside them. 1280 px is drawn at half size so all three widths fit next to each other.
 */
export function LabShell({
  initial,
  themes,
  pages,
  states,
  widths,
  fonts,
  allAccents,
  dataSource,
}: {
  initial: LabSettings;
  themes: ThemeChoice[];
  pages: LabPage[];
  states: string[];
  widths: number[];
  fonts: string[];
  allAccents: string[];
  dataSource: string;
}) {
  const [settings, setSettings] = useState<LabSettings>(initial);
  const [page, setPage] = useState<LabPage>(pages[0]!);
  const [reload, setReload] = useState(0);
  const [shown, setShown] = useState<number[]>(widths);
  const theme = themes.find((choice) => choice.slug === settings.theme) ?? themes[0]!;

  const change = useCallback(<K extends keyof LabSettings>(key: K, value: LabSettings[K]) => {
    setSettings((previous) => {
      const next = { ...previous, [key]: value };
      for (const cookie of labCookies(next)) document.cookie = cookie;
      return next;
    });
    setReload((count) => count + 1);
  }, []);

  return (
    <div className="flex min-h-screen">
      <aside className="w-72 shrink-0 space-y-4 border-r border-[var(--lab-line)] bg-[var(--lab-panel)] p-4" aria-label="Lab settings">
        <div>
          <h1 className="text-base font-semibold">Theme Lab</h1>
          <p className="text-xs text-[var(--lab-muted)]">Data: {dataSource === "mock" ? "seeded fake data" : "real seller backend"}. Nothing here is saved to a store.</p>
        </div>

        <div>
          <label className={label} htmlFor="lab-theme">Theme</label>
          <select id="lab-theme" className={box} value={settings.theme} onChange={(event) => change("theme", event.target.value)}>
            {themes.map((choice) => (
              <option key={choice.slug} value={choice.slug}>{choice.label}</option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className={label}>Mode</legend>
          <div className="flex gap-2">
            {(["light", "dark", "system"] as const).map((mode) => {
              const offered = mode === "light" ? theme.modes.includes("light") : mode === "dark" ? theme.modes.includes("dark") : theme.modes.length > 1;
              return (
                <label key={mode} className={"flex items-center gap-1 text-sm " + (offered ? "" : "opacity-40")}>
                  <input type="radio" name="lab-mode" value={mode} checked={settings.mode === mode} disabled={!offered} onChange={() => change("mode", mode)} />
                  {mode}
                </label>
              );
            })}
          </div>
          {theme.modes.length === 1 ? <p className="mt-1 text-xs text-[var(--lab-muted)]">{theme.label} has {theme.modes[0]} mode only.</p> : null}
        </fieldset>

        <div>
          <label className={label} htmlFor="lab-accent">Accent</label>
          <select id="lab-accent" className={box} value={settings.accent} onChange={(event) => change("accent", event.target.value as LabSettings["accent"])} disabled={theme.accents.length === 0}>
            <option value="default">Theme default</option>
            {allAccents.map((accent) => (
              <option key={accent} value={accent} disabled={!theme.accents.includes(accent)}>{accent}</option>
            ))}
          </select>
          {theme.accents.length === 0 ? <p className="mt-1 text-xs text-[var(--lab-muted)]">{theme.label} declares no accent presets.</p> : null}
        </div>

        <div>
          <label className={label} htmlFor="lab-state">Data</label>
          <select id="lab-state" className={box} value={settings.state} onChange={(event) => change("state", event.target.value as LabSettings["state"])}>
            {states.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2 border-t border-[var(--lab-line)] pt-3">
          <p className="text-xs font-semibold">Theme config</p>
          <div>
            <label className={label} htmlFor="lab-font">Font</label>
            <select id="lab-font" className={box} value={settings.font} onChange={(event) => change("font", event.target.value as LabSettings["font"])}>
              {fonts.map((font) => (
                <option key={font} value={font}>{font}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="lab-hero">Hero title</label>
            <input id="lab-hero" className={box} maxLength={80} defaultValue={settings.heroTitle} onBlur={(event) => change("heroTitle", event.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="lab-announcement">Announcement</label>
            <input id="lab-announcement" className={box} maxLength={120} defaultValue={settings.announcement} onBlur={(event) => change("announcement", event.target.value)} />
          </div>
        </div>

        <fieldset className="border-t border-[var(--lab-line)] pt-3">
          <legend className={label}>Widths</legend>
          <div className="flex gap-3">
            {widths.map((width) => (
              <label key={width} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={shown.includes(width)} onChange={(event) => setShown((list) => (event.target.checked ? [...list, width].sort((a, b) => a - b) : list.filter((w) => w !== width)))} />
                {width}
              </label>
            ))}
          </div>
        </fieldset>

        <nav aria-label="Pages" className="border-t border-[var(--lab-line)] pt-3">
          <p className={label}>Pages</p>
          <ul className="max-h-80 space-y-0.5 overflow-y-auto text-sm">
            {pages.map((item) => (
              <li key={item.id}>
                <button type="button" className={"w-full rounded px-2 py-1 text-left " + (item.id === page.id ? "bg-[var(--lab-accent)] text-white" : "hover:bg-zinc-100")} onClick={() => setPage(item)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="flex flex-1 items-start gap-4 overflow-x-auto p-4" aria-label="Preview frames">
        {shown.map((width) => {
          const scale = width > 900 ? 0.5 : 1;
          return (
            <figure key={width} className="m-0 shrink-0">
              <figcaption className="mb-1 text-xs text-[var(--lab-muted)]">{width} px{scale !== 1 ? " (half size)" : ""} · {page.path}</figcaption>
              <div style={{ width: width * scale, height: 820 * scale }} className="overflow-hidden rounded-md border border-[var(--lab-line)] bg-white">
                <iframe
                  key={reload + ":" + page.id + ":" + width}
                  title={page.label + " at " + width + " px"}
                  src={page.path}
                  style={{ width, height: 820, transform: "scale(" + scale + ")", transformOrigin: "0 0", border: 0 }}
                />
              </div>
            </figure>
          );
        })}
      </main>
    </div>
  );
}
