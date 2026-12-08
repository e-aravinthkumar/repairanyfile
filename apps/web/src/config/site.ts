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
export const CONTENT_LAST_UPDATED = "2026-12-08";

/** Placeholders the maintainer fills in before publishing (see /about). */
export const MAINTAINER_NAME_AND_SHORT_BIO = "[MAINTAINER_NAME_AND_SHORT_BIO]";
export const SUPPORT_EMAIL = "[SUPPORT_EMAIL]";
