import assert from "node:assert/strict";
import { test } from "node:test";
import { FIX_ISSUE_PAGES, fixGuidesForFormat, relatedFixGuides } from "./fixGuides.ts";
import { FORMAT_SEO_PAGES } from "./formats.ts";
import { HOME_CATEGORIES } from "./homeCategories.ts";
import { RECOVERY_SCENARIOS } from "./recoveryScenarios.ts";

const formatSlugs = new Set(FORMAT_SEO_PAGES.map((f) => f.slug));
const guideSlugs = new Set(FIX_ISSUE_PAGES.map((g) => g.slug));

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

test("home category groups list every format exactly once", () => {
  const listed = HOME_CATEGORIES.flatMap((c) => c.slugs);
  assert.equal(new Set(listed).size, listed.length, "a format is listed twice");
  assert.deepEqual([...listed].sort(), [...formatSlugs].sort());
});

test("fix guides reference real formats and guides", () => {
  assert.equal(guideSlugs.size, FIX_ISSUE_PAGES.length, "duplicate guide slug");
  for (const guide of FIX_ISSUE_PAGES) {
    assert.ok(formatSlugs.has(guide.formatSlug), `${guide.slug}: unknown formatSlug`);
    for (const slug of guide.alsoAppliesTo ?? []) {
      assert.ok(formatSlugs.has(slug), `${guide.slug}: unknown alsoAppliesTo ${slug}`);
    }
    for (const slug of guide.relatedGuides) {
      assert.ok(guideSlugs.has(slug), `${guide.slug}: unknown related guide ${slug}`);
      assert.notEqual(slug, guide.slug, `${guide.slug}: links to itself`);
    }
  }
});

test("fix guides carry substantial content", () => {
  for (const guide of FIX_ISSUE_PAGES) {
    assert.ok(guide.causes.length >= 3, `${guide.slug}: needs >= 3 causes`);
    assert.ok(guide.steps.length >= 3, `${guide.slug}: needs >= 3 steps`);
    assert.ok(guide.cannotRecover.length >= 2, `${guide.slug}: needs limits`);
    assert.ok(
      guide.faqs.length >= 3 && guide.faqs.length <= 4,
      `${guide.slug}: needs 3-4 FAQs`,
    );
    const words = wordCount(
      [
        guide.headline,
        guide.symptom,
        guide.intro,
        guide.howWeFixIt,
        ...guide.causes,
        ...guide.steps.flatMap((s) => [s.title, s.detail]),
        ...guide.cannotRecover,
        ...guide.faqs.flatMap((f) => [f.question, f.answer]),
      ].join(" "),
    );
    assert.ok(words >= 550, `${guide.slug}: only ${words} words of guide content`);
  }
});

test("every guide has related errors and is linked from at least one format page", () => {
  for (const guide of FIX_ISSUE_PAGES) {
    assert.ok(relatedFixGuides(guide).length >= 2, `${guide.slug}: too few related errors`);
    const linkedFrom = FORMAT_SEO_PAGES.filter((f) =>
      fixGuidesForFormat(f.slug).some((g) => g.slug === guide.slug),
    );
    assert.ok(linkedFrom.length >= 1, `${guide.slug}: not linked from any /repair page`);
  }
});

test("format pages use one title pattern and carry unique, format-specific copy", () => {
  const seen = new Map<string, string>();
  const claim = (text: string, owner: string) => {
    assert.ok(!seen.has(text), `${owner}: repeats text from ${seen.get(text)}: "${text.slice(0, 60)}"`);
    seen.set(text, owner);
  };
  for (const f of FORMAT_SEO_PAGES) {
    assert.match(
      f.metaTitle,
      /^Repair Corrupted .+ Files Free(?: \(No Upload\))? - RepairAnyFile$/,
      `${f.slug}: non-standard title`,
    );
    assert.ok(f.metaTitle.length <= 60, `${f.slug}: title > 60 chars (${f.metaTitle.length})`);
    assert.ok(f.faqs.length >= 3 && f.faqs.length <= 5, `${f.slug}: needs 3-5 FAQs`);
    assert.ok(f.errorMessages.length >= 3, `${f.slug}: needs >= 3 exact error messages`);
    assert.ok(f.repairs.length >= 3, `${f.slug}: needs a can-repair list`);
    assert.ok(f.cannotFix.length >= 2, `${f.slug}: needs a cannot-repair list`);
    assert.ok(wordCount(f.intro) >= 40, `${f.slug}: intro too short`);
    claim(f.metaTitle, f.slug);
    claim(f.metaDescription, f.slug);
    claim(f.intro, f.slug);
    claim(f.summary, f.slug);
    for (const faq of f.faqs) {
      claim(faq.question, f.slug);
      claim(faq.answer, f.slug);
    }
  }
});

test("recovery scenarios reference real formats and carry substantial unique content", () => {
  const seenSlugs = new Set<string>();
  const seenTitles = new Set<string>();
  for (const s of RECOVERY_SCENARIOS) {
    assert.ok(!seenSlugs.has(s.slug), `duplicate recovery scenario ${s.slug}`);
    seenSlugs.add(s.slug);
    assert.ok(!seenTitles.has(s.metaTitle), `duplicate title on ${s.slug}`);
    seenTitles.add(s.metaTitle);
    assert.ok(formatSlugs.has(s.primaryFormatSlug), `${s.slug}: unknown primary format`);
    for (const f of s.recommendedFormats) {
      assert.ok(formatSlugs.has(f), `${s.slug}: unknown recommended format ${f}`);
    }
    assert.ok(s.causes.length >= 3, `${s.slug}: needs >= 3 causes`);
    assert.ok(s.steps.length >= 3, `${s.slug}: needs >= 3 steps`);
    assert.ok(s.cannotRecover.length >= 2, `${s.slug}: needs >= 2 limits`);
    assert.ok(s.faqs.length >= 3 && s.faqs.length <= 4, `${s.slug}: needs 3-4 FAQs`);
    const words = wordCount(
      [
        s.headline,
        s.situation,
        s.intro,
        s.howWeFixIt,
        ...s.causes,
        ...s.steps.flatMap((st) => [st.title, st.detail]),
        ...s.cannotRecover,
        ...s.faqs.flatMap((faq) => [faq.question, faq.answer]),
      ].join(" "),
    );
    assert.ok(words >= 550, `${s.slug}: only ${words} words`);
  }
});

test("error guide titles focus on the error and share one suffix", () => {
  const titles = new Set<string>();
  for (const guide of FIX_ISSUE_PAGES) {
    assert.ok(guide.metaTitle.startsWith("Fix "), `${guide.slug}: title should start with "Fix "`);
    assert.ok(guide.metaTitle.endsWith(" - RepairAnyFile"), `${guide.slug}: bad title suffix`);
    assert.ok(!titles.has(guide.metaTitle), `${guide.slug}: duplicate title`);
    titles.add(guide.metaTitle);
  }
});
