import type { MetadataRoute } from "next";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";
import { TECH_GUIDES } from "@/data/techGuides";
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
  const formatRoutes = FORMAT_SEO_PAGES.map((item) => ({
    url: absoluteUrl(`/repair/${item.slug}`),
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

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
    ...guideRoutes,
  ];
}
