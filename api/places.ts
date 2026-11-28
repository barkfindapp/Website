import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// One venue-data endpoint (kept to one serverless function, the Hobby plan caps
// a deployment at 12):
//   GET /api/places?slug=<slug>  -> a single venue's card record for /place/:slug
//   GET /api/places              -> the "near you" homepage carousel
// Card records come from the build-time places.json (bundled by includeFiles),
// read once per server instance. Not a JSON import, so @vercel/node need not
// type the whole file.
type Rec = Record<string, unknown> & { id: string; slug: string };
let idx: { byId: Map<string, Rec>; bySlug: Map<string, Rec> } | null = null;
function index() {
  if (idx) return idx;
  try {
    const raw = readFileSync(join(process.cwd(), "src", "data", "generated", "places.json"), "utf8");
    const arr = JSON.parse(raw) as Rec[];
    idx = { byId: new Map(arr.map((p) => [p.id, p])), bySlug: new Map(arr.map((p) => [p.slug, p])) };
  } catch {
    idx = { byId: new Map(), bySlug: new Map() };
  }
  return idx;
}

// "Dog-friendly places near you": the visitor's approximate location comes from
// Vercel's geo headers (no permission prompt, no third party). Ranking uses the
// rating, but the rating itself is never sent to the client: the website keeps
// ratings and Mylo's verdict in the app. @supabase/supabase-js stays server-side.
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

// Fallback when a request carries no geo (localhost, or geo stripped): central
// Bristol, where coverage is strong, so the section still fills in development.
const DEFAULT = { lat: 51.4545, lng: -2.5879, city: "Bristol" };

function haversine(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Nearer bands come first; within a band the better-rated venue wins.
function band(d: number) {
  return d <= 25 ? 0 : d <= 50 ? 1 : d <= 100 ? 2 : 3;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Single venue by slug (the /place/:slug page).
  const slug = String(req.query.slug ?? "").trim();
  if (slug) {
    const place = index().bySlug.get(slug);
    if (!place) return res.status(404).json({ error: "not found" });
    res.setHeader("Cache-Control", "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ place });
  }

  // Otherwise the "near you" carousel.
  const h = req.headers;
  const latH = Number(h["x-vercel-ip-latitude"]);
  const lngH = Number(h["x-vercel-ip-longitude"]);
  const rawCity = h["x-vercel-ip-city"];
  const cityH = typeof rawCity === "string" ? safeDecode(rawCity) : "";
  const hasGeo = Number.isFinite(latH) && Number.isFinite(lngH);
  const lat = hasGeo ? latH : DEFAULT.lat;
  const lng = hasGeo ? lngH : DEFAULT.lng;
  const city = cityH || (hasGeo ? "you" : DEFAULT.city);

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(200).json({ city, places: [] });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Prefilter to a box around the visitor (~±2.5deg lat, ±3.5deg lng) and take
    // a generous, well-rated candidate pool. Final proximity + rating ranking is
    // done below so a great venue 10km away beats a great one 150km away.
    const { data, error } = await supabase
      .from("locations")
      .select(
        "id,name,address,latitude,longitude,dog_policy,image_url,image_credit,image_credit_url,barkfind_rating,google_rating,review_count"
      )
      .eq("flagged", false)
      .in("dog_policy", ["welcome", "restricted"])
      .not("image_url", "is", null)
      .gte("latitude", lat - 2.5)
      .lte("latitude", lat + 2.5)
      .gte("longitude", lng - 3.5)
      .lte("longitude", lng + 3.5)
      .order("google_rating", { ascending: false, nullsFirst: false })
      .limit(400);
    if (error) throw error;

    const rows = (data ?? []) as Record<string, unknown>[];
    const scored = rows
      .filter((r) => r.latitude != null && r.longitude != null)
      .map((r) => {
        const dist = haversine(lat, lng, Number(r.latitude), Number(r.longitude));
        const score = Number(r.barkfind_rating ?? r.google_rating ?? 0);
        const reviews = Number(r.review_count ?? 0);
        return { r, dist, score, reviews };
      })
      .filter((x) => x.dist <= 200);

    scored.sort(
      (a, b) => band(a.dist) - band(b.dist) || b.score - a.score || b.reviews - a.reviews
    );

    // Merge each ranked venue with its full card record (slug, category, street,
    // amenities, reactive, photo) so the carousel shows the same card as the
    // guides and links to /place/:slug.
    const byId = index().byId;
    const seen = new Set<string>();
    const out: Record<string, unknown>[] = [];
    for (const x of scored) {
      const rec = byId.get(String(x.r.id));
      if (!rec) continue;
      const key = String(rec.name ?? "").toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ ...rec, distanceKm: Math.round(x.dist * 10) / 10 });
      if (out.length >= 12) break;
    }

    // Per-visitor (geo) result: keep it out of shared caches, let the browser
    // hold it briefly.
    res.setHeader("Cache-Control", "private, max-age=300");
    return res.status(200).json({ city, places: out });
  } catch {
    return res.status(200).json({ city, places: [] });
  }
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
