# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: Everyone — anyone trying to recover, inspect, or clean a broken or sensitive file quickly on phone or desktop without uploading it to a server or creating an account. This spans everyday people fixing a photo, video, or document, creators recovering OBS/GoPro/DJI/SD card recordings, and developers or IT staff inspecting and validating files locally.

## Product Purpose

RepairAnyFile is a free, open-source file repair and local inspection toolkit that runs 100% in the browser using Rust + WebAssembly inside a Web Worker. It rebuilds damaged container structures (headers, checksums, indexes, central directories, atoms) around surviving bytes across 28 formats, and provides local privacy and diagnostic tools (inspector, identifier, hash checker, hex diff, EXIF/PDF privacy cleaners, corruption scanner, data validator, media info, SQLite inspector, ZIP salvage, file compare).

Success means a user can drop or choose a file on any device, get an honest verdict immediately with zero bytes uploaded, and download a repaired or cleaned copy when recovery is structurally possible.

## Positioning

All repair and inspection logic executes locally in the user's browser via Rust + WebAssembly with **0 bytes uploaded**, no account, no paywall, and an MIT-licensed codebase users can audit. Verdicts are strictly honest: the engine repairs surviving structure, never invents missing content, and clearly flags partial or unrecoverable files.

## Operating Context

- Works in modern desktop and mobile browsers (including offline after first load via service worker).
- Runs against a Next.js static export (`apps/web/out`) served by Cloudflare Workers with strict per-page CSP headers.
- Users can independently verify the zero-upload guarantee on `/verify` (airplane-mode test on phones, DevTools Network tab on desktop).
- Supported formats (28): JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG, HEIC, PSD, DNG, WAV, MP3, M4A/M4B, MP4, MOV, AVI, DOCX, XLSX, PPTX, PDF, EPUB, AI, CSV, JSON, XML, SQLite, ZIP.

## Capabilities and Constraints

- 100% local in-browser processing; zero uploads, no accounts, and no paywalls.
- Free and open-source (MIT) with optional support/donation links only.
- Strictly honest verdicts: never hide partial repairs, digital signature caveats, or unrecoverable files behind reassuring success states.
- Fast static-export performance: no runtime external web fonts or heavy third-party UI scripts.
- Cannot recover bytes that were overwritten, never written to disk, zeroed out, or encrypted without a key.
- Browser memory limits apply to very large files (streaming patchers exist for supported large media containers).

## Brand Commitments

- Name: RepairAnyFile (`repairanyfile.com`).
- Existing visual system and guidelines live in `DESIGN.md` and `docs/brand/BRAND-GUIDELINES.md`.
- Existing brand assets: `docs/brand/` and `apps/web/public/icons/`.

## Evidence on Hand

- Live benchmark suite documented on `/benchmark` (source: `crates/repair-wasm/examples/benchmark.rs`).
- Zero-upload verification guide on `/verify`.
- Negative regression and format tests in `crates/` (including `crates/repair-wasm/src/negative_regressions.rs`).
- Public guides (`/guides`), per-error fix pages (`/fix/...`), and recovery scenario pages (`/recover/...`).
- No fabricated testimonials, user counts, or recovery-rate guarantees.

## Product Principles

1. **Zero bytes uploaded.** Every file operation stays on the user's device; never add server uploads, accounts, or tracking that breaks the privacy promise.
2. **Honest over reassuring.** Report exactly what was fixed, what is partial, and what cannot be recovered; never claim success on unplayable or empty output.
3. **Accessible to everyone.** Make workflows clear and operable on both phones and desktops without requiring technical jargon or desktop-only shortcuts.
4. **Stay fast and self-contained.** Ship static HTML, local fonts, and lean WASM with no runtime external font or script dependencies.

## Accessibility & Inclusion

Target standard: **WCAG 2.1 AA** (color contrast, 44px minimum touch targets on mobile, keyboard operability, and screen reader support).
