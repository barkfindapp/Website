import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REVIEW_EXCLUSIONS } from "./_lib/review-exclusions.js";

// One venue-data endpoint (kept to one serverless function, the Hobby plan caps
// a deployment at 12):
//   GET /api/places?slug=<slug>  -> a single venue's card record for /place/:slug
//   GET /api/places              -> the "near you" homepage carousel
// Card records come from the build-time places.json (bundled by includeFiles),
// read once per server instance. Not a JSON import, so @vercel/node need not
// type the whole file.
type Rec = Record<string, unknown> & { id: string; slug: string };
let idx: { byId: Map<string, Rec>; bySlug: Map<string, Rec>; all: Rec[] } | null = null;
function index() {
  if (idx) return idx;
  try {
    const raw = readFileSync(join(process.cwd(), "src", "data", "generated", "places.json"), "utf8");
    const arr = JSON.parse(raw) as Rec[];
    idx = { byId: new Map(arr.map((p) => [p.id, p])), bySlug: new Map(arr.map((p) => [p.slug, p])), all: arr };
  } catch {
    idx = { byId: new Map(), bySlug: new Map(), all: [] };
  }
  return idx;
}

// The clean HTML shell (vite's index.html, captured before prerender), used to
// server-render /place/:slug so crawlers get real HTML. Read once per instance.
let shellHtml: string | null = null;
function shell(): string {
  if (shellHtml != null) return shellHtml;
  try {
    shellHtml = readFileSync(join(process.cwd(), "src", "data", "generated", "page-template.html"), "utf8");
  } catch {
    shellHtml = "";
  }
  return shellHtml;
}

const SITE = "https://www.barkfind.com";
const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Server-render a venue into the app shell: venue <head> (title, description,
// canonical, OG, LocalBusiness JSON-LD), the data on window.__PLACE__ so the SPA
// renders it with no fetch and no flash, and a plain content block in #root for
// crawlers (the SPA replaces it on boot).
function renderVenue(p: Record<string, unknown>): string {
  const name = String(p.name ?? "");
  const town = p.town ? String(p.town) : "";
  const catLabel = p.categoryLabel ? String(p.categoryLabel) : "";
  const policy = p.policy as { kind?: string; label?: string } | null;
  const photo = p.photo as { src?: string } | null;
  const amenities = Array.isArray(p.amenities) ? (p.amenities as string[]) : [];
  const address = p.address ? String(p.address) : "";

  const title = `${name}${town ? `, ${town}` : ""}: dog-friendly | BarkFind`;
  const policyLine = policy ? (policy.kind === "welcome" ? "Dogs are welcome here." : "Dogs are welcome in parts of this venue.") : "";
  const desc = [`${name}${town ? ` in ${town}` : ""} is a dog-friendly ${catLabel ? catLabel.toLowerCase() : "place"}.`, policyLine].filter(Boolean).join(" ");
  const canonical = `${SITE}/place/${String(p.slug ?? "")}`;
  const image = photo?.src ? String(photo.src) : `${SITE}/og-default.jpg`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name,
    url: canonical,
    ...(address ? { address } : {}),
    ...(p.lat != null && p.lng != null ? { geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } } : {}),
    ...(photo?.src ? { image: String(photo.src) } : {}),
    areaServed: { "@type": "Country", name: "United Kingdom" },
  };

  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="BarkFind" />`,
    `<meta property="og:locale" content="en_GB" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
    `<script>window.__PLACE__=${JSON.stringify(p).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");

  const reviews = Array.isArray(p.reviews) ? (p.reviews as Review[]) : [];
  const nearby = Array.isArray(p.nearby) ? (p.nearby as Nearby[]) : [];
  const reviewsHtml = reviews.length
    ? `<section><h2>BarkFind reviews</h2>` +
      reviews
        .map((r) => `<blockquote>${esc(r.review_text)}</blockquote>` + (r.paw_rating != null ? `<p>Rated ${esc(r.paw_rating)} out of 5 paws</p>` : ""))
        .join("") +
      `</section>`
    : "";
  const nearbyHtml = nearby.length
    ? `<section><h2>Dogs are welcome nearby too</h2><ul>` +
      nearby
        .map((n) => `<li><a href="/place/${esc(n.slug)}">${esc(n.name)}</a>${n.categoryLabel ? ` \u00b7 ${esc(n.categoryLabel)}` : ""} \u00b7 ${esc(n.miles)} miles</li>`)
        .join("") +
      `</ul></section>`
    : "";

  const content =
    `<main style="max-width:640px;margin:40px auto;padding:0 24px;font-family:system-ui,sans-serif">` +
    `<h1>${esc(name)}</h1>` +
    `<p>${esc([catLabel, town].filter(Boolean).join(" \u00b7 "))}</p>` +
    (policyLine ? `<p>${esc(policyLine)}</p>` : "") +
    (amenities.length ? `<ul>${amenities.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : "") +
    (address ? `<p>${esc(address)}</p>` : "") +
    reviewsHtml +
    nearbyHtml +
    `<p><a href="/discover">More dog-friendly places on BarkFind</a></p>` +
    `</main>`;

  const s = shell();
  if (!s) {
    // No shell captured (e.g. a cold path): serve a minimal but valid document.
    return `<!doctype html><html lang="en"><head><meta charset="utf-8" />\n    ${head}\n</head><body><div id="root">${content}</div></body></html>`;
  }
  // Strip the shell's homepage head tags so the venue's own ones are the only
  // set: two canonicals make Google ignore both, and duplicate og/twitter tags
  // leave scrapers to guess. The venue versions are injected via `head` below.
  return s
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/i, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, "")
    .replace(/<\/head>/i, `    ${head}\n  </head>`)
    .replace(/<div id="root">\s*<\/div>/i, `<div id="root">${content}</div>`);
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

