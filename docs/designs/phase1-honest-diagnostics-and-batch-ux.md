# RepairAnyFile Phase 1: Honest Diagnostics, Decode Verification, Canvas Salvage, and Batch Queue

*   **Author:** Aravinthkumar
*   **Status:** Proposed
*   **Date:** 2026-12-06

--------------------------------------------------------------------------------

## Overview

RepairAnyFile currently repairs damaged container headers and markers locally in the browser using Rust compiled to WebAssembly (`repair-wasm`) inside a single Web Worker, paired with a static Next.js frontend (`apps/web`). This design covers **Phase 1** of the everyday-user upgrade defined in `concepts_brief.md`: improving diagnostic honesty, verifying whether repaired media actually decodes in the user's browser, adding a browser-native canvas salvage path for partially readable images, and supporting sequential multi-file batch queues.

Phase 1 keeps the existing monolithic WASM binary and single-Worker architecture unchanged so there is zero WASM download-size increase and no multi-module build complexity.

## The Problem

1. **False confidence from container-only checks and hardcoded percentages:** Rust repairers in `repair-image`, `repair-audio`, and `repair-sheet` inspect headers and markers (`SOI`/`EOI`, `IHDR`/`IDAT`, `RIFF`/`data`, `EOCD`) without decoding compressed pixel or audio payloads. Several code paths also hardcode `recovered_percentage: 100.0` even when `status` is `partially_repaired` or trailing data was dropped. When an everyday user uploads a file whose headers are valid but whose compressed bitstream is damaged (such as `Example_snapshot_of_corrupted_image.jpg`), the UI either reports no issues or implies full recovery without confirming whether the file actually renders.
2. **Technical jargon in user-facing reports:** `issues_found` and `actions_taken` expose low-level byte markers (`0xFFD8`, `RIFF FourCC`, `EOCD`, `CRC32`) directly in the primary card instead of plain-English explanations.
3. **No recovery path for partially decodable images:** When a truncated or mid-stream-corrupted JPEG or PNG renders its top portion in a browser `<canvas>`/`<img>` but fails strict checks in desktop viewers, users currently have no way to export a clean, spec-compliant image from the visible pixels.
4. **Single-file-only workflow:** `RepairDropzone.tsx` only reads `files?.[0]`, forcing users recovering a folder of broken SD-card photos or documents to drop and download files one by one.

## Goals

*   **Plain-English diagnostic cards with collapsed technical details:** Every `RepairReport` provides a plain-English summary (`plainSummary`), an honest `verificationStatus`, and non-hardcoded `recoveredPercentage` (omitted or computed honestly when partial/unknown), while keeping raw marker/offset logs in a collapsed technical section.
*   **Before/after browser decode verification:** Automatically probe input and output media files using browser-native `createImageBitmap` (images) and `<audio>` metadata loading (WAV/MP3) so the UI reports whether the file failed before repair and opens cleanly afterward.
*   **Canvas salvage ("Save Clean Copy"):** When an image decodes partially or displays visual artifacts despite intact headers, allow users to re-encode the browser-rendered frame via `<canvas>`/`OffscreenCanvas` into a clean JPEG or PNG in one click.
*   **Sequential multi-file batch queue:** Allow dropping or selecting multiple files, process them one at a time in the existing Web Worker (avoiding parallel WASM memory spikes on mobile Safari/Chrome), show per-file verdicts, and offer a single "Download All Repaired (ZIP)" action.

## Non-Goals

*   **Chunked `File.slice()` streaming or OPFS output for >25 MB files:** Deferred to Phase 2.
*   **Splitting `repair-wasm` into lazy-loaded per-format WASM modules:** Deferred to Phase 3.
*   **Deep codec/stream parsers (`miniz_oxide` DEFLATE salvage, `quick-xml` OOXML tag repair, PDF `xref` offset rebuilding, MP3 VBR header reconstruction):** Deferred to Phase 3.
*   **Parallel Web Workers:** Explicitly excluded so mobile browsers do not allocate multiple WASM heaps concurrently.
*   **Server-side processing, AI pixel inpainting, or encrypted/password-protected file recovery:** Out of scope.

## Critical User Journeys (CUJs)

### CUJ 1: Everyday user uploads a photo with intact headers but damaged pixels

