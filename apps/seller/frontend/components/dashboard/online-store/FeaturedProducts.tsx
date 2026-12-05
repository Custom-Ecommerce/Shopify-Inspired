"use client";

import { Loader2, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormAlert } from "@/components/auth/AccountCard";
import { SectionCard } from "@/components/dashboard/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreHref } from "@/lib/dashboard-context";
import { useStoreFetch } from "@/lib/hooks/use-store-fetch";

interface Row {
  id: string;
  title: string;
  isFeatured: boolean;
  isPublished: boolean;
}

const readRows = (body: unknown): Row[] =>
  (Array.isArray((body as { docs?: unknown } | null)?.docs) ? (body as { docs: Array<Record<string, unknown>> }).docs : []).flatMap((doc) =>
    typeof doc.id === "string" ? [{ id: doc.id, title: typeof doc.title === "string" ? doc.title : "Product", isFeatured: doc.isFeatured === true, isPublished: doc.isPublished === true }] : [],
  );

/**
 * S11-B9b: the products the seller features. This is the same tick as "Feature this product on homepage" on a product; it saves at once (it belongs to the
 * product, not to the page's draft).
 */
export function FeaturedProducts() {
  const storeFetch = useStoreFetch();
  const href = useStoreHref();
  const [featured, setFeatured] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Row[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await storeFetch("/api/dashboard/products?featured=1&limit=48", { cache: "no-store" });
      if (!res.ok) throw new Error("refused");
      setFeatured(readRows(await res.json()));
    } catch {
      setFailed(true);
    }
  }, [storeFetch]);

  useEffect(() => {
    void load();
  }, [load]);

  async function search(event: FormEvent) {
    event.preventDefault();
    setSearching(true);
    try {
      const res = await storeFetch("/api/dashboard/products?limit=8&q=" + encodeURIComponent(query.trim()), { cache: "no-store" });
      if (!res.ok) throw new Error("refused");
      setResults(readRows(await res.json()));
    } catch {
      toast.error("Could not search your products. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  async function set(row: Row, isFeatured: boolean) {
    setBusy(row.id);
    try {
      const res = await storeFetch("/api/dashboard/products/" + encodeURIComponent(row.id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isFeatured }) });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
        toast.error(typeof data?.error === "string" ? data.error : "Could not change this product.");
        return;
      }
      toast.success(isFeatured ? row.title + " is featured." : row.title + " is no longer featured.");
      setResults((list) => list?.map((entry) => (entry.id === row.id ? { ...entry, isFeatured } : entry)) ?? list);
      await load();
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const line = (row: Row, action: "add" | "remove") => (
    <li key={row.id} className="flex min-h-11 items-center justify-between gap-3 border-b py-1 last:border-b-0">
      <span className="min-w-0">
        <span dir="auto" className="block truncate text-sm font-medium">
          {row.title}
        </span>
        {row.isPublished ? null : <span className="block text-xs text-muted-foreground">Draft: shoppers do not see it yet</span>}
      </span>
      {action === "remove" ? (
        <Button type="button" variant="ghost" className="min-h-11 shrink-0" disabled={busy !== null} aria-busy={busy === row.id} onClick={() => void set(row, false)}>
          <X className="size-4" aria-hidden="true" /> Remove<span className="sr-only"> {row.title}</span>
        </Button>
      ) : row.isFeatured ? (
        <span className="shrink-0 text-xs text-muted-foreground">Featured</span>
      ) : (
        <Button type="button" variant="outline" className="min-h-11 shrink-0" disabled={busy !== null} aria-busy={busy === row.id} onClick={() => void set(row, true)}>
          <Plus className="size-4" aria-hidden="true" /> Feature<span className="sr-only"> {row.title}</span>
        </Button>
      )}
    </li>
  );

  return (
    <SectionCard title="Featured products" description="Shown on your home page by themes that have a featured row. Changes here are saved at once.">
      <div className="grid gap-4">
        {failed ? (
          <FormAlert tone="error">
            The featured products could not be loaded.{" "}
            <button type="button" className="min-h-11 font-medium underline" onClick={() => void load()}>
              Try again
            </button>
          </FormAlert>
        ) : featured === null ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
          </p>
        ) : featured.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is featured yet. When empty: the home page picks from your newest and best rated products.</p>
        ) : (
          <ul aria-label="Featured now">{featured.map((row) => line(row, "remove"))}</ul>
        )}
        <form onSubmit={search} role="search" className="grid gap-1.5">
          <Label htmlFor="os-featured-search">Find a product to feature</Label>
          <div className="flex gap-2">
            <Input id="os-featured-search" dir="auto" className="h-11" value={query} maxLength={80} onChange={(event) => setQuery(event.target.value)} />
            <Button type="submit" variant="outline" className="min-h-11" disabled={searching} aria-busy={searching}>
              {searching ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />} Search
            </Button>
          </div>
        </form>
        {results ? results.length === 0 ? <p className="text-sm text-muted-foreground">No product has that name.</p> : <ul aria-label="Search results">{results.map((row) => line(row, "add"))}</ul> : null}
        <p className="text-xs text-muted-foreground">
          You can also tick it on a product in{" "}
          <Link href={href("/products")} className="font-medium underline">
            Products
          </Link>
          .
        </p>
      </div>
    </SectionCard>
  );
}
