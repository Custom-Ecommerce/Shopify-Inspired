import { Suspense } from "react";
import { OnlineStoreView } from "@/components/dashboard/online-store/OnlineStoreView";

/** S11-B9b: the storefront's theme, look and words. The settings it saves are the groups theme, themeConfig and content of the store. */
export default function OnlineStorePage() {
  return (
    <Suspense fallback={null}>
      <OnlineStoreView />
    </Suspense>
  );
}
