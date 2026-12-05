"use client";

import { TriangleAlert } from "lucide-react";
import { BannerForm } from "@/components/platform-banner/banner-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPlatformBanner } from "@/lib/api/client";
import { useAdminFetch } from "@/lib/hooks/use-admin-fetch";

function BannerSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Loading the banner">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Skeleton className="h-11 w-48" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
      </CardContent>
    </Card>
  );
}

/** /platform-banner: loading skeleton, error with retry, then the form. */
export function BannerView() {
  const { data, error, loading, refetch } = useAdminFetch((signal) => getPlatformBanner(signal), []);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h2 className="font-heading mb-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Platform banner</h2>
        <p className="text-sm text-muted-foreground">
          One announcement bar above every seller storefront. Sellers cannot remove it. It never shows on checkout or on the order confirmation page.
        </p>
      </div>

      {data !== null && error !== null ? (
        <Card role="alert" className="flex flex-wrap items-center justify-between gap-3 border-destructive/20 bg-destructive/8 px-5 py-4">
          <p className="text-sm text-destructive">{error.message}</p>
          <Button variant="outline" className="min-h-11" onClick={refetch} disabled={loading}>
            Try again
          </Button>
        </Card>
      ) : null}

      {data !== null ? (
        <BannerForm key={data.banner.revision} initial={data} onReload={refetch} />
      ) : error !== null ? (
        <Card role="alert" className="flex flex-col items-center gap-4 border-destructive/20 bg-destructive/8 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10">
            <TriangleAlert className="size-6 text-destructive" aria-hidden />
          </span>
          <p className="max-w-sm text-sm font-medium text-foreground">{error.message}</p>
          <Button variant="outline" className="min-h-11" onClick={refetch}>
            Try again
          </Button>
        </Card>
      ) : (
        <BannerSkeleton />
      )}
    </div>
  );
}
