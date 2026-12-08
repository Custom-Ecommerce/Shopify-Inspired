"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  blankRow,
  fieldId,
  imageProblem,
  IMAGE_ACCEPT,
  isTextValue,
  moveRow,
  removeRow,
  rowSummary,
  type FieldIssue,
  type FieldSpec,
  type Lang,
  type TextValue,
  type UploadedImage,
} from "@/lib/site-content";

/** What every field of one editor shares. */
export interface EditorContext {
  lang: Lang;
  /** Nothing can be changed: the level may only read, or a write is in flight. */
  disabled: boolean;
  issues: readonly FieldIssue[];
  themeChoices: ReadonlyArray<{ slug: string; label: string }>;
  onUpload: (file: File) => Promise<UploadedImage>;
}

type Change = (path: string, next: unknown) => void;

function messagesAt(ctx: EditorContext, path: string): string[] {
  return ctx.issues.filter((issue) => issue.path === path).map((issue) => issue.message);
}

function Problems({ id, messages }: { id: string; messages: readonly string[] }) {
  if (messages.length === 0) return null;
  return (
    <div id={id} role="alert" className="flex flex-col gap-0.5">
      {messages.map((message) => (
        <p key={message} className="text-sm text-destructive">
          {message}
        </p>
      ))}
    </div>
  );
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className="shrink-0 tabular-nums" aria-hidden>
      {length}/{max}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------------------------------------ text ({ en, ur })

function TextView({ spec, path, value, row, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "text" }>; path: string; value: unknown; row?: Record<string, unknown>; ctx: EditorContext; onChange: Change }) {
  const text: TextValue = isTextValue(value) ? value : { en: "", ur: "" };
  const { lang } = ctx;
  const id = fieldId(path, lang);
  const own = messagesAt(ctx, path + "." + lang);
  const locked = spec.disabledWhen !== undefined && row?.[spec.disabledWhen.sibling] === spec.disabledWhen.equals;
  const described = [spec.hint || locked ? id + "-hint" : "", own.length > 0 ? id + "-problem" : ""].filter(Boolean).join(" ");
  const shared = {
    id,
    value: text[lang],
    maxLength: spec.max,
    disabled: ctx.disabled || locked,
    placeholder: spec.placeholder,
    "aria-invalid": own.length > 0,
    "aria-describedby": described || undefined,
    onChange: (event: { target: { value: string } }) => onChange(path, { ...text, [lang]: event.target.value }),
  };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{lang === "ur" ? spec.label + " in Urdu" : spec.label}</Label>
      {spec.multiline ? (
        <Textarea {...shared} rows={spec.rows ?? 3} dir={lang === "ur" ? "rtl" : "auto"} lang={lang} autoComplete="off" />
      ) : (
        <Input {...shared} dir={lang === "ur" ? "rtl" : "auto"} lang={lang} autoComplete="off" className="h-11" />
      )}
      <p id={id + "-hint"} className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span>{locked ? spec.disabledWhen!.note : spec.hint}</span>
        <Counter length={text[lang].length} max={spec.max} />
      </p>
      {lang === "ur" && text.en !== "" ? (
        <p className="rounded-md bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
          English: <span dir="auto">{text.en}</span>
        </p>
      ) : null}
      <Problems id={id + "-problem"} messages={own} />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------------------------------ one-value fields (English tab only)

function LineView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "line" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  const id = fieldId(path);
  const own = messagesAt(ctx, path);
  const described = [spec.hint ? id + "-hint" : "", own.length > 0 ? id + "-problem" : ""].filter(Boolean).join(" ");
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{spec.label}</Label>
      <Input
        id={id}
        type={spec.inputType ?? "text"}
        autoComplete="off"
        maxLength={spec.max}
        placeholder={spec.placeholder}
        value={typeof value === "string" ? value : ""}
        disabled={ctx.disabled}
        aria-invalid={own.length > 0}
        aria-describedby={described || undefined}
        className="h-11"
        onChange={(event) => onChange(path, event.target.value)}
      />
      {spec.hint ? (
        <p id={id + "-hint"} className="text-xs text-muted-foreground">
          {spec.hint}
        </p>
      ) : null}
      <Problems id={id + "-problem"} messages={own} />
    </div>
  );
}

function LinkView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "link" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  return <LineView spec={{ kind: "line", name: spec.name, label: spec.label, max: 300, placeholder: "/pricing or https://", hint: spec.hint ?? "A path on the site such as /pricing, or a full https:// address." }} path={path} value={value} ctx={ctx} onChange={onChange} />;
}

