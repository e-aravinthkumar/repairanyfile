import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Cpu } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Changelog (WASM v0.3.0) - RepairAnyFile",
  description:
    "Public changelog, supported format repairs, and known limitations for the RepairAnyFile Rust/WebAssembly recovery engine.",
  path: "/changelog",
});

export default function ChangelogPage() {
  return (
    <>
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none"
      >
        <article className="mx-auto max-w-3xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to RepairAnyFile
          </Link>

          <div className="flex items-center gap-3">
            <Cpu className="h-7 w-7 text-emerald-600" aria-hidden="true" />
            <h1 className="text-3xl font-bold tracking-tight">
              Engine Changelog
            </h1>
          </div>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Real Damaged Files From the OPF Format-Corpus in the Benchmark (Jan 1, 2027)
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Current
              </span>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Three Real-World Cases:</strong> Added three small damaged files from the Open Preservation Foundation&rsquo;s CC0 format-corpus to the{" "}
                <Link href="/benchmark" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">open-source benchmark</Link>: a PDF missing one byte after its header (now repaired; strict parsers open the output), a macOS AppleDouble stub saved as <code className="font-mono text-xs">.pdf</code> (honestly unrecoverable), and an XML file with a stray second BOM.
              </li>
              <li>
                <strong>New &ldquo;Missed&rdquo; Outcome:</strong> The engine reports the stray-BOM XML file as valid even though XML parsers reject it. The benchmark now shows this as <strong>Missed</strong> instead of hiding it (<strong>34 cases: 25 Repaired, 4 Partial, 4 Unrecoverable, 1 Missed</strong>).
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Strict ID3v2 Validation, Clearer WebP Errors, Real-Report Benchmark Cases &amp; Verify Page Update (Dec 31, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Strict ID3v2 Header Validation:</strong> Added a shared <code className="font-mono text-xs">is_valid_id3v2_header</code> check covering major version, revision, allowed flags, synchsafe size bytes, and optional v2.4 footer. A fake <code className="font-mono text-xs">ID3</code> prefix or a tag size covering the entire file no longer hides the file—detection falls back to MPEG frame sync and repair scans from offset <code className="font-mono text-xs">0</code>.
              </li>
              <li>
                <strong>Clearer WebP Missing-Header Errors:</strong> Preserved the corrupted <code className="font-mono text-xs">RIFF</code> and <code className="font-mono text-xs">WEBP</code> marker issues on unrecoverable WebP results and only say &ldquo;after RIFF header&rdquo; when a valid <code className="font-mono text-xs">RIFF....WEBP</code> header exists.
              </li>
              <li>
                <strong>Encrypted &amp; Base64 Hints:</strong> Added plain-language notes when unrecoverable input has high byte entropy (looks encrypted or random) or when bytes look like Base64 text instead of audio data.
              </li>
              <li>
                <strong>Real-Report Benchmark Cases:</strong> Added two honest-fail cases from real user reports (#21 and #22) to the{" "}
                <Link href="/benchmark" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">open-source benchmark</Link>{" "}
                and refreshed all outcomes from the latest run (<strong>31 cases: 24 Repaired, 4 Partial, 3 Unrecoverable</strong>).
              </li>
              <li>
                <strong>Verify Page Accuracy:</strong> Updated{" "}
                <Link href="/verify" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">/verify</Link>{" "}
                to explain the opt-in GitHub report button, clarify Cloudflare Web Analytics sends anonymous page-view beacons only, and accurately describe the per-page hashed <code className="font-mono text-xs">&lt;meta&gt;</code> CSP versus the broader HTTP header fallback.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Workbench Alignment, SponsorDialog Redesign, Font Preloading &amp; Legibility (Dec 27, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Design-System Alignment:</strong> Aligned routes, interactive components, and tools from legacy <code className="font-mono text-xs">slate-*</code>, <code className="font-mono text-xs">rounded-xl</code>/<code className="font-mono text-xs">rounded-2xl</code>, and <code className="font-mono text-xs">rounded-lg</code> classes to the <code className="font-mono text-xs">zinc-*</code>, <code className="font-mono text-xs">dark:bg-[#111113]</code>, and <code className="font-mono text-xs">rounded-md</code> workbench palette in <code className="font-mono text-xs">DESIGN.md</code>, while keeping the 3 always-dark <code className="font-mono text-xs">bg-slate-950</code> hex/terminal panels and the intentional thick <code className="font-mono text-xs">border-t-4</code> / <code className="font-mono text-xs">border-l-4</code> accent bars. Fixed the <code className="font-mono text-xs">apps/web/src/app/icon.svg</code> path reference in <code className="font-mono text-xs">DESIGN.md</code>.
              </li>
              <li>
                <strong>Sponsorship Redesign (<code className="font-mono text-xs">SponsorDialog</code>):</strong> Renamed <code className="font-mono text-xs">DonationModal</code> &rarr; <code className="font-mono text-xs">SponsorDialog</code> and <code className="font-mono text-xs">donations.ts</code> &rarr; <code className="font-mono text-xs">sponsorship.ts</code>, and redesigned the dialog, header <code className="font-mono text-xs">Sponsor</code> button, and post-repair inline banner to match the workbench style (<code className="font-mono text-xs">HeartHandshake</code>, <code className="font-mono text-xs">press-card</code> primary CTA, region badges <code className="font-mono text-xs">INTL</code> / <code className="font-mono text-xs">OSS</code> / <code className="font-mono text-xs">UPI &middot; IN</code>, and a 3-column summary strip after repairs). Updated <code className="font-mono text-xs">/verify</code> and <code className="font-mono text-xs">/terms</code> copy to match.
              </li>
              <li>
                <strong>Font Preloading &amp; Bundle Cleanup:</strong> Migrated self-hosted <code className="font-mono text-xs">IBM Plex Sans</code> and <code className="font-mono text-xs">IBM Plex Mono</code> in <code className="font-mono text-xs">layout.tsx</code> from <code className="font-mono text-xs">@fontsource</code> CSS imports to <code className="font-mono text-xs">next/font/local</code> for automatic preloading and metric-adjusted fallback metrics, and uninstalled unused <code className="font-mono text-xs">@fontsource/jetbrains-mono</code> and <code className="font-mono text-xs">@fontsource/plus-jakarta-sans</code>.
              </li>
              <li>
                <strong>Mobile Legibility &amp; Dead Code Cleanup:</strong> Bumped <code className="font-mono text-xs">10px</code>/<code className="font-mono text-xs">11px</code> labels, badges, and helper text to <code className="font-mono text-xs">text-xs</code> (<code className="font-mono text-xs">12px</code>) across 18 files (preserving <code className="font-mono text-xs">&lt;kbd&gt;</code> chips, SVG <code className="font-mono text-xs">&lt;text&gt;</code>, and the dense hex comparison table) and removed unused <code className="font-mono text-xs">MobileNav.tsx</code>.
              </li>
              <li>
                <strong>Project Context for Tooling:</strong> Added <code className="font-mono text-xs">PRODUCT.md</code>, <code className="font-mono text-xs">.impeccable/config.json</code>, and workspace-tracked <code className="font-mono text-xs">.agents/skills/impeccable/</code>.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Strict Validation, Security &amp; Privacy Hardening, Mended Page Mark &amp; Tool Polish (Dec 24–26, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Strict Format Validation &amp; Partial Recovery (PR #9, PR #10):</strong> Tightened structural validation for PNG pixel streams, JPEG scans, MP3 sync (requiring 3 consecutive matching frames), video DRM flags and sample tables, ZIP/OOXML/EPUB, PDF, SQLite, CSV, JSON, and XML/SVG; added cross-format negative regression tests through <code className="font-mono text-xs">dispatch_repair</code>; reported truncated PNG and HEIC files as <em>Partially Repaired</em>; refreshed the homepage layout and fixed footer alignment.
              </li>
              <li>
                <strong>WASM Crash, DoS &amp; Overflow Hardening (PR #14, PR #17):</strong> Hardened Rust crash, integer-overflow, and <code className="font-mono text-xs">wasm32</code> bounds paths, DoS guards, format detection, and Web Worker reliability across parsers.
              </li>
              <li>
                <strong>Web Security, Data Integrity &amp; Privacy Hardening (PR #15, PR #16):</strong> Hardened browser tool security, data integrity, and async race conditions; strengthened metadata detection, stripping, and PDF redaction accuracy.
              </li>
              <li>
                <strong>Browser Tool Edge Cases &amp; Regression Suite (PR #13, PR #18):</strong> Hardened edge-case handling across 5 browser tools, expanded WASM negative regressions, and polished tool UX.
              </li>
              <li>
                <strong>Brand Mark, Sponsorship &amp; Design Documentation (PR #11, PR #12):</strong> Replaced the logo with the <em>Mended Page</em> mark across the header, favicon, app icons, and Open Graph image; promoted Buy Me a Coffee as the primary sponsorship channel; added <code className="font-mono text-xs">DESIGN.md</code> to document the Precision Utility Workbench design system.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Reject Noise &amp; All-Zero Inputs, MP4 Copy, MSRV Pin &amp; Tighter CSP (Dec 23, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>No More False Success on Noise or Zeros:</strong> Added regression tests across all 28 formats for 4 KB all-zero and random inputs (plus 3,000-input seeded tests across 1 B–8 KB). Tightened structural checks in <code className="font-mono text-xs">GIF</code>, <code className="font-mono text-xs">WebP</code>, <code className="font-mono text-xs">BMP</code>, <code className="font-mono text-xs">ICO</code>, <code className="font-mono text-xs">CSV</code> (preserving Tamil/Chinese UTF-8 and decoding Latin-1 to UTF-8), <code className="font-mono text-xs">JSON</code> (validated with <code className="font-mono text-xs">serde_json</code>), <code className="font-mono text-xs">XML</code>, <code className="font-mono text-xs">SVG</code>, <code className="font-mono text-xs">SQLite</code>, and <code className="font-mono text-xs">AVI</code> so invalid inputs return <em>Unrecoverable</em> with original bytes instead of empty output or fabricated headers.
              </li>
              <li>
                <strong>Accurate MP4 <code className="font-mono text-xs">moov</code> Copy:</strong> Updated the MP4 format page FAQ, repair list, and limitations to match actual reference-video <code className="font-mono text-xs">moov</code> rebuild support without overpromising.
              </li>
              <li>
                <strong>Rust MSRV Pinned:</strong> Set <code className="font-mono text-xs">rust-version = &quot;1.89&quot;</code> in the workspace <code className="font-mono text-xs">Cargo.toml</code> (all workspace crates inherit it; 1.85 fails to build while 1.89+ passes).
              </li>
              <li>
                <strong>Tighter Content Security Policy:</strong> Removed unused Razorpay origins from <code className="font-mono text-xs">security-headers.mjs</code> (setting <code className="font-mono text-xs">frame-src &apos;none&apos;</code>) and updated <code className="font-mono text-xs">/verify</code> and <code className="font-mono text-xs">SupportButton</code> to reflect plain external donation links.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Desktop-Decoder &amp; QA Engine Fixes, Copy Polish &amp; A11y (Dec 22, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>PDF &amp; AI <code className="font-mono text-xs">xref</code> / <code className="font-mono text-xs">startxref</code> Rebuild:</strong> Fixed token-boundary detection so <code className="font-mono text-xs">stream</code> no longer falsely matches inside <code className="font-mono text-xs">endstream</code>, trimmed incomplete trailing <code className="font-mono text-xs">xref</code>/<code className="font-mono text-xs">trailer</code>/<code className="font-mono text-xs">startxref</code> fragments after the last complete <code className="font-mono text-xs">endobj</code>, preserved <code className="font-mono text-xs">/Info</code> references when present, and rebuilt valid cross-reference tables and trailers pointing to <code className="font-mono text-xs">xref</code>.
              </li>
              <li>
                <strong>XML &amp; SVG Mid-Tag Truncation Trimming:</strong> Incomplete trailing <code className="font-mono text-xs">&lt;...</code> fragments (such as cut-off closing tags like <code className="font-mono text-xs">&lt;/na</code> or partial attributes) are now cleanly trimmed before auto-closing open element tags.
              </li>
              <li>
                <strong>ZIP / DOCX / XLSX / PPTX / EPUB Truncated Entry Exclusion:</strong> Entries whose declared payload extends past EOF or stored entries failing CRC-32 verification are skipped and logged instead of written into the rebuilt Central Directory, keeping intact entries readable in strict archive tools.
              </li>
              <li>
                <strong>MP4 &amp; M4A <code className="font-mono text-xs">mdat</code> / <code className="font-mono text-xs">moov</code> Structural Fixes:</strong> Zeroed or oversized <code className="font-mono text-xs">mdat</code> boxes followed by a valid trailing <code className="font-mono text-xs">moov</code> atom now patch <code className="font-mono text-xs">mdat</code> to <code className="font-mono text-xs">moov_offset - mdat_offset</code> instead of swallowing <code className="font-mono text-xs">moov</code>. Hardened the streaming patch validator to walk box chains and treat legal size-<code className="font-mono text-xs">0</code> <code className="font-mono text-xs">mdat</code> with head <code className="font-mono text-xs">moov</code> as healthy.
              </li>
              <li>
                <strong>ICO, TIFF/DNG &amp; JPEG Accuracy Fixes:</strong> Validated ICO <code className="font-mono text-xs">bytes_in_res</code> against actual embedded PNG (<code className="font-mono text-xs">IEND</code>) and DIB payloads, checked TIFF/DNG <code className="font-mono text-xs">StripOffsets</code>/<code className="font-mono text-xs">TileOffsets</code> extents against EOF, and marked JPEGs truncated before <code className="font-mono text-xs">EOI</code> as <em>Partially Repaired</em> instead of <em>Repaired</em>.
              </li>
              <li>
                <strong>PDF Privacy Metadata Hardening:</strong> Updated <Link href="/tools/pdf-privacy" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">PDF Metadata Cleaner</Link> to blank all literal and hex <code className="font-mono text-xs">/Info</code> values globally and warn when XMP streams, <code className="font-mono text-xs">/ObjStm</code> compressed objects, or multiple <code className="font-mono text-xs">%%EOF</code> revisions are present.
              </li>
              <li>
                <strong>Copy, UX &amp; Accessibility Polish:</strong> Tailored M4A missing-<code className="font-mono text-xs">moov</code> copy to audio recordings, rendered inline <code className="font-mono text-xs">&lt;code&gt;</code> instead of literal backticks in summaries, logs, and the video fallback notice, hid the false &ldquo;Partially decoded&rdquo; banner for SVGs, fixed singular/plural fix counts, switched partial repairs to a warning toast, labeled EPUB archives as <code className="font-mono text-xs">EPUB/ZIP</code>, noted CSV BOM and mixed line endings, and overlaid real accessible <code className="font-mono text-xs">&lt;input type=&quot;file&quot;&gt;</code> elements on the Choose Files and reference buttons.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                MP3 VBR Rebuild, Large Video Streaming, Format Parity, A11y &amp; SEO Audit (Dec 21, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>MP3 Xing/Info VBR Header Rebuild:</strong> Validates and rebuilds stale <code className="font-mono text-xs">Xing</code>/<code className="font-mono text-xs">Info</code> frame counts, byte counts, and 100-entry seek TOCs after frame resync or truncation while keeping healthy CBR/VBR files byte-identical.
              </li>
              <li>
                <strong>Constant-Memory MP4, MOV &amp; M4A Streaming Patch:</strong> Added <code className="font-mono text-xs">mp4</code>, <code className="font-mono text-xs">mov</code>, and <code className="font-mono text-xs">m4a</code> to the streaming edge-patch path for files over 25 MB, patching mismatched 32-bit <code className="font-mono text-xs">mdat</code> sizes and 64-bit <code className="font-mono text-xs">largesize</code> boxes from head/tail slices and reporting missing <code className="font-mono text-xs">moov</code> atoms clearly.
              </li>
              <li>
                <strong>Cross-Layer Format Parity Fixes:</strong> Enabled the reference-file rebuild prompt and native browser <code className="font-mono text-xs">&lt;audio&gt;</code> decodability probe for <code className="font-mono text-xs">m4a</code>, and added <code className="font-mono text-xs">avi</code> (RIFF), <code className="font-mono text-xs">m4a</code>/<code className="font-mono text-xs">heic</code> (ISOBMFF boxes), and <code className="font-mono text-xs">epub</code> (ZIP headers) to the File Structure Inspector.
              </li>
              <li>
                <strong>ZIP64, BW64, PDF 1.5+, SQLite &amp; DNG Hardening:</strong> Added safe refusal for ZIP64 archives and Broadcast Wave 64-bit (<code className="font-mono text-xs">BW64</code>) files, preserved intact PDF 1.5+ <code className="font-mono text-xs">/XRef</code> and <code className="font-mono text-xs">/ObjStm</code> streams when fixing leading garbage, added SQLite WAL-mode warnings and B-tree page-type sampling, and checked TIFF/EP <code className="font-mono text-xs">DNGVersion</code> (<code className="font-mono text-xs">0xC612</code>) tags in IFD0.
              </li>
              <li>
                <strong>Accessibility &amp; Contrast Fixes:</strong> Darkened primary emerald CTA buttons from <code className="font-mono text-xs">emerald-600</code> to <code className="font-mono text-xs">emerald-700</code> to meet WCAG AA contrast, added an accessible <code className="font-mono text-xs">aria-label</code> to the <code className="font-mono text-xs">⌘K</code> search combobox input, and added <code className="font-mono text-xs">motion-reduce:animate-none</code> to loading spinners.
              </li>
              <li>
                <strong>SEO Audit, Guides &amp; Structured Data:</strong> Tightened 51 page titles to &le; 60 characters using live SERP phrasing, expanded the <code className="font-mono text-xs">/terms</code> description, expanded all 8 technical guides plus <code className="font-mono text-xs">/inspect</code>, <code className="font-mono text-xs">/about</code>, <code className="font-mono text-xs">/verify</code>, and all 7 <code className="font-mono text-xs">/tools*</code> pages with concise explainers, upgraded <code className="font-mono text-xs">/guides/[slug]</code> JSON-LD to <code className="font-mono text-xs">TechArticle</code>, and strengthened <code className="font-mono text-xs">check-seo-html.mjs</code> and <code className="font-mono text-xs">seoData.test.ts</code>.
              </li>
              <li>
                <strong>Core Safety &amp; DX Cleanups:</strong> Used <code className="font-mono text-xs">checked_add</code> and <code className="font-mono text-xs">u32::try_from</code> in <code className="font-mono text-xs">repair-core</code> RIFF helpers, tightened the service worker <code className="font-mono text-xs">cacheFirst</code> response guard, and added <code className="font-mono text-xs">&quot;type&quot;: &quot;module&quot;</code> to <code className="font-mono text-xs">apps/web/package.json</code>.
              </li>
              <li>
                <strong>5 New Local Browser Tools (12 Total):</strong> Added{" "}
                <Link href="/tools/corruption-scanner" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">Zero-Byte &amp; Corruption Scanner</Link>,{" "}
                <Link href="/tools/pdf-privacy" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">PDF Metadata Cleaner</Link>,{" "}
                <Link href="/tools/media-info" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">Media Container &amp; Atom Info</Link>,{" "}
                <Link href="/tools/sqlite-inspector" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">SQLite Inspector</Link>, and{" "}
                <Link href="/tools/file-compare" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">Two-File Byte &amp; Hex Compare</Link> — wired into <code className="font-mono text-xs">/tools</code>, <code className="font-mono text-xs">sitemap.xml</code>, <code className="font-mono text-xs">⌘K</code> search, <code className="font-mono text-xs">/llms.txt</code>, and related <code className="font-mono text-xs">/repair/*</code> pages.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Workbench UI Redesign, ⌘K Search, Offline PWA &amp; Wave 3 SEO (Dec 19, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Collapsible Workbench Sidebar &amp; Slim Header:</strong> Persistent left navigation rail (expanded by default on desktop, cleanly collapsible) with category counts (<code className="font-mono text-xs">Images 11</code>, <code className="font-mono text-xs">Video &amp; Audio 6</code>, <code className="font-mono text-xs">Docs &amp; Sheets 7</code>, <code className="font-mono text-xs">Archives &amp; Data 4</code>) and compact icon-only <code className="font-mono text-xs">Search</code> / <code className="font-mono text-xs">Support</code> controls on mobile.
              </li>
              <li>
                <strong>Global <code className="font-mono text-xs">⌘K</code> Command Palette:</strong> Instant client-side search across all 96 local routes (28 formats, 41 error guides, 8 recovery scenarios, 6 browser tools, 8 tech guides, and 5 key pages) with keyboard navigation and single-<code className="font-mono text-xs">Escape</code> close.
              </li>
              <li>
                <strong>Local Recent, Favorites &amp; Inspection Tags:</strong> Added browser-local <code className="font-mono text-xs">localStorage</code> workspace memory, <code className="font-mono text-xs">Save</code> pin buttons, and a 3-cell <em>Inspection Tag</em> (<code className="font-mono text-xs">Engine</code>, <code className="font-mono text-xs">Suite Updated</code>, <code className="font-mono text-xs">Execution</code>) linking to the DevTools proof, across all format, fix, and tool pages.
              </li>
              <li>
                <strong>2-Column Hero, Provenance Card &amp; Wave 3 CTR Polish:</strong> Moved the dropzone above the fold beside the hero, added Quick Actions &amp; Common Error pills, added an <em>Official RepairAnyFile Source</em> provenance card, updated <Link href="/fix/mp4-moov-atom-not-found" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">MP4 moov</Link> copy for reference-video rebuilds, linked <Link href="/fix/ffmpeg-moov-atom-not-found" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">FFmpeg moov</Link> from <code className="font-mono text-xs">/repair/mp4</code> &amp; <code className="font-mono text-xs">/repair/mov</code>, and sharpened JPEG, PNG &amp; CSV meta descriptions.
              </li>
              <li>
                <strong>Tactile Workbench Cards:</strong> Format, error-guide and category cards use 6px corners and hard offset shadows that press in on click; format cards and the how-it-works steps carry bordered icon tiles. The duplicate <em>Browse by file category</em> cards were removed (they only re-filtered the hub below), and format and fix pages gained a <code className="font-mono text-xs">Select file</code> button that jumps to the dropzone.
              </li>
              <li>
                <strong>Lighter Pages &amp; Media:</strong> The ⌘K search index now loads on demand from <code className="font-mono text-xs">/search-index.json</code> instead of being embedded in every page, the mobile sidebar renders only when opened, all 28 format covers are 960×540 progressive JPEGs (2.7 MB → 1.5 MB total), and the demo clips on MP4, MOV, AVI, WAV, MP3 and EPUB pages load only when scrolled into view (poster only with reduced motion).
              </li>
              <li>
                <strong>Code Formatting Fix:</strong> Inline code such as <code className="font-mono text-xs">moov</code>, <code className="font-mono text-xs">idx1</code> and <code className="font-mono text-xs">PK\x03\x04</code> now renders as code on every format, fix, recovery and guide page instead of showing raw backticks, and structured data and search results carry plain text.
              </li>
              <li>
                <strong>Install &amp; Use Offline (PWA):</strong> RepairAnyFile can be installed as an app. A service worker caches the app shell and the Rust/WASM engine so the home page repairs files with no connection, falls back to cached pages offline, and replaces its cache cleanly on each deploy. It only handles same-origin requests and never uploads anything.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                WASM v0.3.0 — 7 New Formats: AVI, M4A, EPUB, HEIC, PSD, DNG &amp; AI + SEO Sprint (Dec 19, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Expanded to 28 Formats:</strong> Added dedicated Rust/WASM recovery engines and guides for{" "}
                <Link href="/repair/avi" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">AVI</Link>{" "}
                (RIFF/<code className="font-mono text-xs">movi</code>/<code className="font-mono text-xs">idx1</code> rebuild with OpenDML <code className="font-mono text-xs">AVIX</code>/&gt;2 GB safety guard),{" "}
                <Link href="/repair/m4a" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">M4A</Link>{" "}
                (ISOBMFF <code className="font-mono text-xs">M4A </code>/<code className="font-mono text-xs">M4B </code> repair + inline <code className="font-mono text-xs">&lt;audio&gt;</code> preview),{" "}
                <Link href="/repair/epub" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">EPUB</Link>{" "}
                (ZIP EOCD rebuild + <code className="font-mono text-xs">mimetype</code> &amp; <code className="font-mono text-xs">META-INF/container.xml</code> checks), and{" "}
                <Link href="/repair/heic" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">HEIC</Link>{" "}
                (dedicated <code className="font-mono text-xs">ftyp</code>/<code className="font-mono text-xs">meta</code>/<code className="font-mono text-xs">iloc</code> parser, separate from MP4 <code className="font-mono text-xs">moov</code>). Also added Adobe formats:{" "}
                <Link href="/repair/psd" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">PSD</Link>{" "}
                (<code className="font-mono text-xs">8BPS</code> header &amp; section length repair),{" "}
                <Link href="/repair/dng" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">DNG</Link>{" "}
                (TIFF/EP RAW header/IFD repair), and{" "}
                <Link href="/repair/ai" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">AI</Link>{" "}
                (PDF-compatible Illustrator <code className="font-mono text-xs">xref</code>/<code className="font-mono text-xs">%%EOF</code> repair).
              </li>
              <li>
                <strong>Shared RIFF Helpers &amp; Magic-Byte Routing:</strong> Unified RIFF header/size validation in <code className="font-mono text-xs">repair-core</code> and added routing across the dropzone, <code className="font-mono text-xs">/inspect</code>, and <code className="font-mono text-xs">/tools/file-identifier</code>.
              </li>
              <li>
                <strong>Redirects, Internal Links &amp; Dark-Mode Contrast:</strong> Added <code className="font-mono text-xs">301</code> redirects (<code className="font-mono text-xs">/repair/jpg</code>, <code className="font-mono text-xs">/repair/tif</code>, <code className="font-mono text-xs">/repair/db</code>), homepage <em>Recovery Scenarios</em> links, related guide blocks on top format pages, and stronger dark-mode contrast on hero sample buttons.
              </li>
              <li>
                <strong>WAV Trailing-Metadata Fix:</strong> Preserves aligned WAV <code className="font-mono text-xs">data</code> chunks when valid trailing metadata chunks (<code className="font-mono text-xs">LIST</code>, <code className="font-mono text-xs">bext</code>, <code className="font-mono text-xs">id3 </code>) follow, covered by byte-identical Rust unit tests.
              </li>
              <li>
                <strong>11 New Error-Guide Pages (41 Total):</strong> Published Wave 1 and Wave 2 <code className="font-mono text-xs">/fix/*</code> guides targeting exact viewer, Office, PDF, Python, FFmpeg, <code className="font-mono text-xs">libjpeg</code>, Audacity, and JSON error messages.
              </li>
              <li>
                <strong>Visual Covers, Hex Diagrams &amp; Trust Polish:</strong> Added 28 format covers (including 12 raster <code className="font-mono text-xs">og:image</code> overrides), 3 technical hex diagrams (indexed in the image sitemap), self-hosted <code className="font-mono text-xs">IBM Plex Sans</code> / <code className="font-mono text-xs">IBM Plex Mono</code> fonts, <code className="font-mono text-xs">/llms.txt</code>, an opt-in broken-file GitHub report link, and renamed the header button to <em>Support the project</em>.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                WASM v0.2.0 — Deep Recovery, File Inspector &amp; UX Polish (Dec 12, 2026)
              </h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>MP4 Reference <code className="font-mono text-xs">moov</code> Reconstruction:</strong>{" "}
                Rebuilds missing <code className="font-mono text-xs">moov</code>{" "}
                atom metadata in truncated MP4/MOV recordings using a healthy
                reference video from the same camera.
              </li>
              <li>
                <strong>PDF <code className="font-mono text-xs">xref</code> &amp; SQLite Support:</strong>{" "}
                Reconstructs shifted or missing PDF cross-reference tables and
                repairs SQLite header signatures, page counts, and freelist
                pointers.
              </li>
              <li>
                <strong>New Tools &amp; Guides:</strong> Added the{" "}
                <Link href="/inspect" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">
                  File Structure Inspector
                </Link>
                ,{" "}
                <Link href="/benchmark" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">
                  Open-Source Benchmark
                </Link>
                , and{" "}
                <Link href="/guides" className="font-medium text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400">
                  Technical Guides
                </Link>
                .
              </li>
              <li>
                <strong>Accessibility &amp; Mobile UX:</strong> Native popover
                mobile navigation, skip-to-content landmarks, WCAG AA contrast
                fixes, keyboard focus indicators, and inline repair from{" "}
                <code className="font-mono text-xs">/inspect</code>.
              </li>
            </ul>
          </section>

          <section className="space-y-3 rounded-md border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                WASM v0.1.0 — Public Launch
              </h2>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Dec 6, 2026
              </span>
            </div>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>20 Formats Supported:</strong> JPEG, PNG, WebP, GIF, BMP,
                TIFF, ICO, SVG, WAV, MP3, MP4, MOV, XLSX, DOCX, PPTX, PDF, CSV,
                JSON, XML, and ZIP.
              </li>
              <li>
                <strong>Streaming Patching (&gt;25 MB):</strong> WAV, WebP, BMP,
                GIF, and PDF stream via <code className="font-mono text-xs">File.slice()</code>{" "}
                in constant memory.
              </li>
              <li>
                <strong>Deeper Image Recovery:</strong> WebP RIFF chunk clamping &amp;
                padding, JPEG EXIF APP1 quarantine &amp; SOF validation, PNG IDAT
                zlib header repair &amp; post-IEND trimming, plus Canvas PNG salvage.
              </li>
              <li>
                <strong>Known Limitations:</strong> Cannot reconstruct missing
                JPEG DQT tables, encrypted/DRM files, or zeroed-out payloads.
              </li>
            </ul>
          </section>
        </article>
      </main>

      <Footer />
    </>
  );
}
