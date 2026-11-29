// UK geocoding for the "near you" location box, via postcodes.io: open data,
// no API key, no tracking. It turns a typed town, village or postcode (full or
// partial) into a point we can pass to /api/places. The visitor's own query is
// the only thing sent; we never send their GPS coordinates to a third party.

export type GeoPoint = { lat: number; lng: number; label: string };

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
