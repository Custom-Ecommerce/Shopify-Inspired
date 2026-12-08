import { FEATURE_ICONS, HIGHLIGHT_VISUALS, INTEGRATION_STATUSES, sameContent } from "@/lib/contracts";
import type { SiteSectionKey, SiteSectionState, SiteSectionSummary } from "@markaz/contracts";

/**
 * Sprint 15 phase 3: the pure parts of the Site content pages. The editor is driven by FIELD SPECS (one list per section), so every section gets a real form
 * (text boxes, rows you add, remove and move, a picture with alt text, a tick box) and nobody ever sees raw JSON. The specs only say how to SHOW a value: the
 * rules (lengths, plain text, https links, the publish checks) are the contract's, and the server enforces them. A test checks that every section's specs cover
 * every field of its schema.
 */

export type Lang = "en" | "ur";
export const LANGS: readonly Lang[] = ["en", "ur"];
export const LANG_LABEL: Record<Lang, string> = { en: "English", ur: "Urdu (optional)" };

export interface Option {
  value: string;
  label: string;
}

/** The text of a field that takes its words from the platform (the payment wording follows the real card switch), so it cannot be typed here. */
export interface DisabledWhen {
  /** The sibling field whose value decides. */
  sibling: string;
  equals: string;
  note: string;
}

interface Base {
  name: string;
  label: string;
  hint?: string;
}

export type FieldSpec =
  /** { en, ur } text. */
  | (Base & { kind: "text"; max: number; multiline?: boolean; rows?: number; placeholder?: string; disabledWhen?: DisabledWhen })
  /** A plain string (a name, an email, a date, a version). */
  | (Base & { kind: "line"; max: number; inputType?: "text" | "email" | "tel" | "date" | "url"; placeholder?: string })
  /** A path on the site or an https address. */
  | (Base & { kind: "link" })
  | (Base & { kind: "select"; options: readonly Option[] | "themes" })
  | (Base & { kind: "checkbox" })
  | (Base & { kind: "image" })
  /** Rows: of "text" ({ en, ur } values) or of fields (objects). */
  | (Base & { kind: "list"; itemLabel: string; max: number; of: { text: { max: number; multiline?: boolean } } | { fields: readonly FieldSpec[] } });

export interface FieldGroup {
  title: string;
  description?: string;
  fields: readonly FieldSpec[];
}

export const PAYMENT_SOURCE_OPTIONS: readonly Option[] = [
  { value: "text", label: "Write the text here" },
  { value: "payments", label: "Use the platform payment wording (it follows the real card switch)" },
];
const PAYMENTS_NOTE = "This text comes from the platform payment wording, so it follows the real card switch. Pick \"Write the text here\" to type your own.";

const ICON_LABEL: Record<string, string> = { message: "Message", banknote: "Banknote", truck: "Delivery truck", phone: "Phone", store: "Store", globe: "Globe", check: "Tick" };
const VISUAL_LABEL: Record<string, string> = { "cod-whatsapp": "Cash on delivery and WhatsApp", "order-flow": "Order flow", "mobile-store": "Store on a phone", none: "No picture" };
const STATUS_LABEL: Record<string, string> = { live: "Live", coming_soon: "Coming soon" };

const text = (name: string, label: string, max: number, extra: Partial<Extract<FieldSpec, { kind: "text" }>> = {}): FieldSpec => ({ kind: "text", name, label, max, ...extra });
const line = (name: string, label: string, max: number, extra: Partial<Extract<FieldSpec, { kind: "line" }>> = {}): FieldSpec => ({ kind: "line", name, label, max, ...extra });

const HEADING: FieldGroup = {
  title: "Heading",
  fields: [text("eyebrow", "Small label above the title", 40), text("title", "Title", 100), text("lead", "Intro", 240, { multiline: true })],
};

const legal = (what: string): readonly FieldGroup[] => [
  {
    title: "The document",
    description: "Owner only to publish. Every published version is kept, with who published it and when. Not published means the page on the site says it is not published yet.",
    fields: [
      text("title", "Title", 80),
      line("effectiveDate", "Effective date", 10, { inputType: "date", hint: "The date this " + what + " takes effect." }),
      line("version", "Version", 20, { placeholder: "1.0", hint: "Shown next to the date, for example 1.0." }),
      text("body", "Text of the " + what, 60000, { multiline: true, rows: 22, hint: "Plain text. A blank line starts a new paragraph; a line that starts with ## is a heading." }),
    ],
  },
];

