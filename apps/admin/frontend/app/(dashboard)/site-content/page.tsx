import type { Metadata } from "next";
import { SectionsView } from "@/components/site-content/sections-view";

export const metadata: Metadata = { title: "Site content" };

export default function SiteContentPage() {
  return <SectionsView />;
}
