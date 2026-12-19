import type { Metadata } from "next";
import { absoluteUrl, SITE_NAME } from "./structuredData";

/**
 * Canonical URL policy: https, apex domain (no www), no trailing slash
 * (next.config.ts sets trailingSlash: false). Every indexable page builds its
 * metadata through pageMetadata() so the <link rel="canonical">, og:url, and
 * sitemap <loc> always agree.
 */
export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "RepairAnyFile — Free Client-Side File Repair",
};

/** Suffix used by every page title. */
export const TITLE_SUFFIX = " - RepairAnyFile";

export interface PageMetadataImage {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export interface PageMetadataInput {
  title: string;
  description: string;
  /** Site-relative path, e.g. "/repair/jpeg" ("/" for the home page). */
  path: string;
  type?: "website" | "article";
  /** Optional raster cover image (JPG/PNG) overriding the default /og-image.png. */
  image?: PageMetadataImage;
}

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  image = OG_IMAGE,
}: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}
