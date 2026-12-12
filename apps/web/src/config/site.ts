/**
 * Site-wide constants. Keep this file free of runtime imports so
 * `node --test` can load it directly.
 */

/**
 * Version of the Rust/WASM engine. Must match `[workspace.package] version`
 * in the root Cargo.toml (checked by src/data/seoData.test.ts).
 */
export const ENGINE_VERSION = "0.1.0";

/** Date the site copy was last reviewed; used as the sitemap <lastmod>. */
export const CONTENT_LAST_UPDATED = "2026-12-12";

/** Maintainer bio & support contact shown on /about, /privacy, /terms, and Footer. */
export const MAINTAINER_NAME_AND_SHORT_BIO =
  "Aravinth Kumar — independent developer building open-source, privacy-first browser tools.";
export const SUPPORT_EMAIL = "support@repairanyfile.com";
