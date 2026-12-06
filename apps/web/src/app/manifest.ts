import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RepairAnyFile — Client-Side File Repair",
    short_name: "RepairAnyFile",
    description:
      "Repair corrupted images, audio, PDFs, Office files, and archives 100% locally in your browser via Rust & WebAssembly.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#059669",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
