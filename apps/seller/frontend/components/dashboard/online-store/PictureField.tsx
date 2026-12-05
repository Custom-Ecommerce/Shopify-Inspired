"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Images, Loader2, Upload, X } from "lucide-react";
import { MediaPickerDialog } from "@/components/dashboard/media/MediaPickerDialog";
import { Button } from "@/components/ui/button";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import { FAVICON_RULE, PICTURE_RULE, PICTURE_TYPES, pictureProblem, type Picture } from "@/lib/online-store-form";

/**
 * S11-B9b: one picture of the store: upload (the existing /api/proxy/media path), or choose from the library, or remove. The file is checked before it is
 * sent (type, size, and for a browser icon its shape); the server checks again. Nothing is saved to the store until the page is saved.
 */
export function PictureField({
  label,
  value,
  onChange,
  alt,
  empty,
  shape = "wide",
  icon = false,
  error,
}: {
  label: string;
  value: Picture | null;
  onChange: (value: Picture | null) => void;
  /** The description stored with an upload, used by screen readers on the storefront. */
  alt: string;
  /** What shoppers see when there is no picture. */
  empty: string;
  shape?: "wide" | "tall" | "square";
  icon?: boolean;
  error?: string;
}) {
  const storeFetch = useStoreFetch();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProblem(null);
    let size: { width: number; height: number } | null = null;
    if (icon) {
      try {
        const bitmap = await createImageBitmap(file);
        size = { width: bitmap.width, height: bitmap.height };
        bitmap.close();
      } catch {
        size = null;
      }
    }
    const refused = pictureProblem(file, { icon, size });
    if (refused) {
      setProblem(refused);
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("alt", alt);
      const res = await storeFetch("/api/proxy/media", { method: "POST", body });
      const data = (await res.json().catch(() => null)) as { error?: unknown; doc?: { id?: unknown; url?: unknown }; id?: unknown; url?: unknown } | null;
      const doc = data?.doc ?? data;
      if (!res.ok || typeof doc?.id !== "string") {
        setProblem(typeof data?.error === "string" ? data.error : "The picture could not be uploaded.");
        return;
      }
      onChange({ id: doc.id, url: typeof doc.url === "string" ? doc.url : null });
    } catch {
      setProblem("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const frame = shape === "square" ? "size-28" : shape === "tall" ? "aspect-[4/5] w-36" : "aspect-[16/7] w-full max-w-md";
  const message = problem ?? error;

  return (
    <div role="group" aria-labelledby={id + "-label"} aria-describedby={id + "-help"} className="grid gap-2">
      <p id={id + "-label"} className="text-sm font-medium">
        {label}
      </p>
      <div className={"flex items-center justify-center overflow-hidden rounded-lg border bg-muted/40 " + frame}>
        {value?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value.url} alt={label + " now chosen"} className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-3 text-center text-xs text-muted-foreground">
            <ImagePlus className="size-6" aria-hidden="true" />
            No picture
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={input} type="file" accept={PICTURE_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={upload} />
        <Button type="button" variant="outline" className="min-h-11" disabled={busy} aria-busy={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Upload className="size-4" aria-hidden="true" />}
          {value ? "Upload another" : "Upload"}
          <span className="sr-only"> {label}</span>
        </Button>
        <Button type="button" variant="ghost" className="min-h-11" disabled={busy} onClick={() => setPicking(true)}>
          <Images className="size-4" aria-hidden="true" /> From library
          <span className="sr-only"> for {label}</span>
        </Button>
        {value ? (
          <Button type="button" variant="ghost" className="min-h-11 text-destructive" disabled={busy} onClick={() => onChange(null)}>
            <X className="size-4" aria-hidden="true" /> Remove
            <span className="sr-only"> {label}</span>
          </Button>
        ) : null}
      </div>
      <p id={id + "-help"} className="text-xs text-muted-foreground">
        {icon ? FAVICON_RULE : PICTURE_RULE} {value ? "" : empty}
      </p>
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
      <MediaPickerDialog
        open={picking}
        onOpenChange={setPicking}
        title={"Choose: " + label}
        onPick={(item) => {
          setProblem(null);
          onChange({ id: item.id, url: item.url });
        }}
      />
    </div>
  );
}