/** How each section is edited. The keys are the contract's section keys. */
export const SECTION_FORMS: Readonly<Record<SiteSectionKey, readonly FieldGroup[]>> = {
  settings: [
    {
      title: "Brand",
      fields: [
        line("brandName", "Brand name", 60),
        text("tagline", "Tagline", 120),
        { kind: "image", name: "logo", label: "Logo", hint: "Upload a picture and describe it in the alt text. Without a logo the site shows the brand name." },
      ],
    },
    {
      title: "Contact",
      description: "A contact detail that is empty is not shown anywhere on the site.",
      fields: [
        line("supportEmail", "Support email", 120, { inputType: "email" }),
        line("whatsappNumber", "WhatsApp number", 20, { inputType: "tel", placeholder: "923001234567", hint: "Digits only, with the country code." }),
        text("supportHours", "Support hours", 120),
      ],
    },
    {
      title: "Social links",
      fields: [{ kind: "list", name: "social", label: "Links", itemLabel: "Link", max: 8, of: { fields: [line("label", "Name", 40, { placeholder: "Instagram" }), line("url", "Address", 500, { inputType: "url", placeholder: "https://" })] } }],
    },
  ],
  hero: [
    {
      title: "First screen",
      fields: [
        text("badgeStrong", "Badge, bold part", 40),
        text("badgeDetail", "Badge, rest", 60),
        text("headline", "Headline", 120, { multiline: true }),
        text("lead", "Intro", 240, { multiline: true }),
        text("primaryCta", "Main button", 30),
        text("secondaryCta", "Second button", 30),
        text("note", "Note under the buttons", 120),
        { kind: "list", name: "trustPoints", label: "Trust points", itemLabel: "Point", max: 4, of: { text: { max: 60 } } },
        { kind: "image", name: "screenshot", label: "Picture", hint: "A real screenshot, for example of your own demo store (a wide picture, about 1600 by 1000). Without one the site shows a simple drawing." },
      ],
    },
    {
      title: "Dashboard list",
      description: "The list under the feature rows of the home page.",
      fields: [
        text("dashboardTitle", "List title", 60),
        { kind: "list", name: "dashboardItems", label: "Rows", itemLabel: "Row", max: 10, of: { fields: [text("title", "Title", 60), text("detail", "Detail", 100)] } },
      ],
    },
    {
      title: "Closing call to action",
      fields: [text("closingTitle", "Title", 80), text("closingLead", "Intro", 200, { multiline: true }), text("closingCta", "Button", 30), text("closingNote", "Note", 120)],
    },
  ],
  highlights: [
    HEADING,
    {
      title: "Rows",
      description: "Up to six feature rows under the hero.",
      fields: [
        {
          kind: "list",
          name: "rows",
          label: "Rows",
          itemLabel: "Row",
          max: 6,
          of: {
            fields: [
              text("eyebrow", "Small label", 40),
              text("title", "Title", 100),
              text("description", "Description", 500, { multiline: true }),
              { kind: "list", name: "bullets", label: "Bullet points", itemLabel: "Point", max: 5, of: { text: { max: 160 } } },
              { kind: "select", name: "visual", label: "Picture", options: HIGHLIGHT_VISUALS.map((value) => ({ value, label: VISUAL_LABEL[value] ?? value })) },
            ],
          },
        },
      ],
    },
  ],
  steps: [
    HEADING,
    {
      title: "Steps",
      description: "Numbered in the order shown.",
      fields: [
        {
          kind: "list",
          name: "items",
          label: "Steps",
          itemLabel: "Step",
          max: 6,
          of: {
            fields: [
              text("title", "Title", 60),
              { kind: "select", name: "descriptionFrom", label: "Where the description comes from", options: PAYMENT_SOURCE_OPTIONS, hint: "Only one row of this section can use the platform payment wording." },
              text("description", "Description", 240, { multiline: true, disabledWhen: { sibling: "descriptionFrom", equals: "payments", note: PAYMENTS_NOTE } }),
            ],
          },
        },
      ],
    },
  ],
  features: [
    { title: "Search engines", fields: [text("metaDescription", "Page description", 200, { multiline: true, hint: "Shown in search results." })] },
    HEADING,
    {
      title: "Feature cards",
      fields: [
        {
          kind: "list",
          name: "items",
          label: "Cards",
          itemLabel: "Card",
          max: 12,
          of: {
            fields: [
              text("title", "Title", 60),
              { kind: "select", name: "descriptionFrom", label: "Where the description comes from", options: PAYMENT_SOURCE_OPTIONS, hint: "Only one row of this section can use the platform payment wording." },
              text("description", "Description", 300, { multiline: true, disabledWhen: { sibling: "descriptionFrom", equals: "payments", note: PAYMENTS_NOTE } }),
              text("detail", "Detail line", 100),
              { kind: "select", name: "icon", label: "Icon", options: FEATURE_ICONS.map((value) => ({ value, label: ICON_LABEL[value] ?? value })) },
            ],
          },
        },
      ],
    },
  ],
  faq: [
    HEADING,
    {
      title: "Questions",
      fields: [
        text("contactLabel", "Label of the contact link under the list", 40),
        {
          kind: "list",
          name: "items",
          label: "Questions",
          itemLabel: "Question",
          max: 20,
          of: {
            fields: [
              text("question", "Question", 140),
              { kind: "select", name: "answerFrom", label: "Where the answer comes from", options: PAYMENT_SOURCE_OPTIONS, hint: "Only one row of this section can use the platform payment wording." },
              text("answer", "Answer", 800, { multiline: true, rows: 5, disabledWhen: { sibling: "answerFrom", equals: "payments", note: PAYMENTS_NOTE } }),
            ],
          },
        },
      ],
    },
  ],
  support: [
    HEADING,
    {
      title: "Support block",
      description: "On the home page.",
      fields: [
        { kind: "list", name: "cards", label: "Cards", itemLabel: "Card", max: 4, of: { fields: [text("title", "Title", 60), text("description", "Description", 240, { multiline: true })] } },
        text("buttonLabel", "Button", 30),
      ],
    },
    {
      title: "Contact page",
      fields: [text("contactMetaDescription", "Page description", 200, { multiline: true, hint: "Shown in search results." }), text("contactTitle", "Title", 60), text("contactLead", "Intro", 240, { multiline: true })],
    },
  ],
  about: [
    {
      title: "About page",
      fields: [
        text("metaDescription", "Page description", 200, { multiline: true, hint: "Shown in search results." }),
        text("title", "Title", 60),
        text("lead", "Intro", 240, { multiline: true }),
        { kind: "list", name: "paragraphs", label: "Paragraphs", itemLabel: "Paragraph", max: 8, of: { text: { max: 600, multiline: true } } },
      ],
    },
  ],
  footer: [
    {
      title: "Link groups",
      description: "A link is a path on the site such as /pricing, or a full https:// address. Legal pages are managed under Legal.",
      fields: [
        {
          kind: "list",
          name: "groups",
          label: "Groups",
          itemLabel: "Group",
          max: 6,
          of: {
            fields: [
              text("title", "Group title", 40),
              { kind: "list", name: "links", label: "Links", itemLabel: "Link", max: 8, of: { fields: [text("label", "Label", 40), { kind: "link", name: "href", label: "Address" }] } },
            ],
          },
        },
      ],
    },
    { title: "Bottom line", fields: [text("rightsText", "Rights text", 80)] },
  ],
  testimonials: [
    HEADING,
    {
      title: "Testimonials",
      description: "Only real quotes from people who agreed to be shown. Each one needs the consent box ticked before the section can be published. The section is hidden while it is empty.",
      fields: [
        {
          kind: "list",
          name: "items",
          label: "Testimonials",
          itemLabel: "Testimonial",
          max: 12,
          of: {
            fields: [
              line("name", "Name", 60),
              text("role", "Role or store", 80),
              text("quote", "What they said", 400, { multiline: true }),
              { kind: "checkbox", name: "consent", label: "This person agreed to be quoted here" },
              { kind: "image", name: "photo", label: "Photo (optional)" },
            ],
          },
        },
      ],
    },
  ],
  integrations: [
    HEADING,
    {
      title: "Integrations",
      description: "The only place a \"Coming soon\" label can appear. The section is hidden while it is empty.",
      fields: [
        {
          kind: "list",
          name: "items",
          label: "Integrations",
          itemLabel: "Integration",
          max: 20,
          of: {
            fields: [
              line("name", "Name", 60),
              { kind: "select", name: "status", label: "Status", options: INTEGRATION_STATUSES.map((value) => ({ value, label: STATUS_LABEL[value] ?? value })) },
              text("note", "Note", 140),
            ],
          },
        },
      ],
    },
  ],
  themes: [
    {
      title: "Page text",
      fields: [text("metaDescription", "Page description", 200, { multiline: true, hint: "Shown in search results." }), text("pageTitle", "Page title", 100), text("pageLead", "Page intro", 240, { multiline: true }), text("exampleLabel", "Label on each picture", 30, { hint: "For example Example store." })],
    },
    { title: "Home page block", fields: [text("eyebrow", "Small label", 40), text("title", "Title", 100), text("lead", "Intro", 240, { multiline: true })] },
    {
      title: "Themes shown",
      description: "Pick the themes, in the order shown. A theme without a picture is shown by its name and description.",
      fields: [{ kind: "list", name: "items", label: "Themes", itemLabel: "Theme", max: 12, of: { fields: [{ kind: "select", name: "slug", label: "Theme", options: "themes" }, { kind: "image", name: "image", label: "Picture" }] } }],
    },
  ],
  "legal-privacy": legal("privacy policy"),
  "legal-terms": legal("terms of service"),
  "legal-refunds": legal("refund policy"),
  "legal-cookies": legal("cookie policy"),
};

