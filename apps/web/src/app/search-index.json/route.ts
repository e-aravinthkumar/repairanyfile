import { buildSearchIndex } from "@/data/searchIndex";

export const dynamic = "force-static";

export function GET() {
  const items = buildSearchIndex();
  return new Response(JSON.stringify(items), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
