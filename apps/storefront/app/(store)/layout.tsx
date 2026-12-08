import React from "react";
import { StoreRoot } from "@/components/shared/store-root";
import { rootMetadata, rootViewport } from "@/lib/root-metadata";
import "../globals.css";

// Sprint 15 phase 3: the root layout of the sellers' stores (it was app/layout.tsx's second branch). It reads nothing from the request: a store is routed by the
// middleware (x-markaz-kind), and the marketing site has its own root layout.
export const metadata = rootMetadata;
export const viewport = rootViewport;

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <StoreRoot>{children}</StoreRoot>;
}