// ------------------------------------------------------------------------------------------------------------------------------ values

export type Content = Record<string, unknown>;

/** A new empty value for a field. */
export function blankValue(spec: FieldSpec, themeSlugs: readonly string[] = []): unknown {
  switch (spec.kind) {
    case "text":
      return { en: "", ur: "" };
    case "line":
    case "link":
      return "";
    case "select": {
      if (spec.options === "themes") return themeSlugs[0] ?? "";
      return spec.options[0]?.value ?? "";
    }
    case "checkbox":
      return false;
    case "image":
      return null;
    case "list":
      return [];
  }
}

/** A new row for a list: {en, ur} for a list of text, an object with every field blank for a list of fields. */
export function blankRow(spec: Extract<FieldSpec, { kind: "list" }>, themeSlugs: readonly string[] = []): unknown {
  if ("text" in spec.of) return { en: "", ur: "" };
  return Object.fromEntries(spec.of.fields.map((field) => [field.name, blankValue(field, themeSlugs)]));
}

export function getAt(root: unknown, path: ReadonlyArray<string | number>): unknown {
  let node: unknown = root;
  for (const part of path) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[String(part)];
  }
  return node;
}

/** A copy of root with the value at path replaced (objects and arrays on the way are copied, nothing is changed in place). */
export function setAt<T>(root: T, path: ReadonlyArray<string | number>, value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = root.slice();
    copy[Number(head)] = setAt(copy[Number(head)], rest, value);
    return copy as unknown as T;
  }
  const base = (root !== null && typeof root === "object" ? root : {}) as Record<string, unknown>;
  return { ...base, [String(head)]: setAt(base[String(head)], rest, value) } as unknown as T;
}

