import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE_CONTENT_SCHEMAS, SITE_SECTION_KEYS, SITE_SECTION_META } from "../lib/contracts";
import {
  SECTION_FORMS,
  blankRow,
  blankValue,
  contentChanged,
  describePath,
  fieldId,
  focusIdFor,
  getAt,
  groupSections,
  imageProblem,
  issueCounts,
  issueLang,
  issuesByPath,
  issuesUnder,
  moveRow,
  readOnlyNote,
  removeRow,
  rowSummary,
  sectionListParser,
  sectionViewParser,
  setAt,
  type FieldSpec,
} from "../lib/site-content";
import { visibleNavGroups } from "../components/dashboard/nav-config";

// Sprint 15 phase 3: the pure parts of the Site content pages: the forms, the row helpers and the problem mapping.

const flat = (fields: readonly FieldSpec[]): FieldSpec[] => fields.flatMap((field) => (field.kind === "list" && "fields" in field.of ? [field, ...flat(field.of.fields)] : [field]));

/** The content a section has when nothing is written: every field of its form blank. */
function blankContent(key: (typeof SITE_SECTION_KEYS)[number]): Record<string, unknown> {
  return Object.fromEntries(SECTION_FORMS[key].flatMap((group) => group.fields).map((field) => [field.name, blankValue(field)]));
}

test("every section has a form, and the form covers every field of its schema (nothing can only be edited as JSON)", () => {
  for (const key of SITE_SECTION_KEYS) {
    assert.ok(SECTION_FORMS[key].length > 0, key);
    const schemaDefaults = SITE_CONTENT_SCHEMAS[key].parse({}) as Record<string, unknown>;
    const formFields = SECTION_FORMS[key].flatMap((group) => group.fields.map((field) => field.name)).sort();
    assert.deepEqual(formFields, Object.keys(schemaDefaults).sort(), key);
  }
});

test("a blank form passes the section's own shape check, and so does a row added to any list", () => {
  for (const key of SITE_SECTION_KEYS) {
    const parsed = SITE_CONTENT_SCHEMAS[key].safeParse(blankContent(key));
    assert.ok(parsed.success, key + ": " + (parsed.success ? "" : JSON.stringify(parsed.error.issues)));
    for (const list of flat(SECTION_FORMS[key].flatMap((group) => group.fields)).filter((field) => field.kind === "list")) {
      const content = blankContent(key);
      // Put one blank row into every top-level list of this form.
      for (const top of SECTION_FORMS[key].flatMap((group) => group.fields)) if (top.kind === "list") content[top.name] = [blankRow(top, ["stiletto"])];
      const withRow = SITE_CONTENT_SCHEMAS[key].safeParse(content);
      assert.ok(withRow.success, key + "." + list.name + ": " + (withRow.success ? "" : JSON.stringify(withRow.error.issues)));
    }
  }
});

test("the list limits and text limits of the forms are the contract's (no form lets a longer text through than the server accepts)", () => {
  for (const key of SITE_SECTION_KEYS) {
    const content = blankContent(key);
    for (const spec of SECTION_FORMS[key].flatMap((group) => group.fields)) {
      if (spec.kind === "text") content[spec.name] = { en: "x".repeat(spec.max), ur: "y".repeat(spec.max) };
      if (spec.kind === "text") assert.ok(SITE_CONTENT_SCHEMAS[key].safeParse(content).success, key + "." + spec.name + " at its limit");
      if (spec.kind === "text") {
        content[spec.name] = { en: "x".repeat(spec.max + 1), ur: "" };
        assert.equal(SITE_CONTENT_SCHEMAS[key].safeParse(content).success, false, key + "." + spec.name + " one over");
        content[spec.name] = { en: "", ur: "" };
      }
    }
  }
});

test("the payment-wording rows say which text they replace, in the three sections that have them", () => {
  for (const [key, from, text] of [["steps", "descriptionFrom", "description"], ["features", "descriptionFrom", "description"], ["faq", "answerFrom", "answer"]] as const) {
    const list = SECTION_FORMS[key].flatMap((group) => group.fields).find((field) => field.kind === "list");
    assert.ok(list && list.kind === "list" && "fields" in list.of);
    const fields = (list as Extract<FieldSpec, { kind: "list" }>).of as { fields: FieldSpec[] };
    const select = fields.fields.find((field) => field.name === from);
    assert.ok(select && select.kind === "select");
    const words = fields.fields.find((field) => field.name === text);
    assert.ok(words && words.kind === "text" && words.disabledWhen?.sibling === from && words.disabledWhen.equals === "payments");
  }
});