function SelectView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "select" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  const id = fieldId(path);
  const own = messagesAt(ctx, path);
  const current = typeof value === "string" ? value : "";
  const options = spec.options === "themes" ? ctx.themeChoices.map((choice) => ({ value: choice.slug, label: choice.label })) : [...spec.options];
  // A value the list no longer has (a theme that was removed) stays visible, so it can be seen and changed.
  const shown = current !== "" && !options.some((option) => option.value === current) ? [...options, { value: current, label: current + " (not available)" }] : options;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{spec.label}</Label>
      <Select id={id} value={current} disabled={ctx.disabled} aria-invalid={own.length > 0} className="h-11" onChange={(event) => onChange(path, event.target.value)}>
        {spec.options === "themes" && current === "" ? <option value="">Choose a theme</option> : null}
        {shown.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      {spec.hint ? <p className="text-xs text-muted-foreground">{spec.hint}</p> : null}
      <Problems id={id + "-problem"} messages={own} />
    </div>
  );
}

function CheckboxView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "checkbox" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  const id = fieldId(path);
  const own = messagesAt(ctx, path);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-1.5 text-sm has-checked:border-primary-ink has-checked:bg-primary/5 has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <input id={id} type="checkbox" checked={value === true} disabled={ctx.disabled} aria-invalid={own.length > 0} onChange={(event) => onChange(path, event.target.checked)} className="size-4 shrink-0 accent-primary-ink" />
        <span className="min-w-0">{spec.label}</span>
      </label>
      <Problems id={id + "-problem"} messages={own} />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------------------------------ a picture with alt text

interface Picture {
  url: string;
  alt: TextValue;
  publicId: string;
}

function asPicture(value: unknown): Picture | null {
  if (typeof value !== "object" || value === null) return null;
  const pic = value as { url?: unknown; alt?: unknown; publicId?: unknown };
  return { url: typeof pic.url === "string" ? pic.url : "", alt: isTextValue(pic.alt) ? pic.alt : { en: "", ur: "" }, publicId: typeof pic.publicId === "string" ? pic.publicId : "" };
}

