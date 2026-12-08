import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { FONT_IDS, isFontId } from "@markaz/design-tokens";
import { proxyToBackend } from "@/lib/proxy";
import { PLATFORM_THEME_TAG } from "@/lib/platform-theme";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** GET /api/platform-font. The platform's default font pairing as the Platform theme page shows it (needs a session). */
export async function GET(request: NextRequest): Promise<Response> {
  return proxyToBackend(request, "/api/admin/platform-font");
}

/**
 * PUT /api/platform-font. Saves the platform's default font pairing (owner level only; the backend decides). The id is checked against the whitelist here and
 * again by the backend. A saved change drops this console's cached copy at once; other apps pick it up within a minute.
 */
export async function PUT(request: NextRequest): Promise<Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400, headers: NO_STORE });
  }
  const font = (raw as { font?: unknown } | null)?.font;
  if (!isFontId(font)) {
    return NextResponse.json({ error: "Invalid request", issues: [{ path: "font", message: "Choose one of: " + FONT_IDS.join(", ") }] }, { status: 422, headers: NO_STORE });
  }
  const response = await proxyToBackend(request, "/api/admin/platform-font", { method: "PUT", body: JSON.stringify({ font }) });
  // The theme and the pairing come from the same cached read.
  if (response.ok) revalidateTag(PLATFORM_THEME_TAG);
  return response;
}