/** The rows with one moved from index `from` to `to` (a move past either end changes nothing). */
export function moveRow<T>(rows: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= rows.length || to < 0 || to >= rows.length || from === to) return rows.slice();
  const copy = rows.slice();
  const [row] = copy.splice(from, 1);
  copy.splice(to, 0, row as T);
  return copy;
}

export function removeRow<T>(rows: readonly T[], index: number): T[] {
  return rows.filter((_, i) => i !== index);
}

export const contentChanged = (a: unknown, b: unknown): boolean => !sameContent(a, b);

// ------------------------------------------------------------------------------------------------------------------------------ problems

export interface FieldIssue {
  path: string;
  message: string;
}

/** The problems by field path, so each field finds its own. */
export function issuesByPath(issues: readonly FieldIssue[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) (out[issue.path] ??= []).push(issue.message);
  return out;
}

/** The problems that belong to a field or to anything inside it (a list row's problems show on the row). */
export function issuesUnder(issues: readonly FieldIssue[], path: string): FieldIssue[] {
  return issues.filter((issue) => issue.path === path || issue.path.startsWith(path + "."));
}

/** The language a problem is about: a path ending in .ur is Urdu text, anything else is English or language free. */
export function issueLang(path: string): Lang {
  return path.endsWith(".ur") ? "ur" : "en";
}