test("only the integrations form has a status choice that can say Coming soon", () => {
  const withStatus = SITE_SECTION_KEYS.filter((key) => JSON.stringify(SECTION_FORMS[key]).includes("coming_soon"));
  assert.deepEqual(withStatus, ["integrations"]);
});

test("getAt and setAt read and write one place and leave the rest alone", () => {
  const content = { title: { en: "A", ur: "" }, items: [{ title: { en: "x", ur: "" } }, { title: { en: "y", ur: "" } }] };
  assert.equal(getAt(content, ["items", 1, "title", "en"]), "y");
  const next = setAt(content, ["items", "1", "title"], { en: "z", ur: "ز" }) as typeof content;
  assert.deepEqual(next.items[1]!.title, { en: "z", ur: "ز" });
  assert.deepEqual(content.items[1]!.title, { en: "y", ur: "" }, "the original is untouched");
  assert.equal(next.items[0], content.items[0], "an untouched row is the same object");
  assert.deepEqual(setAt({}, ["a", "b"], 1), { a: { b: 1 } });
});

test("rows move one step, never past the ends, and removing keeps the order", () => {
  assert.deepEqual(moveRow(["a", "b", "c"], 0, 1), ["b", "a", "c"]);
  assert.deepEqual(moveRow(["a", "b", "c"], 2, 1), ["a", "c", "b"]);
  assert.deepEqual(moveRow(["a", "b", "c"], 0, -1), ["a", "b", "c"]);
  assert.deepEqual(moveRow(["a", "b", "c"], 2, 3), ["a", "b", "c"]);
  assert.deepEqual(removeRow(["a", "b", "c"], 1), ["a", "c"]);
});

test("a new row for a theme list starts on a theme that is not in the list yet", () => {
  const themes = SECTION_FORMS.themes.flatMap((group) => group.fields).find((field) => field.kind === "list") as Extract<FieldSpec, { kind: "list" }>;
  assert.deepEqual(blankRow(themes, ["noor", "rang"]), { slug: "noor", image: null });
  assert.deepEqual(blankRow(SECTION_FORMS.hero.flatMap((g) => g.fields).find((f) => f.name === "trustPoints") as Extract<FieldSpec, { kind: "list" }>), { en: "", ur: "" });
});

test("a draft equal to what was loaded is not a change, whatever the key order", () => {
  assert.equal(contentChanged({ a: { en: "x", ur: "" }, b: [1] }, { b: [1], a: { ur: "", en: "x" } }), false);
  assert.equal(contentChanged({ a: { en: "x", ur: "" } }, { a: { en: "y", ur: "" } }), true);
});

test("problems are found by field, by row and by language, and the words name the field the way the page does", () => {
  const issues = [
    { path: "items.1.answer.en", message: "Required before publishing." },
    { path: "items.1.answer.ur", message: "bad" },
    { path: "items", message: "Add one." },
    { path: "title.en", message: "Required before publishing." },
  ];
  assert.deepEqual(Object.keys(issuesByPath(issues)).sort(), ["items", "items.1.answer.en", "items.1.answer.ur", "title.en"]);
  assert.equal(issuesUnder(issues, "items.1").length, 2);
  assert.equal(issuesUnder(issues, "items").length, 3);
  assert.deepEqual(issueCounts(issues), { en: 3, ur: 1 });
  assert.equal(issueLang("items.1.answer.ur"), "ur");
  assert.equal(issueLang("items.1.consent"), "en");
  assert.equal(describePath("faq", "items.1.answer.en"), "Questions > Question 2 > Answer (English)");
  assert.equal(describePath("faq", "title.en"), "Title (English)");
  assert.equal(describePath("highlights", "rows.0.bullets.2.en"), "Rows > Row 1 > Bullet points > Point 3 (English)");
  assert.equal(describePath("settings", "logo.alt.en"), "Logo > Alt text (English)");
  assert.equal(describePath("testimonials", "items.0.consent"), "Testimonials > Testimonial 1 > This person agreed to be quoted here");
  assert.equal(describePath("footer", "groups.1.links.0.href"), "Groups > Group 2 > Links > Link 1 > Address");
});

