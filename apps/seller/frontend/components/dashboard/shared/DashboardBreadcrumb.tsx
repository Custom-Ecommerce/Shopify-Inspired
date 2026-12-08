"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { crumbsFor } from "@/lib/page-titles";
import { parseStorePath, storeBasePath } from "@/lib/store-routes";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** A full finger target on a phone. */
const PHONE_TARGET = "max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center";

export function DashboardBreadcrumb() {
  const pathname = usePathname();

  // Only meaningful under `/s/[storeId]/…`; crumbs are relative to that store.
  const parsed = parseStorePath(pathname);
  if (!parsed) return null;

  const basePath = storeBasePath(parsed.storeId);
  const crumbs = crumbsFor(parsed.rest).map((crumb, index, all) => ({ href: basePath + crumb.rest, label: crumb.label, link: crumb.link, isLast: index === all.length - 1 }));
  if (crumbs.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {/* On a phone the bar has room for one line: two levels down, Home is left to the menu. */}
        <BreadcrumbItem className={crumbs.length > 1 ? "max-md:hidden" : undefined}>
          {/* BreadcrumbLink uses useRender — render prop is supported */}
          <BreadcrumbLink className={PHONE_TARGET} render={<Link href={basePath} />}>Home</BreadcrumbLink>
        </BreadcrumbItem>
        {crumbs.map((c, index) => (
          <span key={c.href} className="flex items-center gap-1.5">
            <BreadcrumbSeparator className={index === 0 && crumbs.length > 1 ? "max-md:hidden" : undefined} />
            <BreadcrumbItem>
              {c.isLast || !c.link ? (
                <BreadcrumbPage>{c.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink className={PHONE_TARGET} render={<Link href={c.href} />}>{c.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </span>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
