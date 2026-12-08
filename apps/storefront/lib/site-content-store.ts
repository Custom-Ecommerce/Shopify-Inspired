/**
 * Sprint 15 phase 3: the persisted "last good" copy of the site content (step 3 of the chain in lib/site-content-chain.ts). One small JSON file, written after
 * every good read and read back when the content service does not answer. Pure node:fs, no "server-only", so a test can use a temporary folder.
 *
 * It is written atomically (a temporary file, then a rename), skipped when nothing changed, and every failure is swallowed: a disk that cannot be written never
 * breaks a page. On a host whose disk is thrown away between runs the file simply is not there and the chain goes on to the bundled seed.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PublicSiteContent } from "@markaz/contracts/site-content";

export const LAST_GOOD_FILE = "site-content.json";
/** A copy bigger than this is not read back (a corrupt or hostile file). */
const MAX_BYTES = 4 * 1024 * 1024;

/** SITE_CONTENT_CACHE_DIR, or a folder in the system temp directory. */
export function defaultCacheDir(env: Record<string, string | undefined> = process.env): string {
  const configured = env.SITE_CONTENT_CACHE_DIR;
  return configured !== undefined && configured.trim() !== "" ? configured.trim() : join(tmpdir(), "markazify-site-content");
}

export interface LastGoodStore {
  read(): Promise<unknown | null>;
  write(content: PublicSiteContent): Promise<void>;
}

export function createLastGoodStore(dir: string): LastGoodStore {
  const file = join(dir, LAST_GOOD_FILE);
  let lastHash = "";
  return {
    async read() {
      try {
        const text = await readFile(file, "utf8");
        if (text.length > MAX_BYTES) return null;
        const parsed = JSON.parse(text) as { data?: unknown };
        return typeof parsed === "object" && parsed !== null && "data" in parsed ? parsed.data : null;
      } catch {
        return null;
      }
    },
    async write(content) {
      try {
        const text = JSON.stringify({ savedAt: new Date().toISOString(), data: { sections: content.sections, publishedAt: content.publishedAt } });
        const hash = createHash("sha256").update(JSON.stringify(content.sections)).digest("hex");
        if (hash === lastHash) return;
        await mkdir(dir, { recursive: true });
        const temporary = file + "." + process.pid + ".tmp";
        await writeFile(temporary, text, "utf8");
        await rename(temporary, file);
        lastHash = hash;
      } catch {
        /* the copy is a safety net: a failed write is not a failed page */
      }
    },
  };
}
