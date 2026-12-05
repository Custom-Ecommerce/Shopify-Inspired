import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { assetType } from "@/lib/preview-paths";

export const dynamic = "force-dynamic";

/**
 * Theme Lab: the few files a live theme needs (Stiletto's placeholder) at the SAME path the storefront serves them (/theme-assets/<slug>/...), read from
 * the storefront's public folder. The lab's own demo pictures and films are in apps/theme-lab/public/theme-assets (S11-B9d2) and are served before this route.
 * Local read only;
 * a path that is not plain names, leaves the folder, or has a type not in the list, is a 404.
 */
const ROOT = resolve(process.cwd(), "..", "storefront", "public", "theme-assets");

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await context.params;
  const type = Array.isArray(path) ? assetType(path) : null;
  if (type === null) return new Response("Not found", { status: 404 });
  const file = resolve(join(ROOT, ...path));
  if (!file.startsWith(ROOT + sep)) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(file);
    const headers = { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", "accept-ranges": "bytes" };
    // One byte range, as a video element asks for it. Anything else gets the whole file.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    if (range && start <= end) {
      return new Response(new Uint8Array(body.subarray(start, end + 1)), { status: 206, headers: { ...headers, "content-range": "bytes " + start + "-" + end + "/" + body.length } });
    }
    return new Response(new Uint8Array(body), { headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
