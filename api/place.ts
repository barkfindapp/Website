import type { VercelRequest, VercelResponse } from "@vercel/node";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Venue data for a single /place/:slug, read from the build-time places.json
// (server-only, bundled with this function by vercel.json includeFiles). Read
// once per server instance. Not a JSON import, so @vercel/node need not type the
// whole file.
type Place = { slug: string; [k: string]: unknown };
let bySlug: Map<string, Place> | null = null;
function index(): Map<string, Place> {
  if (bySlug) return bySlug;
  try {
    const raw = readFileSync(join(process.cwd(), "src", "data", "generated", "places.json"), "utf8");
    bySlug = new Map((JSON.parse(raw) as Place[]).map((p) => [p.slug, p]));
  } catch {
    bySlug = new Map();
  }
  return bySlug;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const slug = String(req.query.slug ?? "").trim();
  const place = slug ? index().get(slug) : undefined;
  if (!place) return res.status(404).json({ error: "not found" });
  res.setHeader("Cache-Control", "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800");
  return res.status(200).json({ place });
}