// Places you take a dog out to, matching the guides' definition. Services (vet,
// groomer, pet shop) are dog-friendly but not a taster destination, so they are
// left out here. Ranking by rating alone clusters on one type (near Winterbourne,
// secure fields), so the carousel is interleaved across these instead.
const DEST = ["pub", "cafe", "park", "beach", "restaurant", "bar"];

const KM_PER_MILE = 1.609344;

type Review = { paw_rating: number | null; review_text: string; created_at: string };
type Nearby = { slug: string; name: string; categoryLabel: string | null; miles: number };
type Extras = {
  reviews: Review[]; // up to two independent reviews, newest first
  reviewsAnyApproved: boolean; // any approved review with text exists (incl. connected accounts)
  reviewsFailed: boolean; // the review lookup could not run
  nearby: Nearby[];
};

// Up to three dog-welcoming destinations within five miles, nearest first, from
// the same build-time places.json. Straight-line distance; excludes this venue.
function nearbyFor(place: Record<string, unknown>): Nearby[] {
  const lat = place.lat, lng = place.lng;
  if (lat == null || lng == null) return [];
  const self = String(place.id ?? "");
  const out: Nearby[] = [];
  for (const r of index().all) {
    if (String(r.id) === self) continue;
    const pol = r.policy as { kind?: string } | null;
    if (!pol || pol.kind !== "welcome") continue;
    if (!DEST.includes(String(r.category ?? ""))) continue;
    if (r.lat == null || r.lng == null) continue;
    const miles = haversine(Number(lat), Number(lng), Number(r.lat), Number(r.lng)) / KM_PER_MILE;
    if (miles > 5) continue;
    out.push({
      slug: String(r.slug),
      name: String(r.name),
      categoryLabel: (r.categoryLabel as string | null) ?? null,
      miles: Math.round(miles * 10) / 10,
    });
  }
  out.sort((a, b) => a.miles - b.miles);
  return out.slice(0, 3);
}

