"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PageContainer } from "@/components/layout/PageContainer";
import { pageVariantFor } from "@/lib/page-layout";

/** Wraps every page of the store dashboard in the PageContainer of its route (lib/page-layout.ts). Mounted once, in s/[storeId]/layout.tsx. */
export function PageShell({ children }: { children: ReactNode }) {
  return <PageContainer variant={pageVariantFor(usePathname())}>{children}</PageContainer>;
}
