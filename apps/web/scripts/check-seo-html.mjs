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
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const ORIGIN = "https://repairanyfile.com";
const NON_INDEXABLE = new Set(["404.html", "_not-found.html"]);

function routeExists(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean || clean === "/") return true;
  if (clean.startsWith("/_next/") || clean.startsWith("/wasm/")) return true;
  const rel = clean.replace(/^\/+/, "");
  return (
    existsSync(path.join(OUT_DIR, rel)) ||
    existsSync(path.join(OUT_DIR, `${rel}.html`)) ||
    existsSync(path.join(OUT_DIR, rel, "index.html"))
  );
}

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
    else {
      if (!title.endsWith(" - RepairAnyFile")) fail(`title does not end with " - RepairAnyFile": ${title}`);
      if (title.length > 60) fail(`title > 60 chars (${title.length}): ${title}`);
      if (title.length < 25) fail(`title < 25 chars (${title.length}): ${title}`);
    }
    if (!description) fail("missing meta description");
    else {
      if (description.length < 70) fail(`description < 70 chars (${description.length}): ${description}`);
      if (description.length > 160) fail(`description > 160 chars (${description.length}): ${description}`);
    }

    const headings = [...html.matchAll(/<(h[1-6])\b[^>]*>/gi)].map((m) => Number(m[1][1]));
    const h1Count = headings.filter((n) => n === 1).length;
    if (h1Count !== 1) fail(`expected 1 <h1> in raw HTML, found ${h1Count}`);
    for (let i = 1; i < headings.length; i++) {
      if (headings[i] > headings[i - 1] + 1) {
        fail(`heading skip h${headings[i - 1]} -> h${headings[i]}`);
        break;
      }
    }

    for (const prop of ["og:title", "og:description", "og:image", "og:type"]) {
      if (!new RegExp(`<meta property="${prop}" content="[^"]+"`, "i").test(html)) {
        fail(`missing ${prop}`);
      }
    }
    const ogImage = attr(html, /<meta property="og:image" content="([^"]+)"/i);
    if (ogImage && !routeExists(ogImage.replace(ORIGIN, ""))) {
      fail(`og:image not found in out/: ${ogImage}`);
    }
    for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      if (!new RegExp(`<meta name="${name}" content="[^"]+"`, "i").test(html)) {
        fail(`missing ${name}`);
      }
    }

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

    for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/gi)) {
      if (!routeExists(m[1])) fail(`broken internal link: ${m[1]}`);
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
    `check-seo-html: ${canonicals.size} indexable pages OK (canonical, og, twitter, title/desc length, headings, FAQ, links, sitemap)`,
  );
}

main().catch((error) => {
  console.error(`check-seo-html: ${error.message}`);
  process.exit(1);
});