function ImageView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "image" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  const picture = asPicture(value);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const id = fieldId(path);
  const own = [...messagesAt(ctx, path), ...messagesAt(ctx, path + ".url")];

  async function choose(file: File | undefined) {
    if (input.current) input.current.value = "";
    if (file === undefined) return;
    const problem = imageProblem(file);
    if (problem !== null) {
      setFailure(problem);
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      const uploaded = await ctx.onUpload(file);
      onChange(path, { url: uploaded.url, publicId: uploaded.publicId, alt: picture?.alt ?? { en: "", ur: "" } });
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "The picture could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  const altSpec: Extract<FieldSpec, { kind: "text" }> = { kind: "text", name: "alt", label: "Alt text (describe the picture)", max: 160, hint: "Read aloud to people who cannot see the picture. Required before publishing." };

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-border p-3" id={id} tabIndex={-1}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{spec.label}</span>
        {ctx.lang === "en" && !ctx.disabled ? (
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
              {picture !== null && picture.url !== "" ? "Replace picture" : "Upload picture"}
            </Button>
            {picture !== null ? (
              <Button type="button" variant="ghost" size="sm" className="min-h-11 sm:min-h-8" disabled={busy} onClick={() => onChange(path, null)}>
                <Trash2 aria-hidden />
                Remove
              </Button>
            ) : null}
          </div>
        ) : null}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-label={spec.label + " file"} onChange={(event) => void choose(event.target.files?.[0])} />
      </div>
      {spec.hint && ctx.lang === "en" ? <p className="text-xs text-muted-foreground">{spec.hint}</p> : null}
      {picture !== null && picture.url !== "" ? (
        // eslint-disable-next-line @next/next/no-img-element -- an address from the image store, shown as is in the console
        <img src={picture.url} alt="" className="max-h-40 w-auto max-w-full self-start rounded-md border border-border bg-muted/40 object-contain" />
      ) : null}
      {picture !== null ? <TextView spec={altSpec} path={path + ".alt"} value={picture.alt} ctx={ctx} onChange={(_, next) => onChange(path, { ...picture, alt: next })} /> : null}
      {failure !== null ? (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      ) : null}
      <Problems id={id + "-problem"} messages={own} />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------------------------------ rows

function ListView({ spec, path, value, ctx, onChange }: { spec: Extract<FieldSpec, { kind: "list" }>; path: string; value: unknown; ctx: EditorContext; onChange: Change }) {
  const rows: unknown[] = Array.isArray(value) ? value : [];
  const editable = ctx.lang === "en" && !ctx.disabled;
  const id = fieldId(path);
  const own = messagesAt(ctx, path);
  const themeSlugs = ctx.themeChoices.map((choice) => choice.slug);
  const unused = themeSlugs.filter((slug) => !rows.some((row) => (row as { slug?: unknown } | null)?.slug === slug));

  function add() {
    // A theme row starts on a theme that is not in the list yet.
    onChange(path, [...rows, blankRow(spec, unused.length > 0 ? unused : themeSlugs)]);
  }

  return (
    <div id={id} tabIndex={-1} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{spec.label}</p>
          {spec.hint ? <p className="text-xs text-muted-foreground">{spec.hint}</p> : null}
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {rows.length}/{spec.max}
        </span>
      </div>
      <Problems id={id + "-problem"} messages={own} />
      {rows.length === 0 ? <p className="rounded-lg border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">No rows yet.{editable ? " Add the first one below." : ""}</p> : null}
      {rows.map((row, index) => {
        const rowPath = path + "." + index;
        const rowProblems = messagesAt(ctx, rowPath);
        const summary = rowSummary(row, spec);
        return (
          <div key={index} id={fieldId(rowPath)} tabIndex={-1} role="group" aria-label={spec.itemLabel + " " + (index + 1)} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 truncate text-sm font-medium">
                {spec.itemLabel} {index + 1}
                {summary !== "" ? <span className="font-normal text-muted-foreground"> · {summary}</span> : null}
              </p>
              {editable ? (
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-9" aria-label={"Move " + spec.itemLabel + " " + (index + 1) + " up"} disabled={index === 0} onClick={() => onChange(path, moveRow(rows, index, index - 1))}>
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-9" aria-label={"Move " + spec.itemLabel + " " + (index + 1) + " down"} disabled={index === rows.length - 1} onClick={() => onChange(path, moveRow(rows, index, index + 1))}>
                    <ArrowDown aria-hidden />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11 text-destructive sm:size-9" aria-label={"Remove " + spec.itemLabel + " " + (index + 1)} onClick={() => onChange(path, removeRow(rows, index))}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ) : null}
            </div>
            <Problems id={fieldId(rowPath) + "-problem"} messages={rowProblems} />
            {"text" in spec.of ? (
              <TextView spec={{ kind: "text", name: String(index), label: spec.itemLabel + " " + (index + 1), max: spec.of.text.max, multiline: spec.of.text.multiline }} path={rowPath} value={row} ctx={ctx} onChange={onChange} />
            ) : (
              <div className="flex flex-col gap-4">
                {spec.of.fields.map((field) => (
                  <FieldView key={field.name} spec={field} path={rowPath + "." + field.name} value={(row as Record<string, unknown> | null)?.[field.name]} row={(row as Record<string, unknown>) ?? {}} ctx={ctx} onChange={onChange} />
                ))}
              </div>
            )}
          </div>
        );
      })}
      {editable && rows.length < spec.max ? (
        <Button type="button" variant="outline" className="min-h-11 self-start" onClick={add}>
          <Plus aria-hidden />
          Add {spec.itemLabel.toLowerCase()}
        </Button>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------------------------------ one field

/**
 * One field of a section, by its spec. English tab: every field. Urdu tab: only the words that have an Urdu version (and a picture's alt text), because the
 * structure (what the rows are, their order, the links) is the same in both languages and is changed on the English tab.
 */
export function FieldView({ spec, path, value, row, ctx, onChange }: { spec: FieldSpec; path: string; value: unknown; row?: Record<string, unknown>; ctx: EditorContext; onChange: Change }) {
  switch (spec.kind) {
    case "text":
      return <TextView spec={spec} path={path} value={value} row={row} ctx={ctx} onChange={onChange} />;
    case "list":
      return <ListView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} />;
    case "image":
      return asPicture(value) === null && ctx.lang === "ur" ? null : <ImageView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} />;
    case "line":
      return ctx.lang === "en" ? <LineView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} /> : null;
    case "link":
      return ctx.lang === "en" ? <LinkView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} /> : null;
    case "select":
      return ctx.lang === "en" ? <SelectView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} /> : null;
    case "checkbox":
      return ctx.lang === "en" ? <CheckboxView spec={spec} path={path} value={value} ctx={ctx} onChange={onChange} /> : null;
  }
}
