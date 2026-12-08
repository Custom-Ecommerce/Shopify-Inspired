"use client";

import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { listSiteSections } from "@/lib/api/client";
import { STATE_LABELS } from "@/lib/contracts";
import { formatDateTime } from "@/lib/format";
import { useAdminFetch } from "@/lib/hooks/use-admin-fetch";
import { STATE_VARIANT, groupSections } from "@/lib/site-content";

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the sections" className="flex flex-col gap-4">
      {[0, 1, 2].map((n) => (
        <Card key={n}>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** /site-content: every section of the marketing site, where it stands, and who edited or published it last. */
export function SectionsView() {
  const { data, error, loading, refetch } = useAdminFetch((signal) => listSiteSections(signal), []);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div>
        <h2 className="font-heading mb-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Site content</h2>
        <p className="text-sm text-muted-foreground">
          The words and pictures of the Markazify marketing site. Save a draft, preview it on the real page, then publish. A section with nothing published is hidden on the site. Plans and prices are never edited here: they always come from the real plans.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kept elsewhere</CardTitle>
          <CardDescription>These are not part of the site content.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/contact" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Contact inbox
          </Link>
          <Link href="/platform-banner" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Platform banner
          </Link>
        </CardContent>
      </Card>

      {error !== null && data === null ? (
        <Card role="alert" className="flex flex-col items-center gap-4 border-destructive/20 bg-destructive/8 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10">
            <TriangleAlert className="size-6 text-destructive" aria-hidden />
          </span>
          <p className="max-w-sm text-sm font-medium text-foreground">{error.message}</p>
          <Button variant="outline" className="min-h-11" onClick={refetch}>
            Try again
          </Button>
        </Card>
      ) : data === null || loading ? (
        <ListSkeleton />
      ) : (
        groupSections(data.sections, data.groups).map(({ group, sections }) => (
          <Card key={group} data-testid={"group-" + group}>
            <CardHeader>
              <CardTitle>{group}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y divide-border">
                {sections.map((section) => (
                  <li key={section.key}>
                    <Link href={"/site-content/" + section.key} className="flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-lg px-1 py-3 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" data-testid={"section-" + section.key}>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm font-medium">{section.label}</span>
                        <span className="text-xs text-muted-foreground">{section.description}</span>
                        <span className="text-xs text-muted-foreground">
                          {section.updatedAt ? "Edited " + formatDateTime(section.updatedAt) + (section.updatedBy ? " by " + section.updatedBy : "") : "Never edited"}
                          {section.publishedAt ? " · Published " + formatDateTime(section.publishedAt) + (section.publishedBy ? " by " + section.publishedBy : "") : ""}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {!section.canWrite ? <Badge variant="outline">Read only</Badge> : null}
                        <Badge variant={STATE_VARIANT[section.state]}>{STATE_LABELS[section.state]}</Badge>
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
