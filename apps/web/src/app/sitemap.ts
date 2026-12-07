import type { MetadataRoute } from "next";
import { FIX_ISSUE_PAGES } from "@/data/fixGuides";
import { FORMAT_SEO_PAGES } from "@/data/formats";

export const dynamic = "force-static";

const BASE_URL = "https://repairanyfile.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const formatRoutes = FORMAT_SEO_PAGES.map((item) => ({
    url: `${BASE_URL}/repair/${item.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const fixRoutes = FIX_ISSUE_PAGES.map((item) => ({
    url: `${BASE_URL}/fix/${item.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [
    {
      url: BASE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    ...formatRoutes,
    ...fixRoutes,
  ];
}
