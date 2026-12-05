import { NextResponse } from "next/server";
import { themeAppearanceOf } from "@markaz/contracts/theme-config";
import { labCatalogue } from "@/lib/adapter";
import { labPages } from "@/lib/lab-pages";
import { LAB_THEME_SLUGS } from "@/lib/theme-slugs";

export const dynamic = "force-dynamic";

/** GET /lab/manifest: the themes (with their modes) and the pages, for the screenshot script. Local data only. */
export function GET(): Response {
  const themes = LAB_THEME_SLUGS.map((slug) => ({ slug, modes: [...themeAppearanceOf(slug).modes] }));
  return NextResponse.json({ themes, pages: labPages(labCatalogue()) });
}
