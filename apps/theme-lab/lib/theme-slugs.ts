/** The theme slugs the lab offers. Kept apart from the loaders (lib/themes.ts) so the shell's browser code never bundles a theme. A check keeps both equal. */
export const LAB_THEME_SLUGS = ["stiletto", "milli", "rang", "noor"] as const;
export type LabThemeSlug = (typeof LAB_THEME_SLUGS)[number];
