"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { StoreSettings } from "@markaz/contracts/store-settings";
import { FormAlert } from "@/components/auth/AccountCard";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveStoreId } from "@/lib/dashboard-context";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";
import {
  ONLINE_STORE_TABS,
  chosenTheme,
  isOnlineStoreTab as isTab,
  tabOfField,
  draftFromSettings,
  draftPatch,
  draftProblems,
  readThemeList,
  rebaseDraft,
  themeNotice,
  type OnlineStoreTab as TabValue,
  type OnlineStoreDraft,
  type ThemeCardData,
} from "@/lib/online-store-form";
import { AppearanceTab } from "./AppearanceTab";
import { BrandTab, FooterTab, HomeTab, type FooterPage } from "./ContentTabs";
import { ThemeTabPanel } from "./ThemeTabPanel";
import { TrustTab } from "./TrustTab";

const LEAVE = "You have unsaved changes to your online store. Leave without saving?";

/**
 * S11-B9b: the "Online store" page. One draft behind all its tabs and one Save in a bar that stays in view, so switching tabs never loses an edit. Choosing a
 * theme and featuring a product save at once, apart from the draft. The preview shows the SAVED store (the preview link has no draft of its own).
 */
export function OnlineStoreView() {
  const storeId = useActiveStoreId();
  const storeFetch = useStoreFetch();
  const params = useSearchParams();
  const requested = params.get("tab");
  const [tab, setTab] = useState<TabValue>(isTab(requested) ? requested : "theme");

  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [saved, setSaved] = useState<OnlineStoreDraft | null>(null);
  const [draft, setDraft] = useState<OnlineStoreDraft | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [themes, setThemes] = useState<ThemeCardData[] | null>(null);
  const [themesFailed, setThemesFailed] = useState(false);
  const [pages, setPages] = useState<FooterPage[] | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [choosing, setChoosing] = useState<string | null>(null);
  const [themeError, setThemeError] = useState<string | null>(null);

  const settingsUrl = `/api/proxy/stores/${encodeURIComponent(storeId)}`;

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await storeFetch(settingsUrl + "/settings", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as { settings?: StoreSettings; error?: string } | null;
      if (!res.ok || !data?.settings) {
        setLoadError(data?.error ?? "Your online store could not be loaded.");
        return;
      }
      const next = draftFromSettings(data.settings);
      setSettings(data.settings);
      setSaved(next);
      setDraft(next);
    } catch {
      setLoadError("Could not reach the server. Please try again.");
    }
  }, [storeFetch, settingsUrl]);

  const loadThemes = useCallback(async () => {
    setThemesFailed(false);
    try {
      const res = await storeFetch("/api/proxy/themes", { cache: "no-store" });
      const list = res.ok ? readThemeList(await res.json()) : null;
      if (list === null) setThemesFailed(true);
      else setThemes(list);
    } catch {
      setThemesFailed(true);
    }
  }, [storeFetch]);

  const loadPages = useCallback(async () => {
    try {
      const res = await storeFetch("/api/dashboard/storePages", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as { docs?: unknown } | null;
      if (res.ok && Array.isArray(data?.docs)) setPages(data.docs as FooterPage[]);
    } catch {
      /* The summaries say the pages could not be read. */
    }
  }, [storeFetch]);

  useEffect(() => {
    void load();
    void loadThemes();
    void loadPages();
  }, [load, loadThemes, loadPages]);

  const body = useMemo(() => (saved && draft ? draftPatch(saved, draft) : null), [saved, draft]);
  const dirty = body !== null;
  const problems = useMemo(() => (draft ? draftProblems(draft) : {}), [draft]);
  const errors = { ...serverErrors, ...problems };
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  // Leaving with unsaved edits asks first: closing or reloading the page, and a click on any link to another page.
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.pathname === window.location.pathname) return;
      if (!window.confirm(LEAVE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const change = useCallback((next: Partial<OnlineStoreDraft>) => {
    setServerErrors({});
    setSaveError(null);
    setDraft((current) => (current ? { ...current, ...next } : current));
  }, []);
  const changeLook = useCallback((next: Partial<OnlineStoreDraft["look"]>) => {
    setServerErrors({});
    setSaveError(null);
    setDraft((current) => (current ? { ...current, look: { ...current.look, ...next } } : current));
  }, []);

  const patch = useCallback(
    async (payload: Record<string, unknown>): Promise<{ ok: true; settings: StoreSettings } | { ok: false; message: string; field: string | null }> => {
      try {
        const res = await storeFetch(settingsUrl, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const data = (await res.json().catch(() => null)) as { settings?: StoreSettings; error?: string; field?: string } | null;
        if (!res.ok || !data?.settings) return { ok: false, message: data?.error ?? "The change could not be saved.", field: typeof data?.field === "string" ? data.field : null };
        return { ok: true, settings: data.settings };
      } catch {
        return { ok: false, message: "Could not reach the server. Please try again.", field: null };
      }
    },
    [storeFetch, settingsUrl],
  );

  const save = useCallback(async (): Promise<boolean> => {
    if (!body) return true;
    const blocked = Object.keys(problems);
    if (blocked.length > 0) {
      setTab(tabOfField(blocked[0]!));
      toast.error("Fix the fields marked in red, then save.");
      return false;
    }
    setSaving(true);
    setSaveError(null);
    setServerErrors({});
    const result = await patch(body);
    setSaving(false);
    if (!result.ok) {
      if (result.field) {
        setServerErrors({ [result.field]: result.message });
        setTab(tabOfField(result.field));
      }
      setSaveError(result.message);
      toast.error(result.message);
      return false;
    }
    const next = draftFromSettings(result.settings);
    setSettings(result.settings);
    setSaved(next);
    setDraft(next);
    toast.success("Saved. Your storefront shows the changes shortly.");
    return true;
  }, [body, problems, patch]);

  function discard() {
    if (!saved) return;
    setDraft(saved);
    setServerErrors({});
    setSaveError(null);
    toast.info("Your changes were discarded.");
  }

  async function chooseTheme(slug: string) {
    setChoosing(slug);
    setThemeError(null);
    const result = await patch({ theme: { activeTheme: slug } });
    setChoosing(null);
    if (!result.ok) {
      setThemeError(result.message);
      toast.error(result.message);
      return;
    }
    const next = draftFromSettings(result.settings);
    setSettings(result.settings);
    // The theme save is its own: edits still unsaved in the draft stay.
    setDraft((current) => (current && saved ? rebaseDraft(saved, next, current) : next));
    setSaved(next);
    toast.success((themes?.find((theme) => theme.slug === slug)?.name ?? "The theme") + " is now your theme.");
  }

  /** Opens the preview of the saved store. With unsaved edits it saves first; the tab is opened inside the click so the browser allows it. */
  const preview = useCallback(async () => {
    const opened = window.open("", "_blank");
    if (opened === null) {
      toast.error("Your browser blocked the preview tab. Allow pop-ups for this site and try again.");
      return;
    }
    opened.opener = null;
    if (dirtyRef.current && !(await save())) {
      opened.close();
      return;
    }
    try {
      const res = await storeFetch("/api/dashboard/preview-token", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { url?: unknown; error?: unknown } | null;
      if (!res.ok || typeof data?.url !== "string") {
        opened.close();
        toast.error(typeof data?.error === "string" ? data.error : "Could not open the preview.");
        return;
      }
      opened.location.href = data.url;
    } catch {
      opened.close();
      toast.error("Could not reach the server. Please try again.");
    }
  }, [save, storeFetch]);

  // On a phone the tabs scroll sideways: the open one is brought into view (also when a problem or a link opens it).
  const loaded = settings !== null;
  useEffect(() => {
    const show = () => document.querySelector<HTMLElement>('[aria-label="Online store sections"] [role="tab"][aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    show();
    // Again once the portal font has replaced the fallback: the tabs are wider by then.
    const later = window.setTimeout(() => void document.fonts?.ready.then(show), 400);
    return () => window.clearTimeout(later);
  }, [tab, loaded]);

  const slugs = themes?.map((theme) => theme.slug) ?? [];
  const chosen = settings ? chosenTheme(settings.theme, slugs) : "stiletto";
  const chosenName = themes?.find((theme) => theme.slug === chosen)?.name ?? chosen.charAt(0).toUpperCase() + chosen.slice(1);
  const storeName = settings?.profile.name ?? "your store";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="Online store" description="Choose how your storefront looks and what it says.">
        <Button type="button" variant="outline" className="min-h-11" onClick={() => void preview()} disabled={!settings || saving}>
          <Eye className="size-4" aria-hidden="true" /> {dirty ? "Save and preview" : "Preview store"}
        </Button>
      </PageHeader>

      {/* S11-B9c (D-132): so the platform's bar never surprises a seller. There is no seller control for it. */}
      <p className="text-sm text-muted-foreground">Your store content is shown to shoppers. Markazify may also show a platform announcement above your store.</p>

      {loadError ? (
        <FormAlert tone="error">
          {loadError}{" "}
          <button type="button" className="min-h-11 font-medium underline" onClick={() => void load()}>
            Try again
          </button>
        </FormAlert>
      ) : !settings || !draft ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading your online store…
        </p>
      ) : (
        <>
          <Tabs value={tab} onValueChange={(value) => isTab(String(value)) && setTab(String(value) as TabValue)}>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <TabsList className="h-auto! w-max justify-start" aria-label="Online store sections">
                {ONLINE_STORE_TABS.map((item) => (
                  <TabsTrigger key={item.value} value={item.value} className="min-h-11 whitespace-nowrap px-3 data-active:text-foreground data-active:after:opacity-100">
                    {item.label}
                    {Object.keys(errors).some((field) => tabOfField(field) === item.value) ? <span className="ms-1.5 size-2 rounded-full bg-destructive" aria-label="has a problem" /> : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>

          {/* Not a form element: the featured-products search inside the Home tab is a form of its own, and forms cannot nest. */}
          <div role="region" aria-label={ONLINE_STORE_TABS.find((item) => item.value === tab)!.label} className="grid gap-6">
            {tab === "theme" ? (
              <ThemeTabPanel
                themes={themes}
                chosen={chosen}
                notice={themes ? themeNotice(settings.theme, themes) : null}
                loadError={themesFailed}
                choosing={choosing}
                error={themeError}
                onChoose={(slug) => void chooseTheme(slug)}
                onRetry={() => void loadThemes()}
                onPreviewStore={() => void preview()}
              />
            ) : null}
            {tab === "appearance" ? <AppearanceTab draft={draft} change={change} changeLook={changeLook} errors={errors} theme={chosen} themeName={chosenName} /> : null}
            {tab === "home" ? <HomeTab draft={draft} change={change} changeLook={changeLook} errors={errors} storeName={storeName} /> : null}
            {tab === "brand" ? <BrandTab draft={draft} change={change} changeLook={changeLook} errors={errors} storeName={storeName} description={settings.profile.description} /> : null}
            {tab === "footer" ? <FooterTab draft={draft} change={change} changeLook={changeLook} errors={errors} pages={pages} /> : null}
            {tab === "trust" ? <TrustTab draft={draft} change={change} changeLook={changeLook} errors={errors} settings={settings} pages={pages} /> : null}

            {/* The save bar stays in view on every tab while there is something to save. */}
            {dirty || saving || saveError ? (
              <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 shadow-lg backdrop-blur md:left-[var(--sidebar-width,0px)]" data-testid="save-bar">
                <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
                  {/* On a phone the message has its own line, and the two buttons share the line under it. */}
                  <p role="status" className={"w-full min-w-0 text-sm sm:w-auto sm:flex-1 " + (saveError ? "text-destructive" : "text-muted-foreground")}>
                    {saveError ?? (saving ? "Saving…" : "You have unsaved changes.")}
                  </p>
                  <Button type="button" variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={discard} disabled={!dirty || saving}>
                    Discard
                  </Button>
                  <Button type="button" className="min-h-11 flex-1 sm:flex-none" onClick={() => void save()} disabled={!dirty || saving} aria-busy={saving}>
                    {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                    Save changes
                  </Button>
                </div>
              </div>
            ) : null}
            {/* Room under the last card, so the fixed save bar never covers it (the page itself sets no bottom padding of its own). */}
            {dirty || saving || saveError ? <div aria-hidden="true" className="h-20" /> : null}
          </div>
        </>
      )}
    </div>
  );
}
