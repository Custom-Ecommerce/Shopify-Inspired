import React from "react";
import { StoreRoot } from "@/components/shared/store-root";
import { rootMetadata, rootViewport } from "@/lib/root-metadata";
import "../globals.css";

// Sprint 15 phase 3: the store-unavailable pages have their own root layout, with the same <html> and <body> they always had.
export const metadata = rootMetadata;
export const viewport = rootViewport;

export default function SystemLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreRoot>
      <div className="bg-gray-100 text-gray-900 antialiased min-h-screen flex flex-col">{children}</div>
    </StoreRoot>
  );
}