// Reviews and nearby for one venue, fetched at request time. Reviews are the
// venue's own approved reviews with text, connected accounts removed, so none of
// the founder's or family's reviews ever appear as independent ones. Only the
// rating, text and date reach the browser: never the user id or any name.
async function venueExtras(place: Record<string, unknown>): Promise<Extras> {
  const nearby = nearbyFor(place);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { reviews: [], reviewsAnyApproved: false, reviewsFailed: true, nearby };
  }
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from("reviews")
      .select("paw_rating,review_text,created_at,user_id")
      .eq("location_id", String(place.id ?? ""))
      .eq("status", "approved")
      .not("review_text", "is", null)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;

    const rows = (data ?? []) as Record<string, unknown>[];
    const withText = rows.filter((r) => String(r.review_text ?? "").trim().length > 0);
    const visible = withText.filter((r) => !REVIEW_EXCLUSIONS.includes(String(r.user_id ?? "")));
    const reviews: Review[] = visible.slice(0, 2).map((r) => ({
      paw_rating: r.paw_rating == null ? null : Number(r.paw_rating),
      review_text: String(r.review_text),
      created_at: String(r.created_at),
    }));
    return { reviews, reviewsAnyApproved: withText.length > 0, reviewsFailed: false, nearby };
  } catch {
    return { reviews: [], reviewsAnyApproved: false, reviewsFailed: true, nearby };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Server-rendered HTML for /place/:slug (rewritten here as ?page=<slug>).
  const page = String(req.query.page ?? "").trim();
  if (page) {
    const place = index().bySlug.get(page);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (!place) {
      res.setHeader("X-Robots-Tag", "noindex");
      return res.status(404).send(
        `<!doctype html><meta charset="utf-8" /><title>Not found | BarkFind</title><p>That place is not on BarkFind. <a href="/discover">Browse Discover</a>.</p>`
      );
    }
    const extras = await venueExtras(place);
    // Shorter shared cache so a removed review clears within the hour, not days.
    res.setHeader("Cache-Control", extras.reviewsFailed ? "public, s-maxage=300" : "public, s-maxage=3600, stale-while-revalidate=3600");
    return res.status(200).send(renderVenue({ ...place, ...extras }));
  }

  // Single venue by slug (JSON, used for client-side navigation to /place/:slug).
  const slug = String(req.query.slug ?? "").trim();
  if (slug) {
    const place = index().bySlug.get(slug);
    if (!place) return res.status(404).json({ error: "not found" });
    const extras = await venueExtras(place);
    res.setHeader("Cache-Control", extras.reviewsFailed ? "public, s-maxage=300" : "public, s-maxage=3600, stale-while-revalidate=3600");
    return res.status(200).json({ place: { ...place, ...extras } });
  }

  // Otherwise the "near you" carousel. A visitor can set their own location
  // (lat/lng/city query params, from "use my location" or a typed town/postcode)
  // for a better result; otherwise fall back to Vercel's approximate IP geo.
  const qLat = Number(req.query.lat);
  const qLng = Number(req.query.lng);
  const qCity = typeof req.query.city === "string" ? req.query.city.slice(0, 80) : "";
  const manual = Number.isFinite(qLat) && Number.isFinite(qLng) && Math.abs(qLat) <= 90 && Math.abs(qLng) <= 180;

  const h = req.headers;
  const latH = Number(h["x-vercel-ip-latitude"]);
  const lngH = Number(h["x-vercel-ip-longitude"]);
  const rawCity = h["x-vercel-ip-city"];
  const cityH = typeof rawCity === "string" ? safeDecode(rawCity) : "";
  const hasGeo = Number.isFinite(latH) && Number.isFinite(lngH);
  const lat = manual ? qLat : hasGeo ? latH : DEFAULT.lat;
  const lng = manual ? qLng : hasGeo ? lngH : DEFAULT.lng;
  const city = manual ? qCity || "you" : cityH || (hasGeo ? "you" : DEFAULT.city);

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
        "id,name,category,address,latitude,longitude,dog_policy,image_url,image_credit,image_credit_url,barkfind_rating,google_rating,review_count"
      )
      .eq("flagged", false)
      .in("dog_policy", ["welcome", "restricted"])
      .in("category", DEST)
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
    // guides and links to /place/:slug. Then interleave by category: group the
    // ranked venues per category, keeping rank order, and take one category at a
    // time in rounds. So the carousel leads with a pub, a park, a cafe and so on
    // (at most two of any one type across twelve) instead of a run of the same.
    const byId = index().byId;
    const seen = new Set<string>();
    const queues = new Map<string, Record<string, unknown>[]>();
    const catOrder: string[] = [];
    for (const x of scored) {
      const rec = byId.get(String(x.r.id));
      if (!rec) continue;
      const key = String(rec.name ?? "").toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      const cat = String(rec.category ?? "");
      if (!DEST.includes(cat)) continue;
      seen.add(key);
      if (!queues.has(cat)) {
        queues.set(cat, []);
        catOrder.push(cat);
      }
      queues.get(cat)!.push({ ...rec, distanceKm: Math.round(x.dist * 10) / 10 });
    }
    const out: Record<string, unknown>[] = [];
    for (let progressed = true; progressed && out.length < 12; ) {
      progressed = false;
      for (const cat of catOrder) {
        const q = queues.get(cat);
        if (q && q.length) {
          out.push(q.shift()!);
          progressed = true;
          if (out.length >= 12) break;
        }
      }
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
