"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { SectionEditor } from "@/components/site-content/section-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSiteSection } from "@/lib/api/client";
import { useAdminFetch } from "@/lib/hooks/use-admin-fetch";
import type { SiteSectionKey } from "@/lib/contracts";

function EditorSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Loading the section">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
      </CardContent>
    </Card>
  );
}

/** /site-content/:key: loading skeleton, error with retry, then the editor. The editor is rebuilt (key) whenever the stored revision changes under it. */
export function SectionView({ sectionKey }: { sectionKey: SiteSectionKey }) {
  const { data, error, loading, refetch } = useAdminFetch(
    (signal) => getSiteSection(sectionKey, signal),
    [sectionKey],
  );

  if (data !== null)
    return (
      <SectionEditor
        key={data.key + ":" + data.revision}
        initial={data}
        onReload={refetch}
      />
    );
  if (error !== null) {
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <Card
          role="alert"
          className="flex flex-col items-center gap-4 border-destructive/20 bg-destructive/8 px-6 py-12 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10">
            <TriangleAlert className="size-6 text-destructive" aria-hidden />
          </span>
          <p className="max-w-sm text-sm font-medium text-foreground">
            {error.message}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={refetch}
              disabled={loading}
            >
              Try again
            </Button>
            <Link
              href="/site-content"
              className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"
            >
              All sections
            </Link>
          </div>
        </Card>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EditorSkeleton />
    </div>
  );
}
