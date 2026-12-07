import assert from "node:assert/strict";
import { test } from "node:test";
import { FIX_ISSUE_PAGES, fixGuidesForFormat, relatedFixGuides } from "./fixGuides.ts";
import { FORMAT_SEO_PAGES } from "./formats.ts";
import { HOME_CATEGORIES } from "./homeCategories.ts";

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
