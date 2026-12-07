# RepairAnyFile

**100% client-side, privacy-first file repair powered by Rust & WebAssembly.**

RepairAnyFile recovers corrupted images (`JPEG`, `PNG`, `WebP`), audio (`WAV`, `MP3`), spreadsheets (`XLSX`, `CSV`), and `ZIP` archives directly in your browser using Web Workers + WebAssembly. Zero bytes are ever uploaded to a server.

## Architecture

- `crates/repair-core` — Format detection (`magic bytes`), `RepairReport`, and shared error types.
- `crates/repair-image` — JPEG (`SOI`/`EOI`/`DHT`/metadata), PNG (signature/`CRC32`/`IEND`), and WebP (`RIFF`) repairers.
- `crates/repair-audio` — WAV (`RIFF`/`data` chunk sizes) and MP3 (frame sync & ID3v2 skip) repairers.
- `crates/repair-sheet` — XLSX/ZIP (`PK\x03\x04` carving & Central Directory/EOCD rebuild) and CSV (UTF-8, NUL, unclosed quotes) repairers.
- `crates/repair-wasm` — `wasm-bindgen` bindings compiled into `apps/web/public/wasm/`.
- `apps/web` — Next.js App Router static export (`output: "export"`) with programmatic SEO pages (`/repair/[format]`, `/fix/[issue]`) and post-recovery voluntary donation prompts.

## Local Development

```bash
# 1. Run Rust unit tests & build the WASM bundle
cargo test --workspace
./scripts/build-wasm.sh

# 2. Run the Next.js frontend
cd apps/web
npm install
npm run dev
```

## Deployment & Security Headers

Production is a Cloudflare Worker (`repairanyfile`) serving the static export in `apps/web/out` as static assets, deployed by Cloudflare Workers Builds on pushes to `main`.

- `apps/web/wrangler.jsonc` sets `assets.not_found_handling: "404-page"` so unknown URLs get the branded `404.html` with a 404 status.
- `npm run build` runs `next build` and then `scripts/security-headers.mjs`, which writes `out/_headers` (CSP, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) and injects a per-page CSP `<meta>` whose `script-src` lists the SHA-256 hashes of that page's inline Next.js scripts. `connect-src` is `'self'` plus Cloudflare Web Analytics and the Razorpay API used by the optional donation button.

## License

MIT — see [LICENSE](./LICENSE).
