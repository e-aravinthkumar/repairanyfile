import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Canonical URLs have no trailing slash (https://repairanyfile.com/repair/jpeg).
  trailingSlash: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    inlineCss: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