*   **Given**: A user drops a JPEG whose headers are valid but whose compressed scan stream produces gray/distorted blocks.
*   **When**: The Worker inspects the file and the browser runs the before/after `createImageBitmap` probe.
*   **Then**: The UI reports **"No header issues found — image headers are intact"** (rather than claiming the image was fixed), explains in plain English that pixel-stream damage cannot be repaired at the header level, renders the preview, and offers **"Save Clean Copy"** if the user wants a re-encoded copy.

### CUJ 2: Everyday user uploads a broken image that renders partially

*   **Given**: A user drops a truncated JPEG or PNG missing its `EOI`/`IEND` marker or with bad chunk CRCs.
*   **When**: WASM restores the missing markers/CRCs and the browser decode probe verifies that `createImageBitmap` succeeds after repair.
*   **Then**: The UI shows **"Before: Failed to open -> After: Opens cleanly (W×H)"**, lists plain-English actions taken, and lets the user download either the header-repaired original or a canvas-re-encoded clean copy.

### CUJ 3: Everyday user repairs a batch of files from an SD card

*   **Given**: A user drops 10 mixed files (`.jpg`, `.png`, `.wav`, `.csv`) onto the dropzone.
*   **When**: The client queues them and sends one file at a time to the Web Worker.
*   **Then**: Each row updates live with its status badge, plain-English verdict, and individual download button, and a **"Download All Repaired (ZIP)"** button packages all repaired/healthy files locally.

## Technical Plan (Architecture)

Phase 1 extends the existing Rust/WASM + Next.js pipeline without adding new Rust codec crates or splitting the WASM binary. All new media verification, canvas salvage, batch queuing, and multi-file ZIP packaging run in TypeScript on top of the existing single Web Worker.

```text
[User drops N files]
        |
        v
[RepairDropzone Queue (sequential)]
        |  1 file at a time
        v
[repairClient.ts] ---> (1) Worker returns detectedFormat & repairedBlob
        |  postMessage(ArrayBuffer) [Transferable]
        v
[repair.worker.ts -> repair_wasm]
        |  RepairReport v2 (plainSummary, verificationStatus, nullable recoveredPercentage)
        v
[repairClient.ts] ---> (2) Before/After Probe (media only): createImageBitmap / <audio>
        |
        +---> [PreviewPanel]: Image / Audio / CSV + "Save Clean Copy" (<canvas>)
        +---> [zipBundle.ts]: "Download All Repaired (ZIP)" (stored CRC32 entries)
```

### 1. Honest `RepairReport` v2 Contract (`repair-core` & `types/repair.ts`)

Extend `RepairReport` in `crates/repair-core/src/lib.rs` (and `apps/web/src/types/repair.ts`) with backward-compatible fields:
*   `plainSummary: String`: One-sentence, jargon-free explanation of the outcome (e.g., *"Restored the missing end marker and repaired 2 checksums so the PNG can be read."*).
*   `verificationStatus: VerificationStatus`: Enum (`verified_decodable`, `container_only`, `unreadable`). Rust repairers populate `container_only` or `unreadable`; `repairClient.ts` updates this to `verified_decodable` or `unreadable` for media formats after running the browser's decoder.
*   `recoveredPercentage: Option<f32>` (`number | null`): Computed when byte/frame ratios are measurable (e.g., MP3 valid bytes vs. total bytes), or `null` when unknown/unrecoverable instead of hardcoding `100.0`.

### 2. Before/After Browser Decode Probe & Canvas Salvage (`mediaProbe.ts`)

*   **Decode Probe:** Once the Worker returns `report.detectedFormat` and `repairedBlob`, run a lightweight probe in parallel on the original `File` (whose handle remains readable after `file.arrayBuffer()` transfer) and `repairedBlob` for media formats (`jpeg`, `png`, `webp`, `gif`, `bmp`, `wav`, `mp3`):
    *   *Images:* `createImageBitmap(blob)` returns `{ width, height }` on success (closing the bitmap immediately via `.close()` to free GPU/RAM) or throws on decode failure.
    *   *Audio:* Load an off-DOM `<audio>` element with `URL.createObjectURL(blob)` and await `loadedmetadata` (recording `duration`) or `error` (with a 3s timeout, revoking the URL immediately).
