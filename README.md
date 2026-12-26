# RepairAnyFile

**Free, open-source file repair that runs 100% in your browser. Rust + WebAssembly, 0 bytes uploaded.**

[![CI](https://github.com/e-aravinthkumar/repairanyfile/actions/workflows/ci.yml/badge.svg)](https://github.com/e-aravinthkumar/repairanyfile/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Website](https://img.shields.io/badge/live-repairanyfile.com-blue)](https://repairanyfile.com)

👉 **Use it:** https://repairanyfile.com

Most "corrupted" files still contain their data. What breaks is the small structure around it: a header, a checksum, an index. RepairAnyFile rebuilds that structure locally in a Web Worker. Your file never leaves your device: no account, no upload, no paywall.

## Supported formats (28)

| Category | Formats |
| --- | --- |
| Images | JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG, HEIC, PSD, DNG |
| Audio | WAV, MP3, M4A/M4B |
| Video | MP4, MOV (including `moov` rebuild from a healthy reference clip), AVI (`idx1` rebuild) |
| Documents | DOCX, XLSX, PPTX, PDF, EPUB, AI (PDF-compatible) |
| Data | CSV, JSON, XML, SQLite |
| Archives | ZIP |

## Also on the site

- **File Inspector** (`/inspect`): see what's wrong before repairing.
- **Local tools** (`/tools`): file identifier, hash checker, hex diff, EXIF privacy cleaner, data validator, ZIP salvage.
- **Benchmark** (`/benchmark`): reproducible test cases showing what does and doesn't recover, per format (source: `crates/repair-wasm/examples/benchmark.rs`).
- **Verify 0 bytes uploaded** (`/verify`): how to confirm it yourself in DevTools.
- **Guides** (`/guides`) and per-error fix pages (`/fix/...`).

## What it can't do

It can't bring back data that was overwritten, never written to disk, encrypted without the key, or zeroed out. Repair rebuilds structure around surviving bytes. It never invents content.

## Architecture

```
crates/
  repair-core    format detection (magic bytes), RepairReport, shared errors
  repair-image   JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, HEIC, PSD, DNG
  repair-audio   WAV, MP3
  repair-sheet   ZIP/OOXML (DOCX, XLSX, PPTX), EPUB, PDF, AI, CSV, JSON, XML, SVG, SQLite
  repair-video   MP4/MOV/M4A atoms, reference-based moov rebuild, AVI idx1 rebuild
  repair-wasm    wasm-bindgen bindings -> apps/web/public/wasm/
apps/web         Next.js static export (output: "export"), Tailwind
```

## Local development

Requires Rust (stable, `wasm32-unknown-unknown` target), `wasm-pack` and Node 22.

```bash
cargo test --workspace
./scripts/build-wasm.sh

cd apps/web
npm ci
npm run dev          # http://localhost:3000
npm test             # unit + SEO data tests
npm run lint
npm run build        # static export + security headers
npm run check:seo    # verifies the built HTML without JavaScript
```

## Deployment & security

Production is a Cloudflare Worker serving the static export in `apps/web/out`, deployed by Cloudflare Workers Builds on pushes to `main`.

- `apps/web/wrangler.jsonc` serves the branded `404.html` with a real 404 status.
- `npm run build` writes `out/_headers` (CSP, HSTS, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) and injects a per-page CSP `<meta>` with SHA-256 hashes of each page's inline scripts.

## Contributing

Bug reports, format requests and PRs are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md). Security issues: see [SECURITY.md](./SECURITY.md).

## Support

RepairAnyFile is free and stays free. If it saved your file, you can [buy me a coffee](https://buymeacoffee.com/aravinth) or star the repo ⭐

## License

MIT. See [LICENSE](./LICENSE).
