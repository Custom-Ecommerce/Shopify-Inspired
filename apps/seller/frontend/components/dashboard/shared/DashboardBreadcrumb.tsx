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
        <BreadcrumbItem>
          {/* BreadcrumbLink uses useRender — render prop is supported */}
          <BreadcrumbLink render={<Link href={basePath} />}>Overview</BreadcrumbLink>
        </BreadcrumbItem>
        {crumbs.map((c) => (
          <span key={c.href} className="flex items-center gap-1.5">
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {c.isLast || !c.link ? (
                <BreadcrumbPage>{c.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link href={c.href} />}>{c.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </span>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