*   **Canvas Salvage ("Save Clean Copy"):** When an image decodes in `PreviewPanel.tsx` (either partially or with `status === "healthy"` despite visual artifacts), `salvageImageViaCanvas` decodes the blob via `createImageBitmap`, draws it onto a temporary `<canvas>` matching `width × height`, and calls `canvas.toBlob(...)` to produce a re-encoded JPEG or PNG download.

### 3. Sequential Batch Queue & Zero-Dependency ZIP Packager

*   **Sequential Queue (`RepairDropzone.tsx`):** Replace single-file state (`selectedName`, `result`) with a `QueueItem[]` list (`pending`, `processing`, `done`, `error`). An async loop processes one item at a time through `repairFileLocally(file)` so only one file buffer is ever active in WASM linear memory.
*   **Client-Side ZIP Packager (`zipBundle.ts`):** When 2 or more items finish with `status !== "unrecoverable"`, offer **"Download All Repaired (ZIP)"**. Build a standard stored (`compression method = 0`) ZIP archive in TypeScript using a small CRC32 table and `BlobPart[]` assembly (no third-party JS zip library required, keeping the bundle small and avoiding extra memory copies).

## Alternatives Considered

### Alternative A: Bundle Full Rust Software Decoders in WASM for Verification

*   **Pros**: Decode verification would happen inside Rust/WASM synchronously without relying on browser `createImageBitmap` or `<audio>` APIs, and could report exact pixel/frame error counts.
*   **Cons**: Compiling JPEG, PNG, WebP, GIF, and MP3 decoders into `repair_wasm_bg.wasm` adds hundreds of kilobytes to several megabytes to the WASM download and duplicates codecs the browser already ships.
*   **Reason for Rejection**: Rejected by author: `createImageBitmap` and `<audio>` already verify decodability natively at zero bundle cost, keeping Phase 1 within the small WASM size budget.

### Alternative B: Parallel Web Workers for Multi-File Batch Queues

*   **Pros**: Faster wall-clock throughput on multi-core desktops when repairing 10+ files at once.
*   **Cons**: Each Web Worker instantiates its own WASM linear memory and holds its own input/output buffers concurrently, multiplying peak RAM usage and triggering tab crashes on mobile Safari and Chrome.
*   **Reason for Rejection**: Rejected by author: sequential processing inside a single Worker keeps peak memory bounded and predictable on mobile devices.

### Alternative C: Third-Party JS ZIP Library (`jszip`) for Batch Download

*   **Pros**: Supports DEFLATE compression and handles edge-case ZIP attributes out of the box.
*   **Cons**: Adds ~95 KB minified JS and tends to buffer/compress large already-compressed media files (`JPEG`, `PNG`, `MP3`) in memory, wasting CPU and RAM on mobile.
*   **Reason for Rejection**: Rejected by author: a minimal stored-only (`method = 0`) ZIP packager using `BlobPart[]` takes ~80 lines of TypeScript, adds zero dependencies, and avoids re-compressing already-compressed media.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Security & Privacy**: All file inspection, decode probing (`createImageBitmap` / `<audio>`), canvas re-encoding, and ZIP bundling execute 100% locally in the browser. Zero bytes are uploaded, and all `ObjectURL`s and `ImageBitmap`s are revoked/closed immediately after use.
*   **Performance & Memory**: Batch files are processed sequentially (1 active file at a time) under the existing 512 MB per-file cap; `ImageBitmap.close()` and `URL.revokeObjectURL()` prevent GPU/blob memory leaks across large batches.
*   **Backward Compatibility**: `RepairReport` v2 keeps existing fields (`detectedFormat`, `status`, `originalSize`, `repairedSize`, `issuesFound`, `actionsTaken`, `notes`) intact and adds `plainSummary`, `verificationStatus`, and nullable `recoveredPercentage`.

--------------------------------------------------------------------------------

### Future Improvements

