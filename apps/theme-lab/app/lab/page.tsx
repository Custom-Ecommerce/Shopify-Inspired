import { cookies } from "next/headers";
import { THEME_ACCENT_PRESETS, THEME_FONT_FAMILIES, themeAppearanceOf } from "@markaz/contracts/theme-config";
import { LabShell } from "@/components/lab-shell";
import { labCatalogue } from "@/lib/adapter";
import { labPages } from "@/lib/lab-pages";
import { DATA_STATES, FRAME_WIDTHS, LAB_COOKIE, parseLabSettings } from "@/lib/settings";
import { LAB_THEMES } from "@/lib/themes";
import { LAB_DATA_SOURCE } from "../../lab.config";

export const dynamic = "force-dynamic";

/** The lab shell: the switches on the left, the chosen page in three frames on the right. */
export default async function LabPage() {
  const settings = parseLabSettings((await cookies()).get(LAB_COOKIE)?.value);
  const themes = Object.entries(LAB_THEMES).map(([slug, entry]) => {
    const appearance = themeAppearanceOf(slug);
    return { slug, label: entry.label, modes: [...appearance.modes], accents: appearance.accents.filter((accent) => accent !== "default") };
  });
  return (
    <LabShell
      initial={settings}
      themes={themes}
      pages={labPages(labCatalogue())}
      states={[...DATA_STATES]}
      widths={[...FRAME_WIDTHS]}
      fonts={[...THEME_FONT_FAMILIES]}
      allAccents={THEME_ACCENT_PRESETS.filter((accent) => accent !== "default")}
      dataSource={LAB_DATA_SOURCE}
    />
  );
}
