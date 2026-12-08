#!/usr/bin/env node
/**
 * Post-build SEO check for the static export (run with `npm run check:seo`
 * after `npm run build`). It reads the raw HTML in ./out — exactly what a
 * crawler gets without running JavaScript — and fails when:
 *
 * - an indexable page lacks exactly one https://repairanyfile.com canonical
 *   (no http://, no www, no trailing slash except the home page),
 * - og:url differs from the canonical,
 * - the <title>, meta description, or <h1> is missing from the raw HTML,
 * - two pages share a title or meta description,
 * - a FAQPage JSON-LD question is not also visible in the page HTML,
 * - sitemap.xml lists a URL that is not some page's canonical (or misses one).
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const ORIGIN = "https://repairanyfile.com";
const NON_INDEXABLE = new Set(["404.html", "_not-found.html"]);

function decode(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function attr(html, re) {
  const match = html.match(re);
  return match ? decode(match[1]) : null;
}

async function listHtml(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => path.join(e.parentPath ?? e.path, e.name));
}

function visibleText(html) {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/<!-- -->/g, ""),
  ).replace(/\s+/g, " ");
}

async function main() {
  const errors = [];
  const titles = new Map();
  const descriptions = new Map();
  const canonicals = new Set();
  const files = await listHtml(OUT_DIR);

  for (const file of files) {
    const rel = path.relative(OUT_DIR, file);
    if (NON_INDEXABLE.has(rel)) continue;
    const html = await readFile(file, "utf8");
    const fail = (msg) => errors.push(`${rel}: ${msg}`);

    const canonicalTags = html.match(/<link rel="canonical"[^>]*>/g) ?? [];
    if (canonicalTags.length !== 1) fail(`expected 1 canonical, found ${canonicalTags.length}`);
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
    const ogUrl = attr(html, /<meta property="og:url" content="([^"]+)"/);
    if (!canonical) {
      fail("missing canonical");
    } else {
      if (!canonical.startsWith(ORIGIN)) fail(`canonical not on ${ORIGIN}: ${canonical}`);
      if (canonical !== ORIGIN && canonical.endsWith("/")) fail(`canonical has trailing slash: ${canonical}`);
      if (canonicals.has(canonical)) fail(`duplicate canonical ${canonical}`);
      canonicals.add(canonical);
    }
    if (ogUrl !== canonical) fail(`og:url (${ogUrl}) != canonical (${canonical})`);

    const title = attr(html, /<title>([^<]*)<\/title>/);
    const description = attr(html, /<meta name="description" content="([^"]*)"/);
    if (!title) fail("missing <title>");
    else if (!title.endsWith(" - RepairAnyFile")) fail(`title does not end with " - RepairAnyFile": ${title}`);
    if (!description) fail("missing meta description");
    if (!/<h1[\s>]/.test(html)) fail("missing <h1> in raw HTML");
    for (const [map, value, label] of [
      [titles, title, "title"],
      [descriptions, description, "description"],
    ]) {
      if (!value) continue;
      if (map.has(value)) fail(`same ${label} as ${map.get(value)}`);
      else map.set(value, rel);
    }

    const text = visibleText(html);
    for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(block[1]);
      const nodes = data["@graph"] ?? [data];
      for (const node of nodes) {
        if (node["@type"] !== "FAQPage") continue;
        for (const q of node.mainEntity) {
          if (!text.includes(q.name)) fail(`FAQ question not visible in HTML: ${q.name}`);
        }
      }
    }
  }

  const sitemap = await readFile(path.join(OUT_DIR, "sitemap.xml"), "utf8");
  const locs = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  for (const loc of locs) {
    if (!canonicals.has(loc)) errors.push(`sitemap.xml: ${loc} is not any page's canonical`);
  }
  for (const canonical of canonicals) {
    if (!locs.has(canonical)) errors.push(`sitemap.xml: missing ${canonical}`);
  }

  if (errors.length > 0) {
    console.error(`check-seo-html: ${errors.length} problem(s)\n  ${errors.join("\n  ")}`);
    process.exit(1);
  }
  console.log(
    `check-seo-html: ${canonicals.size} indexable pages OK (canonical, og:url, title, description, h1, FAQ, sitemap)`,
  );
}

main().catch((error) => {
  console.error(`check-seo-html: ${error.message}`);
  process.exit(1);
});