*   **Phase 2 (Mobile Memory & Streaming)**: Eliminate remaining JS/WASM buffer copies and stream files >25 MB via `File.slice()` + OPFS/`BlobPart[]`.
*   **Phase 3 (Lazy WASM Split & Deep Format Engines)**: Split `repair-wasm` into a core router plus lazy-loaded modules when adding `miniz_oxide` (ZIP/OOXML/PNG zlib salvage), `quick-xml` (DOCX/XLSX/PPTX repair), PDF `xref` offset reconstruction, and MP3 VBR header repair.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. `crates/repair-core/src/lib.rs` (Modify)
*   **Type / Scope**: Rust core library types.
*   **Proposed Changes**: Add `VerificationStatus` enum (`VerifiedDecodable`, `ContainerOnly`, `Unreadable`, serialized as `snake_case`) and extend `RepairReport` with `plain_summary: String`, `verification_status: VerificationStatus`, and `recovered_percentage: Option<f32>`. In `inspect_and_repair`, set `plain_summary` to `"Initial magic-byte and header inspection completed."`, `verification_status` to `VerificationStatus::ContainerOnly`, and `recovered_percentage` to `None`. Update unit tests accordingly.
*   **Rationale**: Provides an explicit report contract so no repairer fabricates a `100.0%` recovery score when recovery is partial or unmeasured.

#### 2. `crates/repair-image/src/lib.rs` (Modify)
*   **Type / Scope**: Rust image repairers (`JPEG`, `PNG`, `WebP`, `GIF`, `BMP`) and `repair_image` `_` fallback arm.
*   **Proposed Changes**: Populate plain-language `plain_summary` messages, set `verification_status` to `Unreadable` when `RepairStatus::Unrecoverable` and `ContainerOnly` otherwise, and set `recovered_percentage` to `None` across image outcomes (since Rust does not decode pixel bitstreams). Keep `issues_found` and `actions_taken` concise and technical for the collapsed Technical Log (preserving existing test assertions such as `"CRC32"`), while putting plain-language explanations in `plain_summary` and `notes`.
*   **Rationale**: Prevents false "fixed" impressions on images like `Example_snapshot_of_corrupted_image.jpg` whose headers are valid but pixel bitstreams are damaged.

#### 3. `crates/repair-audio/src/lib.rs` (Modify)
*   **Type / Scope**: Rust audio repairers (`WAV`, `MP3`) and `repair_audio` `_` fallback arm.
*   **Proposed Changes**: Add `plain_summary` and `verification_status` (`Unreadable` when `Unrecoverable`, `ContainerOnly` otherwise) to `repair_wav`, `repair_mp3`, and the `_` arm. Compute `recovered_percentage` as `Some((out.len() as f32 / bytes.len() as f32 * 100.0).min(100.0))` in `repair_mp3` when `valid_frames > 0`, `Some(100.0)` in `repair_wav` when `Healthy`/`Repaired`, and `None` when `Unrecoverable` or `PartiallyRepaired`.
*   **Rationale**: Aligns audio reports with `RepairReport` v2 and removes hardcoded `100.0` percentages on partial or unrecoverable audio.

#### 4. `crates/repair-sheet/src/lib.rs` (Modify)
*   **Type / Scope**: Rust document, spreadsheet, and archive repairers (`XLSX`, `DOCX`, `PPTX`, `PDF`, `CSV`, `ZIP`) and `repair_sheet` `_` fallback arm.
*   **Proposed Changes**: Add `plain_summary` and `verification_status` (`Unreadable` when `Unrecoverable`, `ContainerOnly` otherwise) to `repair_zip_container`, `repair_csv`, `repair_pdf`, and the `_` arm. Set `recovered_percentage` to `Some(100.0)` for `Healthy` and `Repaired` outcomes, and `None` for `PartiallyRepaired` and `Unrecoverable` outcomes.
*   **Rationale**: Ensures document and archive reports accurately communicate partial recovery (such as PDFs missing an `xref` table).

#### 5. `apps/web/src/types/repair.ts` (Modify)
*   **Type / Scope**: TypeScript shared types.
*   **Proposed Changes**: Add `VerificationStatus = "verified_decodable" | "container_only" | "unreadable"` and update `RepairReport` with `plainSummary: string`, `verificationStatus: VerificationStatus`, and `recoveredPercentage: number | null`. Move `ClientRepairResult` here from `repairClient.ts` (which will re-export it), and add `MediaProbeResult` (`decodable: boolean`, `width?: number`, `height?: number`, `durationSec?: number`, `error?: string`) and `QueueItem` (`id: string`, `file: File`, `status: "pending" | "processing" | "done" | "error"`, `result?: ClientRepairResult`, `error?: string`).
*   **Rationale**: Keeps TypeScript worker, queue, and UI components strictly typed against the updated WASM `RepairReport` JSON payload without circular imports.

