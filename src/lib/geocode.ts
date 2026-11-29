// UK geocoding for the "near you" location box, via postcodes.io: open data,
// no API key, no tracking. It turns a typed town, village or postcode (full or
// partial) into a point we can pass to /api/places. The visitor's own query is
// the only thing sent; we never send their GPS coordinates to a third party.

export type GeoPoint = { lat: number; lng: number; label: string };
// A suggestion adds a secondary line (county, type, or "Postcode") so a visitor
// can tell two places of the same name apart before picking.
export type Suggestion = GeoPoint & { sub: string };

const API = "https://api.postcodes.io";

// Roughly "looks like a UK postcode or outcode" (e.g. BS23, BS23 1AA).
const POSTCODEY = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d?[A-Z]{0,2}$/i;

async function getJson(url: string): Promise<any | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// Rank settlement types so towns and cities come before hamlets and the odd
// obscure match (postcodes.io returns places unranked, so a bare "clif" would
// otherwise bury Clifton in Bristol).
const TYPE_RANK: Record<string, number> = {
  City: 0,
  Town: 1,
  "Suburban Area": 2,
  Village: 3,
  Hamlet: 4,
};

// Live suggestions as a visitor types: matching postcodes (when the text looks
// like one) and matching towns/villages, each already carrying its coordinates
// so picking one needs no further lookup.
export async function suggestUK(query: string): Promise<Suggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const postcodey = POSTCODEY.test(q);
  const [placesRes, postcodesRes] = await Promise.all([
    // A wide candidate set: postcodes.io returns places unranked and capped, so
    // the obvious match (Weston-super-Mare for "weston") is often outside a small
    // limit. Fetch broadly, then rank below.
    getJson(`${API}/places?q=${encodeURIComponent(q)}&limit=100`),
    postcodey ? getJson(`${API}/postcodes?q=${encodeURIComponent(q)}&limit=5`) : Promise.resolve(null),
  ]);

  const out: Suggestion[] = [];
  for (const p of (postcodesRes?.result ?? []) as any[]) {
    out.push({ lat: p.latitude, lng: p.longitude, label: p.postcode, sub: p.admin_district || "Postcode" });
  }

  const ql = q.toLowerCase();
  (((placesRes?.result ?? []) as any[])
    .map((p) => ({ p, starts: String(p.name_1).toLowerCase().startsWith(ql) ? 0 : 1, rank: TYPE_RANK[p.local_type] ?? 3 }))
    .sort((a, b) => a.starts - b.starts || a.rank - b.rank || String(a.p.name_1).length - String(b.p.name_1).length)
    .slice(0, 8)
  ).forEach(({ p }) =>
    out.push({
      lat: p.latitude,
      lng: p.longitude,
      label: p.name_1,
      sub: [p.county_unitary || p.district_borough, p.local_type].filter(Boolean).join(" · "),
    })
  );

  const seen = new Set<string>();
  return out
    .filter((s) => {
      const k = `${s.label}|${s.sub}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 7);
}

export async function geocodeUK(query: string): Promise<GeoPoint | null> {
  const q = query.trim();
  if (!q) return null;

  if (POSTCODEY.test(q)) {
    // Full postcode first.
    const full = await getJson(`${API}/postcodes/${encodeURIComponent(q)}`);
    if (full?.result) {
      return { lat: full.result.latitude, lng: full.result.longitude, label: full.result.postcode };
    }
    // Then the outcode (the first half, e.g. BS23) for a partial entry.
    const outcode = q.replace(/\s+/g, "").toUpperCase().match(/^[A-Z]{1,2}\d[A-Z\d]?/)?.[0];
    if (outcode) {
      const oc = await getJson(`${API}/outcodes/${outcode}`);
      if (oc?.result) return { lat: oc.result.latitude, lng: oc.result.longitude, label: outcode };
    }
  }

  // Otherwise a place name (town or village).
  const places = await getJson(`${API}/places?q=${encodeURIComponent(q)}&limit=1`);
  const p = places?.result?.[0];
  if (p) return { lat: p.latitude, lng: p.longitude, label: p.name_1 };

  return null;
}
