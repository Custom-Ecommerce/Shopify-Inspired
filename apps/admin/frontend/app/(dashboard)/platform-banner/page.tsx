import type { Metadata } from "next";
import { BannerView } from "@/components/platform-banner/banner-view";

export const metadata: Metadata = { title: "Platform banner" };

export default function PlatformBannerPage() {
  return <BannerView />;
}