#### 6. `apps/web/src/lib/mediaProbe.ts` (Create)
*   **Type / Scope**: Browser-native media verification & canvas salvage utility.
*   **Proposed Changes**: Implement `probeMediaDecodability(format: FileFormat, blob: Blob): Promise<MediaProbeResult | undefined>` returning `undefined` for non-media formats (`csv`, `pdf`, `xlsx`, `docx`, `pptx`, `zip`), using `createImageBitmap(blob)` (closing the bitmap in `finally`) for `jpeg`/`png`/`webp`/`gif`/`bmp`, and an off-DOM `<audio>` metadata probe (with 3s timeout and `URL.revokeObjectURL`) for `wav`/`mp3`. Implement `salvageImageViaCanvas(blob: Blob, targetMime: "image/png" | "image/jpeg"): Promise<Blob>` using `createImageBitmap(blob)` -> `<canvas>` -> `canvas.toBlob(..., targetMime, targetMime === "image/jpeg" ? 0.92 : undefined)`, throwing an `Error` if `getContext("2d")` or `toBlob` returns `null`.
*   **Rationale**: Verifies whether the browser can decode a file before and after repair, and provides a direct canvas-re-encoded copy for partially readable images without adding Rust decoder crates.

#### 7. `apps/web/src/lib/zipBundle.ts` (Create)
*   **Type / Scope**: Zero-dependency client-side ZIP packager.
*   **Proposed Changes**: Implement `createStoredZipBlob(entries: { name: string; blob: Blob }[]): Promise<Blob>` throwing an `Error` if `entries.length === 0`. Read `await entry.blob.arrayBuffer()` sequentially inside a `for...of` loop to bound memory, compute CRC32, set UTF-8 filename flag (`0x0800`), deduplicate colliding filenames before the last `.` (or append ` (N)` for extensionless names), and write Local File Headers (`PK\x03\x04`), stored (`method = 0`) payloads, Central Directory (`PK\x01\x02`), and EOCD (`PK\x05\x06`) into `BlobPart[]`.
*   **Rationale**: Enables "Download All Repaired (ZIP)" for multi-file batches without adding `jszip` or re-compressing media in RAM.

#### 8. `apps/web/src/lib/repairClient.ts` (Modify) & `apps/web/src/lib/repairStatus.ts` (Create)
*   **Type / Scope**: Web Worker client orchestration and pure status-mapping helper.
*   **Proposed Changes**: Extract a pure helper `resolveVerificationStatus(current: VerificationStatus, afterProbe?: MediaProbeResult): VerificationStatus` into `repairStatus.ts` (using relative imports so Node test runners can import it without `@/` path aliases). In `repairClient.ts`, re-export `ClientRepairResult` from `@/types/repair`, run `probeMediaDecodability(report.detectedFormat, file)` and `probeMediaDecodability(report.detectedFormat, repairedBlob)` in parallel after the Worker returns (since transferring the copied `ArrayBuffer` leaves `file` readable), and update `report.verificationStatus` via `resolveVerificationStatus`.
*   **Rationale**: Centralizes before/after decode verification per file and keeps the status-update logic unit-testable in Node without browser globals.

#### 9. `apps/web/src/components/PreviewPanel.tsx` (Modify)
*   **Type / Scope**: Media preview & canvas salvage UI.
*   **Proposed Changes**: Accept optional `afterProbe?: MediaProbeResult` prop. For image formats where `afterProbe?.decodable` is `true`, render a **"Save Clean Copy (Re-encode)"** button with loading/disabled/error state that calls `salvageImageViaCanvas(blob, format === "jpeg" ? "image/jpeg" : "image/png")` and triggers `<a download>` using `clean_<stem>.jpg` for `jpeg` or `clean_<stem>.png` otherwise (matching the re-encoded MIME type and revoking the `ObjectURL` afterward).
*   **Rationale**: Gives users a direct way to rescue partially decodable images that strict decoders may reject, with single-owner download handling and matching file extensions.

