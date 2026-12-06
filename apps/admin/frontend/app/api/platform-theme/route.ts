import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { THEME_IDS, isThemeId } from "@markaz/design-tokens";
import { proxyToBackend } from "@/lib/proxy";
import { PLATFORM_THEME_TAG } from "@/lib/platform-theme";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** GET /api/platform-theme. The platform's default theme as the Appearance page shows it (needs a session). */
export async function GET(request: NextRequest): Promise<Response> {
  return proxyToBackend(request, "/api/admin/platform-theme");
}

/**
 * PUT /api/platform-theme. Saves the platform's default theme (owner level only; the backend decides). The id is checked against the whitelist here and again
 * by the backend. A saved change drops this console's cached copy of the theme at once, so the next page already shows it; other apps pick it up within a minute.
 */
export async function PUT(request: NextRequest): Promise<Response> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400, headers: NO_STORE });
  }
  const theme = (raw as { theme?: unknown } | null)?.theme;
  if (!isThemeId(theme)) {
    return NextResponse.json({ error: "Invalid request", issues: [{ path: "theme", message: "Choose one of: " + THEME_IDS.join(", ") }] }, { status: 422, headers: NO_STORE });
  }
  const response = await proxyToBackend(request, "/api/admin/platform-theme", { method: "PUT", body: JSON.stringify({ theme }) });
  if (response.ok) revalidateTag(PLATFORM_THEME_TAG);
  return response;
}