/** The id of a field's input, so a problem can take the focus. */
export function fieldId(path: string, lang: Lang | null = null): string {
  return "sc-" + path.replace(/[^A-Za-z0-9]+/g, "-") + (lang === null ? "" : "-" + lang);
}

/** "Questions > Question 2 > Answer (English)" for a path like items.1.answer.en: the words an operator can find on the page. */
export function describePath(key: SiteSectionKey, path: string): string {
  const words: string[] = [];
  let fields: readonly FieldSpec[] = SECTION_FORMS[key].flatMap((group) => group.fields);
  let spec: FieldSpec | undefined;
  let lang = "";
  for (const part of path.split(".")) {
    if (part === "en" || part === "ur") {
      lang = part === "en" ? "English" : "Urdu";
    } else if (/^\d+$/.test(part)) {
      if (spec?.kind === "list") words.push(spec.itemLabel + " " + (Number(part) + 1));
    } else if (spec?.kind === "image" && (part === "alt" || part === "url")) {
      words.push(part === "alt" ? "Alt text" : "Picture");
    } else {
      spec = fields.find((field) => field.name === part);
      words.push(spec?.label ?? part);
      if (spec?.kind === "list" && "fields" in spec.of) fields = spec.of.fields;
    }
  }
  return words.join(" > ") + (lang === "" ? "" : " (" + lang + ")");
}

// ------------------------------------------------------------------------------------------------------------------------------ the list page

export const STATE_VARIANT: Record<SiteSectionState, "neutral" | "warning" | "success"> = { not_set: "neutral", draft_changes: "warning", published: "success" };

export const STATE_HELP: Record<SiteSectionState, string> = {
  not_set: "Nothing written yet. The section is hidden on the site.",
  draft_changes: "There is a draft that is not live.",
  published: "Live on the site.",
};

export interface SectionGroupRows {
  group: string;
  sections: SiteSectionSummary[];
}

/** The sections by group, in the order the server sends the groups, and in the order of the list inside each group. */
export function groupSections(sections: readonly SiteSectionSummary[], groups: readonly string[]): SectionGroupRows[] {
  return groups.map((group) => ({ group, sections: sections.filter((section) => section.group === group) })).filter((entry) => entry.sections.length > 0);
}

/** The headline of the page for an operator who may only look. */
export function readOnlyNote(summary: Pick<SiteSectionSummary, "canWrite" | "canPublish" | "key">): string | null {
  if (!summary.canWrite) return "Your level can read this section but not change it.";
  if (!summary.canPublish) return summary.key.startsWith("legal-") ? "You can save drafts of this document. Only an owner can publish it." : "You can save drafts of this section. Publishing needs a higher level.";
  return null;
}

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** A message for a picture the browser can already tell the server will refuse, or null. */
export function imageProblem(file: { type: string; size: number }): string | null {
  if (!IMAGE_ACCEPT.split(",").includes(file.type)) return "Use a JPEG, PNG, WebP or GIF picture.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > IMAGE_MAX_BYTES) return "A picture can be at most 10 MB.";
  return null;
}

export const LEAVE_MESSAGE = "You have unsaved changes to this section. Leave without saving?";

// ------------------------------------------------------------------------------------------------------------------------------ what the backend answers

export interface SiteVersionRow {
  version: number;
  publishedAt: string | null;
  publishedBy: string | null;
  restoredFrom: number | null;
}

