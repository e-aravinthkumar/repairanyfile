import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { RECOVERY_SCENARIOS } from "@/data/recoveryScenarios";
import { TECH_GUIDES } from "@/data/techGuides";
import { ENGINE_VERSION, SUPPORT_EMAIL } from "@/config/site";
import { GITHUB_REPO_URL, SITE_URL } from "@/lib/structuredData";

export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    "# RepairAnyFile",
    "",
    `> Free, open-source (MIT) client-side file repair and diagnostic utility powered by Rust and WebAssembly (engine v${ENGINE_VERSION}). Runs 100% locally inside the user's browser—0 bytes are ever uploaded to any server.`,
    "",
    "## Key Facts",
    `- Website: ${SITE_URL}`,
    `- Source Code (MIT License): ${GITHUB_REPO_URL}`,
    `- Contact: ${SUPPORT_EMAIL}`,
    `- Supported Formats: ${FORMAT_SEO_PAGES.length}`,
    "- Privacy Guarantee: All parsing and repair runs in a local browser Web Worker via WebAssembly. Zero uploads, no account required, no file-size paywalls.",
    "- Honest Limitations: Container, header, marker, and index repair only. Cannot recover overwritten/zeroed bytes, missing compressed payloads without data, or DRM-encrypted files.",
    "",
    "## Trust & Documentation Pages",
    `- [Verify 0 Bytes Uploaded](${SITE_URL}/verify): How to verify zero outbound file requests in browser DevTools or offline.`,
    `- [Open-Source Benchmark](${SITE_URL}/benchmark): Reproducible Rust test results across all ${FORMAT_SEO_PAGES.length} formats, including honest Partial and Unrecoverable cases.`,
    `- [Engine Changelog](${SITE_URL}/changelog): Public release history and known limitations.`,
    `- [About & Maintainer](${SITE_URL}/about): Project background and MIT license info.`,
    `- [Privacy Policy](${SITE_URL}/privacy)`,
    `- [Terms of Use](${SITE_URL}/terms)`,
    "",
    `## Supported Formats (${FORMAT_SEO_PAGES.length})`,
    ...FORMAT_SEO_PAGES.map(
      (f) => `- [${f.name} Repair](${SITE_URL}/repair/${f.slug}): ${f.metaDescription}`,
    ),
    "",
    `## Error Fix Guides (${FIX_ISSUE_PAGES.length})`,
    ...FIX_ISSUE_PAGES.map(
      (g) => `- [${g.headline}](${SITE_URL}/fix/${g.slug}): ${g.metaDescription}`,
    ),
    "",
    `## Recovery Scenarios (${RECOVERY_SCENARIOS.length})`,
    ...RECOVERY_SCENARIOS.map(
      (r) => `- [${r.headline}](${SITE_URL}/recover/${r.slug}): ${r.metaDescription}`,
    ),
    "",
    `## Technical Guides (${TECH_GUIDES.length})`,
    ...TECH_GUIDES.map(
      (t) => `- [${t.title}](${SITE_URL}/guides/${t.slug}): ${t.metaDescription}`,
    ),
    "",
    "## Local Browser Diagnostic Tools",
    `- [All Local Tools](${SITE_URL}/tools)`,
    `- [File Structure Inspector](${SITE_URL}/inspect)`,
    `- [Magic-Byte File Identifier](${SITE_URL}/tools/file-identifier)`,
    `- [EXIF & Metadata Privacy Stripper](${SITE_URL}/tools/exif-privacy)`,
    `- [SHA-256 Hash Check](${SITE_URL}/tools/hash-check)`,
    `- [Hex Diff](${SITE_URL}/tools/hex-diff)`,
    `- [ZIP & Office Salvage](${SITE_URL}/tools/zip-salvage)`,
    `- [JSON, XML, CSV & SVG Validator](${SITE_URL}/tools/data-validator)`,
    `- [Zero-Byte & Corruption Scanner](${SITE_URL}/tools/corruption-scanner)`,
    `- [PDF Metadata Cleaner & Inspector](${SITE_URL}/tools/pdf-privacy)`,
    `- [Media Container & Atom Info](${SITE_URL}/tools/media-info)`,
    `- [SQLite Header & Page Health Checker](${SITE_URL}/tools/sqlite-inspector)`,
    `- [Two-File Byte & Hex Compare](${SITE_URL}/tools/file-compare)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
