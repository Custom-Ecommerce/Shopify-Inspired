import "server-only";

import { after } from "next/server";
import { PREVIEW_CREDENTIAL_HEADER } from "@markaz/platform-kit/preview";
import { publicPlatformBannerResponseSchema, type PublicPlatformBanner } from "@markaz/contracts/platform-banner";
import { createStaleCache } from "@markaz/storefront-data/platform-banner-cache";
import { normalizeBaseUrl } from "@markaz/storefront-data/server";

/** S11-B9d1: how long one background read may take before it is given up (the page never waits for it). */
const READ_TIMEOUT_MS = 8000;

/** Reads the backend. Throws on any failure, so the copy that is there stays; null is the backend saying "no banner". */
async function readBanner(storeId: string, previewToken: string | null): Promise<PublicPlatformBanner | null> {
  const base = normalizeBaseUrl(process.env.SELLER_BACKEND_API_URL || "http://localhost:4001");
  const response = await fetch(base + "/api/storefront/v1/stores/" + encodeURIComponent(storeId) + "/platform-banner", {
    headers: { accept: "application/json", ...(previewToken === null ? {} : { [PREVIEW_CREDENTIAL_HEADER]: previewToken }) },
    cache: "no-store",
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error("platform banner: " + response.status);
  return publicPlatformBannerResponseSchema.parse(await response.json()).data;
}

/** A refresh after the answer has gone out. Outside a request (a script) it just runs. */
const inBackground = (work: () => Promise<void>): void => {
  try {
    after(work);
  } catch {
    void work();
  }
};

/** One copy per store, about a minute old at most (platform-banner-cache: a slow or failed read never delays the page or drops a cached banner). */
const cached = createStaleCache<PublicPlatformBanner>({ load: (storeId) => readBanner(storeId, null), inBackground });

/**
 * The banner this store may show now, or null. A seller's preview is read fresh and is never kept, with the same short wait.
 */
export async function loadPlatformBanner(storeId: string, previewToken: string | null): Promise<PublicPlatformBanner | null> {
  if (previewToken === null) return cached(storeId);
  return createStaleCache<PublicPlatformBanner>({ load: (id) => readBanner(id, previewToken), coldWaitMs: 1000, inBackground })(storeId);
}