test("a problem takes the focus to the input that holds it", () => {
  assert.equal(fieldId("items.1.answer", "en"), "sc-items-1-answer-en");
  assert.equal(focusIdFor("items.1.answer.en"), "sc-items-1-answer-en");
  assert.equal(focusIdFor("items.1.answer.ur"), "sc-items-1-answer-ur");
  assert.equal(focusIdFor("logo.alt.en"), "sc-logo-alt-en");
  assert.equal(focusIdFor("items.0.consent"), "sc-items-0-consent");
  assert.equal(focusIdFor("items"), "sc-items");
});

test("a folded row is told apart by its first words", () => {
  const faq = SECTION_FORMS.faq.flatMap((g) => g.fields).find((f) => f.kind === "list") as Extract<FieldSpec, { kind: "list" }>;
  assert.equal(rowSummary({ question: { en: "How do I start?", ur: "" }, answer: { en: "", ur: "" } }, faq), "How do I start?");
  assert.equal(rowSummary({ question: { en: "", ur: "" } }, faq), "");
  assert.ok(rowSummary({ question: { en: "q".repeat(100), ur: "" } }, faq).endsWith("..."));
  const points = SECTION_FORMS.hero.flatMap((g) => g.fields).find((f) => f.name === "trustPoints") as Extract<FieldSpec, { kind: "list" }>;
  assert.equal(rowSummary({ en: "", ur: "اردو" }, points), "اردو");
});

test("the list page groups the sections in the server's order and leaves out an empty group", () => {
  const row = (key: string, group: string) => ({ key, group }) as never;
  const grouped = groupSections([row("hero", "Home page"), row("settings", "Site"), row("faq", "Home page")], ["Site", "Home page", "Pages", "Legal"]);
  assert.deepEqual(grouped.map((entry) => [entry.group, entry.sections.map((s) => s.key)]), [["Site", ["settings"]], ["Home page", ["hero", "faq"]]]);
});

test("what a level may do with a section is said in words", () => {
  assert.equal(readOnlyNote({ key: "faq", canWrite: true, canPublish: true }), null);
  assert.match(readOnlyNote({ key: "faq", canWrite: false, canPublish: false }) ?? "", /read/);
  assert.match(readOnlyNote({ key: "legal-terms", canWrite: true, canPublish: false }) ?? "", /Only an owner can publish/);
  assert.match(readOnlyNote({ key: "hero", canWrite: true, canPublish: false }) ?? "", /Publishing needs a higher level/);
});

test("a picture the server would refuse is stopped in the browser first", () => {
  assert.equal(imageProblem({ type: "image/png", size: 1000 }), null);
  assert.match(imageProblem({ type: "image/svg+xml", size: 1000 }) ?? "", /JPEG, PNG, WebP or GIF/);
  assert.match(imageProblem({ type: "image/png", size: 11 * 1024 * 1024 }) ?? "", /10 MB/);
  assert.match(imageProblem({ type: "image/png", size: 0 }) ?? "", /empty/);
});

test("the answers of the backend are checked for their shape before they are used", () => {
  assert.equal(sectionListParser.safeParse({ sections: [{ key: "hero", label: "Home hero", state: "published" }], groups: ["Site"] }).success, true);
  assert.equal(sectionListParser.safeParse({ sections: "x", groups: [] }).success, false);
  assert.equal(sectionListParser.safeParse(null).success, false);
  const view = { key: "hero", revision: 2, content: {}, versions: [], publishIssues: [] };
  assert.equal(sectionViewParser.safeParse(view).success, true);
  assert.equal(sectionViewParser.safeParse({ ...view, content: null }).success, false);
  assert.equal(sectionViewParser.safeParse({ ...view, versions: undefined }).success, false);
});

test("Site content is in the menu for every level that can read it, and hidden for one that cannot", () => {
  const hrefs = (capabilities: string[] | null) => visibleNavGroups(capabilities).flatMap((group) => group.items.map((item) => item.href));
  assert.ok(hrefs(["content.read"]).includes("/site-content"));
  assert.ok(!hrefs(["overview.read"]).includes("/site-content"));
  assert.ok(hrefs(null).includes("/site-content"));
  assert.equal(SITE_SECTION_META.hero.label, "Home hero");
});