/** One section as the editor opens it. */
export interface SiteSectionView extends SiteSectionSummary {
  legal: boolean;
  previewPath: string;
  /** The draft, else the published copy, else an empty section. */
  content: Content;
  hasDraft: boolean;
  published: Content | null;
  /** What would block a publish of the saved draft right now. */
  publishIssues: FieldIssue[];
  versions: SiteVersionRow[];
  imageHosts: string[];
  themeChoices: Array<{ slug: string; label: string }>;
  legalPaths: Record<string, string>;
}

/** The answer to a publish, an unpublish or a restore: the section again, with what the write did. */
export interface SiteWriteResult extends SiteSectionView {
  changed?: boolean;
  /** False when the marketing site could not be told at once; it picks the change up within a minute anyway. */
  revalidated?: boolean;
}

export interface SiteSectionList {
  sections: SiteSectionSummary[];
  groups: string[];
}

export interface UploadedImage {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  bytes?: number;
}

export interface PreviewLink {
  url: string;
  expiresInSeconds: number;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Parsers shaped like the ones api/client.ts takes: a wrong shape is refused, never half used. */
export const sectionListParser = {
  safeParse(input: unknown): { success: true; data: SiteSectionList } | { success: false } {
    if (!isObject(input) || !Array.isArray(input.sections) || !Array.isArray(input.groups)) return { success: false };
    if (!input.sections.every((row) => isObject(row) && typeof row.key === "string" && typeof row.label === "string" && typeof row.state === "string")) return { success: false };
    return { success: true, data: input as unknown as SiteSectionList };
  },
};

export const sectionViewParser = {
  safeParse(input: unknown): { success: true; data: SiteWriteResult } | { success: false } {
    if (!isObject(input) || typeof input.key !== "string" || typeof input.revision !== "number" || !isObject(input.content) || !Array.isArray(input.versions) || !Array.isArray(input.publishIssues)) return { success: false };
    return { success: true, data: input as unknown as SiteWriteResult };
  },
};

export const uploadedImageParser = {
  safeParse(input: unknown): { success: true; data: UploadedImage } | { success: false } {
    if (!isObject(input) || typeof input.url !== "string" || typeof input.publicId !== "string") return { success: false };
    return { success: true, data: input as unknown as UploadedImage };
  },
};

export const previewLinkParser = {
  safeParse(input: unknown): { success: true; data: PreviewLink } | { success: false } {
    if (!isObject(input) || typeof input.url !== "string") return { success: false };
    return { success: true, data: { url: input.url, expiresInSeconds: typeof input.expiresInSeconds === "number" ? input.expiresInSeconds : 900 } };
  },
};

// ------------------------------------------------------------------------------------------------------------------------------ small helpers for the rows

export interface TextValue {
  en: string;
  ur: string;
}

export function isTextValue(value: unknown): value is TextValue {
  return typeof value === "object" && value !== null && typeof (value as TextValue).en === "string" && typeof (value as TextValue).ur === "string";
}

/** The first words a row has, to tell the rows apart when they are folded: the first text or line field that has anything in it. */
export function rowSummary(row: unknown, spec: Extract<FieldSpec, { kind: "list" }>): string {
  const pick = (value: unknown): string => {
    if (typeof value === "string") return value.trim();
    if (isTextValue(value)) return (value.en.trim() || value.ur.trim());
    return "";
  };
  const raw = "text" in spec.of ? pick(row) : (spec.of.fields.filter((field) => field.kind === "text" || field.kind === "line").map((field) => pick((row as Record<string, unknown> | null)?.[field.name])).find((words) => words !== "") ?? "");
  return raw.length > 60 ? raw.slice(0, 57) + "..." : raw;
}

/** How many problems are about each language, for the tabs. */
export function issueCounts(issues: readonly FieldIssue[]): Record<Lang, number> {
  const counts: Record<Lang, number> = { en: 0, ur: 0 };
  for (const issue of issues) counts[issueLang(issue.path)] += 1;
  return counts;
}

/** The id of the element a problem should focus: the input of a text (in its language), the field itself otherwise. */
export function focusIdFor(path: string): string {
  const match = path.match(/^(.*)\.(en|ur)$/);
  return match === null ? fieldId(path) : fieldId(match[1]!, match[2] as Lang);
}