#### 10. `apps/web/src/components/RepairDropzone.tsx` (Modify)
*   **Type / Scope**: Main dropzone, sequential batch queue, and diagnostic card UI.
*   **Proposed Changes**: Add `multiple` to `<input type="file">`. Dropping/selecting files or clicking sample buttons appends `QueueItem` entries and triggers a sequential runner (processing one `pending` item at a time via `repairFileLocally`). Render each item's 3-part diagnostic card: (1) **Verdict** (`status === "healthy"` -> `"No Header Issues Found"`, `repaired` -> `"Repaired"`, `partially_repaired` -> `"Partially Repaired"`, `unrecoverable` -> `"Unrecoverable"`) + before/after decode badge (`"Before: Failed to open -> After: Opens cleanly"`, `"Opens cleanly"`, or `"Decoder check failed"`), (2) **What We Fixed / Why Not Repaired** (`plainSummary`, `notes`), and (3) collapsed `<details>` **Technical Log** (`issuesFound`, `actionsTaken`). Show **"Download All Repaired (ZIP)"** when 2+ items have `status !== "unrecoverable"`, calling `createStoredZipBlob` and downloading `repaired_files.zip`. Replace single-file `DonationModal` state with `donationContext: { filename: string; recoveredPercentage: number | null; durationMs: number } | null`, gated by `!isSupporterAlready()` for both single-file repaired downloads and batch ZIP downloads (`filename="repaired_files.zip"`, `recoveredPercentage={null}`, total `durationMs`).
*   **Rationale**: Replaces single-file-only drops and raw technical lists with a non-technical batch workflow and structured 3-part diagnostic cards.

#### 11. `apps/web/src/components/DonationModal.tsx` (Modify)
*   **Type / Scope**: Post-recovery contribution modal.
*   **Proposed Changes**: Accept `recoveredPercentage: number | null` and omit the percentage phrase when `null` (showing *"Recovered `<filename>` in `<durationMs>` ms."* instead of *"Recovered 100%..."*).
*   **Rationale**: Prevents displaying misleading `NaN%` or `0%` text when `recoveredPercentage` is `null`.

#### 12. `apps/web/src/lib/phase1.test.ts` (Create) & `apps/web/package.json` (Modify)
*   **Type / Scope**: TypeScript unit tests and test script.
*   **Proposed Changes**: Create `phase1.test.ts` using relative imports (`./zipBundle`, `./repairStatus`) to test `createStoredZipBlob` (CRC32, UTF-8 flag `0x0800`, filename deduplication, empty-entries error) and `resolveVerificationStatus` (media vs. non-media formats). Add `"test": "node --experimental-strip-types --test src/lib/phase1.test.ts"` to `apps/web/package.json`.
*   **Rationale**: Makes the TypeScript unit tests directly runnable under Node without `@/` alias resolution issues.

### Verification Plan

*   **Rust Unit Tests**: Run `cargo test --workspace` and verify all existing tests plus new assertions for `RepairReport` v2 fields (`plain_summary`, `verification_status`, nullable `recovered_percentage`).
*   **TypeScript Unit Tests**: Run `cd apps/web && npm test` (`node --experimental-strip-types --test src/lib/phase1.test.ts`) and verify all assertions pass.
*   **WASM Build & Size Gate**: Run `./scripts/build-wasm.sh` (exit code 0) and verify `apps/web/public/wasm/repair_wasm_bg.wasm` remains `<= 102,400 bytes` (`100 KiB`; baseline `86,628 bytes`).
*   **Static Analysis & Linting**: Run `cd apps/web && npm run lint` (exit code 0; 0 errors, 0 warnings).
*   **Frontend Production Build**: Run `cd apps/web && npm run build` (exit code 0) and verify all static/SSG routes export to `apps/web/out/`.
*   **Browser E2E Smoke Test**: Serve `apps/web/out` locally and verify: (a) single-file sample repairs (`Broken PNG`, `Broken WAV`, `Broken CSV`), (b) `Example_snapshot_of_corrupted_image.jpg` displays `"No Header Issues Found"` + `"Save Clean Copy (Re-encode)"`, and (c) multi-file batch drop produces a valid downloadable `repaired_files.zip`.

--------------------------------------------------------------------------------

*Drafted with EGM*

