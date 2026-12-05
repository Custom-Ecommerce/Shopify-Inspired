import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { LAB_COOKIE, parseLabSettings, serializeLabSettings } from "@/lib/settings";
import { LAB_THEME_SLUGS } from "@/lib/theme-slugs";
import { previewTarget } from "@/lib/preview-paths";

export const dynamic = "force-dynamic";

/**
 * Theme Lab: one theme full screen at its own address. /preview/<slug> (and /preview/<slug>/<store path>, for example /preview/stiletto/products)
 * chooses that theme for this browser (the lab settings cookie; mode, accent and data state are kept) and opens the store page full screen. The
 * theme's own links then work as on a real store. The floating toggle on every full-screen page changes theme, mode and accent.
 */
export async function GET(request: Request, context: { params: Promise<{ slug: string; path?: string[] }> }): Promise<Response> {
  const { slug, path = [] } = await context.params;
  const target = previewTarget(slug, path, new URL(request.url).search);
  if (target === null) {
    return new Response("The theme \"" + slug.replace(/[^a-z0-9-]/g, "") + "\" is not in the Theme Lab yet. Lab themes: " + LAB_THEME_SLUGS.join(", ") + ".", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const settings = { ...parseLabSettings((await cookies()).get(LAB_COOKIE)?.value), theme: slug };
  const response = NextResponse.redirect(new URL(target, request.url), 307);
  response.cookies.set(LAB_COOKIE, serializeLabSettings(settings), { path: "/", sameSite: "lax" });
  return response;
}
