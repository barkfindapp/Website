import type { VercelRequest, VercelResponse } from "@vercel/node";
import places from "../src/data/generated/places.json";

// Venue data for a single /place/:slug, read from the build-time places.json
// (server-only). The page function and the client both resolve a slug here.
type Place = { slug: string; [k: string]: unknown };
const BY_SLUG = new Map<string, Place>((places as Place[]).map((p) => [p.slug, p]));

export default function handler(req: VercelRequest, res: VercelResponse) {
  const slug = String(req.query.slug ?? "").trim();
  const place = slug ? BY_SLUG.get(slug) : undefined;
  if (!place) return res.status(404).json({ error: "not found" });
  // Content is rebuilt, not request-time; let it cache well.
  res.setHeader("Cache-Control", "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800");
  return res.status(200).json({ place });
}
