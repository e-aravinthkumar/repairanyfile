import { FORMAT_SEO_PAGES, type FormatCategory, type FormatSeoEntry } from "./formats";

const CATEGORY_ORDER: FormatCategory[] = ["image", "audio", "video", "document", "archive"];

/** Short display label for a format, e.g. "JPEG / JPG" -> "JPEG". */
export function shortFormatName(entry: Pick<FormatSeoEntry, "name">): string {
  return entry.name.split(" / ")[0].trim();
}

/** Every supported format, grouped image → audio → video → document → archive. */
export const SUPPORTED_FORMATS_ORDERED: FormatSeoEntry[] = CATEGORY_ORDER.flatMap((category) =>
  FORMAT_SEO_PAGES.filter((entry) => entry.category === category),
);

export const SUPPORTED_FORMAT_NAMES: string[] = SUPPORTED_FORMATS_ORDERED.map(shortFormatName);

/** "A, B, C & D" */
export function joinFormatNames(names: string[], conjunction = "&"): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${conjunction} ${names[names.length - 1]}`;
}

export function formatNamesFor(categories: FormatCategory[]): string[] {
  return SUPPORTED_FORMATS_ORDERED.filter((entry) => categories.includes(entry.category)).map(
    shortFormatName,
  );
}

/** Home / root meta description, derived from the formats data so it never drifts. */
export const HOME_META_DESCRIPTION = `Repair corrupted images (${formatNamesFor(["image"]).join(", ")}), audio & video (${formatNamesFor(["audio", "video"]).join(", ")}), and documents & archives (${formatNamesFor(["document", "archive"]).join(", ")}) 100% locally in your browser. Nothing is uploaded.`;
