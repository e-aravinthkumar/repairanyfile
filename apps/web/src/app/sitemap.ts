import type { MetadataRoute } from "next";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { TECH_GUIDES } from "@/data/techGuides";
import { RECOVERY_SCENARIOS } from "@/data/recoveryScenarios";
import { CONTENT_LAST_UPDATED } from "@/config/site";
import { absoluteUrl } from "@/lib/structuredData";

export const dynamic = "force-static";

/**
 * Every <loc> goes through absoluteUrl(), the same helper the canonical tags
 * use, so the sitemap can only contain https://repairanyfile.com URLs without
 * a trailing slash.
 */

export default function sitemap(): MetadataRoute.Sitemap {
  const now = CONTENT_LAST_UPDATED;
  const formatDiagramImages: Record<string, string[]> = {
    jpeg: [absoluteUrl("/diagrams/jpeg-missing-soi-hex-diagram.svg")],
    bmp: [absoluteUrl("/diagrams/bmp-header-bfsize-hex-diagram.svg")],
    tiff: [absoluteUrl("/diagrams/tiff-ifd0-magic42-hex-diagram.svg")],
    zip: [absoluteUrl("/diagrams/zip-docx-eocd-hex-diagram.svg")],
    docx: [absoluteUrl("/diagrams/zip-docx-eocd-hex-diagram.svg")],
    mp4: [absoluteUrl("/diagrams/mp4-moov-mdat-hex-diagram.svg")],
    mov: [absoluteUrl("/diagrams/mp4-moov-mdat-hex-diagram.svg")],
    wav: [absoluteUrl("/diagrams/wav-riff-header-hex-diagram.svg")],
    pdf: [absoluteUrl("/diagrams/pdf-xref-eof-hex-diagram.svg")],
  };

  const formatRoutes = FORMAT_SEO_PAGES.map((item) => {
    const images = [
      absoluteUrl(`/covers/${item.slug}-repair-cover.jpg`),
      ...(formatDiagramImages[item.slug] ?? []),
    ];
    return {
      url: absoluteUrl(`/repair/${item.slug}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images,
    };
  });

  const fixRoutes = FIX_ISSUE_PAGES.map((item) => ({
    url: absoluteUrl(`/fix/${item.slug}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const guideRoutes = TECH_GUIDES.map((item) => ({
    url: absoluteUrl(`/guides/${item.slug}`),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const scenarioRoutes = RECOVERY_SCENARIOS.map((item) => ({
    url: absoluteUrl(`/recover/${item.slug}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const toolPaths = [
    "/tools",
    "/tools/file-identifier",
    "/tools/exif-privacy",
    "/tools/hash-check",
    "/tools/hex-diff",
    "/tools/zip-salvage",
    "/tools/data-validator",
    "/tools/corruption-scanner",
    "/tools/pdf-privacy",
    "/tools/media-info",
    "/tools/sqlite-inspector",
    "/tools/file-compare",
  ];
  const toolRoutes = toolPaths.map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: path === "/tools" ? 0.8 : 0.75,
  }));

  return [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/inspect"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/benchmark"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/guides"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/verify"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/changelog"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    ...formatRoutes,
    ...fixRoutes,
    ...scenarioRoutes,
    ...guideRoutes,
    ...toolRoutes,
  ];
}
