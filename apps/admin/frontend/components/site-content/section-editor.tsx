"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { ApiError, createSitePreview, publishSiteSection, restoreSiteVersion, saveSiteDraft, unpublishSiteSection, uploadSiteImage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { redirectIfExpired } from "@/lib/hooks/use-admin-fetch";
import {
  LANGS,
  LANG_LABEL,
  LEAVE_MESSAGE,
  SECTION_FORMS,
  STATE_HELP,
  STATE_VARIANT,
  contentChanged,
  describePath,
  focusIdFor,
  getAt,
  issueCounts,
  issueLang,
  readOnlyNote,
  setAt,
  type FieldIssue,
  type Lang,
  type SiteWriteResult,
} from "@/lib/site-content";
import { STATE_LABELS } from "@/lib/contracts";
import { FieldView, type EditorContext } from "@/components/site-content/fields";

type Pending = "save" | "publish" | "unpublish" | "restore" | "preview" | null;
type Confirm = { kind: "publish" } | { kind: "unpublish" } | { kind: "restore"; version: number } | null;

function ProblemList({ sectionKey, title, hint, tone, items, onPick }: { sectionKey: SiteWriteResult["key"]; title: string; hint?: string; tone: "error" | "note"; items: readonly FieldIssue[]; onPick: (path: string) => void }) {
  if (items.length === 0) return null;
  return (
    <Card role={tone === "error" ? "alert" : "note"} className={tone === "error" ? "border-destructive/30 bg-destructive/5" : "border-warning/40 bg-warning/5"}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {hint ? <CardDescription>{hint}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1.5">
          {items.map((issue) => (
            <li key={issue.path + "|" + issue.message}>
              <button type="button" onClick={() => onPick(issue.path)} className="min-h-11 w-full rounded-md px-2 py-1 text-left text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-0">
                <span className="font-medium">{describePath(sectionKey, issue.path)}</span>
                <span className="text-muted-foreground">: {issue.message}</span>
              </button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/**
 * One section's editor: a real form built from the section's field specs (no raw JSON), English and optional Urdu tabs, Save draft, Preview, Publish and
 * Unpublish, the history with Restore, and the problems a publish found, each of which takes you to its field. Nothing is shown as saved or live before the
 * server says so. Without content.write everything is read only; without the publish capability (a legal document needs the owner) Publish is not offered.
 */
export function SectionEditor({ initial, onReload }: { initial: SiteWriteResult; onReload: () => void }) {
  const [view, setView] = useState<SiteWriteResult>(initial);
  const [content, setContent] = useState<Record<string, unknown>>(initial.content);
  const [lang, setLang] = useState<Lang>("en");
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const dirty = contentChanged(content, view.content);
  const form = SECTION_FORMS[view.key];
  const readOnly = readOnlyNote(view);
  const disabled = !view.canWrite || pending !== null;
  const counts = useMemo(() => issueCounts(issues), [issues]);
  const ctx: EditorContext = useMemo(
    () => ({ lang, disabled, issues, themeChoices: view.themeChoices, onUpload: uploadSiteImage }),
    [lang, disabled, issues, view.themeChoices],
  );
  const conflict = error?.status === 409;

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

  /** Runs one write: the pending name while it runs, the error (and its field problems) when it fails, null on failure. */
  async function act<T>(name: Exclude<Pending, null>, run: () => Promise<T>): Promise<T | null> {
    setPending(name);
    setError(null);
    try {
      return await run();
    } catch (err) {
      if (redirectIfExpired(err)) return null;
      const failure = err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Try again.");
      setError(failure);
      setIssues(failure.issues);
      return null;
    } finally {
      setPending(null);
    }
  }

  function applyView(next: SiteWriteResult) {
    setView(next);
    setContent(next.content);
    setIssues([]);
    setPreviewUrl(null);
  }

  function change(path: string, next: unknown) {
    setContent((current) => setAt(current, path.split("."), next));
    setIssues((list) => list.filter((issue) => !(issue.path === path || issue.path.startsWith(path + "."))));
    setPreviewUrl(null);
    if (!conflict) setError(null);
  }

  function discard() {
    setContent(view.content);
    setIssues([]);
    setError(null);
  }

  function pick(path: string) {
    setLang(issueLang(path));
    // The other tab has to be on screen before its field can take the focus.
    window.setTimeout(() => {
      const element = document.getElementById(focusIdFor(path)) ?? document.getElementById(focusIdFor(path.replace(/\.[^.]+$/, "")));
      element?.scrollIntoView({ block: "center" });
      element?.focus({ preventScroll: true });
    }, 60);
  }

  async function save(): Promise<boolean> {
    const result = await act("save", () => saveSiteDraft({ key: view.key, revision: view.revision, content }));
    if (result === null) return false;
    applyView(result);
    toast.success("Draft saved", { description: "It is not live until you publish it.", position: "top-center" });
    return true;
  }

  async function publish() {
    const result = await act("publish", () => publishSiteSection({ key: view.key, revision: view.revision }));
    setConfirm(null);
    if (result === null) return;
    applyView(result);
    if (result.changed === false) toast.info("Nothing changed", { description: "The live copy already matches this draft.", position: "top-center" });
    else toast.success("Published", { description: result.revalidated === false ? "The site could not be told at once; it shows the change within a minute." : "The site shows it now.", position: "top-center" });
  }

  async function unpublish() {
    const result = await act("unpublish", () => unpublishSiteSection({ key: view.key, revision: view.revision }));
    setConfirm(null);
    if (result === null) return;
    applyView(result);
    toast.success("Hidden on the site", { description: "The draft and the history are kept.", position: "top-center" });
  }

  async function restore(version: number) {
    const result = await act("restore", () => restoreSiteVersion({ key: view.key, revision: view.revision, version }));
    setConfirm(null);
    if (result === null) return;
    applyView(result);
    toast.success("Version " + version + " is now the draft", { description: "Publish it to put it live.", position: "top-center" });
  }

  async function preview() {
    if (dirty && view.canWrite && !(await save())) return;
    const link = await act("preview", () => createSitePreview(view.key));
    if (link === null) return;
    const opened = window.open(link.url, "_blank", "noopener,noreferrer");
    setPreviewUrl(opened === null ? link.url : null);
  }

  const state = view.state;
  const publishBlocked = view.publishIssues.length > 0;
  const canPublishNow = view.canPublish && !dirty && state !== "published" && view.hasDraft;
  const live = view.published !== null;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/site-content" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-primary-ink hover:underline sm:min-h-0">
          <ArrowLeft className="size-4" aria-hidden />
          All sections
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{view.label}</h2>
          <Badge data-testid="section-state" variant={STATE_VARIANT[state]}>
            {STATE_LABELS[state]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{view.description}</p>
        <p className="text-sm text-muted-foreground" data-testid="section-meta">
          {STATE_HELP[state]}{" "}
          {view.updatedAt ? (
            <>
              Draft saved <time dateTime={view.updatedAt}>{formatDateTime(view.updatedAt)}</time>
              {view.updatedBy ? " by " + view.updatedBy : ""}.{" "}
            </>
          ) : null}
          {live && view.publishedAt ? (
            <>
              Live: version {view.publishedVersion}, published <time dateTime={view.publishedAt}>{formatDateTime(view.publishedAt)}</time>
              {view.publishedBy ? " by " + view.publishedBy : ""}.
            </>
          ) : null}
        </p>
        {readOnly ? (
          <p role="note" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
            {readOnly}
          </p>
        ) : null}
      </div>

      <div role="tablist" aria-label="Language" className="flex flex-wrap gap-2">
        {LANGS.map((code) => (
          <button
            key={code}
            type="button"
            role="tab"
            id={"sc-tab-" + code}
            aria-selected={lang === code}
            onClick={() => setLang(code)}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium aria-selected:border-primary-ink aria-selected:bg-primary/5 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {LANG_LABEL[code]}
            {counts[code] > 0 ? <span className="ml-2 rounded-full bg-destructive/15 px-1.5 py-0.5 text-xs text-destructive">{counts[code]}</span> : null}
          </button>
        ))}
      </div>
      {lang === "ur" ? (
        <p role="note" className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          Urdu is optional. Rows, links and pictures are changed on the English tab; here you write the Urdu words that go with them. An empty Urdu box means the site uses the English text.
        </p>
      ) : null}

      <ProblemList sectionKey={view.key} title="These need fixing" hint="Select one to go to its field." tone="error" items={issues} onPick={pick} />
      {issues.length === 0 && publishBlocked && !dirty ? (
        <ProblemList sectionKey={view.key} title="Before this can be published" hint="The saved draft cannot go live yet. Select one to go to its field." tone="note" items={view.publishIssues} onPick={pick} />
      ) : null}

      {form.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
            {group.description ? <CardDescription>{group.description}</CardDescription> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {group.fields.map((field) => (
              <FieldView key={field.name} spec={field} path={field.name} value={getAt(content, [field.name])} ctx={ctx} onChange={change} />
            ))}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
          <CardDescription>
            {view.legal ? "Every published version of this document is kept." : "The last 20 published versions."} Restoring one copies it into the draft; it goes live only when you publish it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {view.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing has been published yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border" data-testid="section-history">
              {view.versions.map((entry) => (
                <li key={entry.version} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0 text-sm">
                    <span className="font-medium">Version {entry.version}</span>
                    {entry.version === view.publishedVersion && live ? (
                      <Badge variant="success" className="ml-2">
                        Live
                      </Badge>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      {entry.publishedAt ? formatDateTime(entry.publishedAt) : "-"}
                      {entry.publishedBy ? " by " + entry.publishedBy : ""}
                      {entry.restoredFrom !== null ? " (restored from version " + entry.restoredFrom + ")" : ""}
                    </p>
                  </div>
                  {view.canWrite ? (
                    <Button type="button" variant="outline" className="min-h-11" disabled={pending !== null} onClick={() => setConfirm({ kind: "restore", version: entry.version })}>
                      Restore as draft
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 rounded-t-xl border border-border bg-card px-4 py-3 shadow-lg">
        {error !== null ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-destructive">
            <span>{error.message}</span>
            {conflict ? (
              <Button variant="outline" className="min-h-11" onClick={onReload}>
                Reload
              </Button>
            ) : null}
          </div>
        ) : null}
        {previewUrl !== null ? (
          <p className="text-sm">
            Your browser blocked the new tab.{" "}
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary-ink underline">
              Open the preview
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-muted-foreground">
            {dirty ? "You have unsaved changes." : view.canWrite ? "Everything is saved." : "Read only."}
          </p>
          <div className="flex flex-wrap gap-2">
            {view.canWrite ? (
              <Button variant="outline" className="min-h-11" onClick={discard} disabled={pending !== null || !dirty}>
                Discard
              </Button>
            ) : null}
            <Button variant="outline" className="min-h-11" onClick={() => void preview()} disabled={pending !== null || (!view.hasDraft && !dirty)}>
              {pending === "preview" ? <Loader2 className="animate-spin" aria-hidden /> : <Eye aria-hidden />}
              {dirty && view.canWrite ? "Save and preview" : "Preview"}
            </Button>
            {view.canWrite ? (
              <Button className="min-h-11 min-w-28" onClick={() => void save()} disabled={pending !== null || !dirty}>
                {pending === "save" ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Save draft
              </Button>
            ) : null}
            {view.canPublish && live ? (
              <Button variant="outline" className="min-h-11" onClick={() => setConfirm({ kind: "unpublish" })} disabled={pending !== null}>
                Unpublish
              </Button>
            ) : null}
            {view.canPublish ? (
              <Button variant="clay" className="min-h-11" onClick={() => setConfirm({ kind: "publish" })} disabled={pending !== null || !canPublishNow} title={dirty ? "Save the draft first" : state === "published" ? "The live copy already matches the draft" : undefined}>
                {pending === "publish" ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Publish
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <Dialog
        open={confirm?.kind === "publish"}
        onClose={() => setConfirm(null)}
        busy={pending === "publish"}
        title={"Publish " + view.label + "?"}
        description={view.legal ? "This document goes live on the marketing site. Every published version is kept, so you can always see what was live and when." : "This puts the saved draft live on the marketing site."}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => setConfirm(null)} disabled={pending === "publish"}>
            Cancel
          </Button>
          <Button className="min-h-11" onClick={() => void publish()} disabled={pending === "publish"}>
            {pending === "publish" ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Publish
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={confirm?.kind === "unpublish"}
        onClose={() => setConfirm(null)}
        busy={pending === "unpublish"}
        title={"Hide " + view.label + " on the site?"}
        description={view.legal ? "The page will say it is not published yet. The draft and every version are kept." : "The section disappears from the marketing site. The draft and the history are kept."}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => setConfirm(null)} disabled={pending === "unpublish"}>
            Cancel
          </Button>
          <Button variant="destructive" className="min-h-11" onClick={() => void unpublish()} disabled={pending === "unpublish"}>
            {pending === "unpublish" ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Unpublish
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={confirm?.kind === "restore"}
        onClose={() => setConfirm(null)}
        busy={pending === "restore"}
        title={confirm?.kind === "restore" ? "Restore version " + confirm.version + " as the draft?" : "Restore"}
        description={"The draft is replaced by this version." + (dirty ? " Your unsaved changes are lost." : "") + " Nothing goes live until you publish."}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => setConfirm(null)} disabled={pending === "restore"}>
            Cancel
          </Button>
          <Button className="min-h-11" onClick={() => void restore(confirm?.kind === "restore" ? confirm.version : 0)} disabled={pending === "restore"}>
            {pending === "restore" ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Restore as draft
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
