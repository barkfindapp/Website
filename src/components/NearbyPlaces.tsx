import { useEffect, useRef, useState } from "react";
import { useVenuePhotoFit } from "../lib/venuePhoto";
import { geocodeUK, suggestUK, type GeoPoint, type Suggestion } from "../lib/geocode";

const SAVED_LOC = "bf_nearby_loc";

// "Dog-friendly places near you": a location-aware taster on the homepage, fed by
// /api/places (Vercel geo, no prompt). Cards rank by rating server-side, but no
// rating is shown, the number stays in the app. Each card is the same shape as
// the guide place cards and links to that venue's /place/:slug page.

type Photo =
  | { kind: "geograph" | "website"; src: string; credit?: string; creditUrl?: string | null; licence?: string; licenceUrl?: string | null }
  | null;

type Place = {
  slug: string;
  id: string;
  name: string;
  town: string | null;
  categoryLabel: string | null;
  street: string | null;
  policy: { kind: string; label: string } | null;
  amenities: string[];
  reactiveFriendly: boolean;
  photo: Photo;
  distanceKm: number;
};

type Payload = { city: string; places: Place[] };

function miles(km: number): string {
  const mi = km * 0.621371;
  if (mi < 0.1) return "nearby";
  const n = mi < 10 ? Math.round(mi * 10) / 10 : Math.round(mi);
  return `${n} ${n === 1 ? "mile" : "miles"} away`;
}

function Card({ place }: { place: Place }) {
  const [failed, setFailed] = useState(false);
  const fit = useVenuePhotoFit();
  const meta = [place.categoryLabel, place.town, miles(place.distanceKm)].filter(Boolean).join(" · ");
  const welcome = place.policy?.kind === "welcome";
  return (
    <a
      href={`/place/${place.slug}`}
      className="group flex w-[250px] flex-shrink-0 snap-start flex-col overflow-hidden rounded-[22px] border border-[#EDE6D6] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)] transition hover:border-[#B74217]/30 hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
    >
      <div className="relative h-[150px] bg-[#F5F1E9]">
        {place.photo && !failed ? (
          <img
            src={place.photo.src}
            alt={place.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            onLoad={place.photo.kind === "website" ? fit.onLoad : undefined}
            className={place.photo.kind === "website" ? fit.cls : "h-full w-full object-cover"}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <span className="font-serif text-[22px] leading-tight text-[#1a1a1a]">{place.name}</span>
            <i aria-hidden="true" className="mt-2.5 block h-[3px] w-10 rounded-sm bg-[#B74217]" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col px-[18px] pb-[18px] pt-3.5">
        <p className="truncate text-[16px] font-extrabold text-[#1a1a1a]">{place.name}</p>
        {meta && <p className="mt-0.5 truncate text-sm text-[#6b6b6b]">{meta}</p>}
        {place.reactiveFriendly && (
          <span className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E2F0EF] px-2.5 py-1 text-[12px] font-bold text-[#2F6F6C]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3F8C89]" />
            Good for a reactive dog
          </span>
        )}
        {(place.policy || place.amenities.length > 0) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {place.policy && (
              <span className={`rounded-full border px-[11px] py-1 text-xs font-bold ${welcome ? "border-[#96BD99]/50 bg-[#EEF5EE] text-[#3f6b44]" : "border-[#EDE6D6] bg-[#F5F1E9] text-[#1a1a1a]"}`}>
                {place.policy.label}
              </span>
            )}
            {place.amenities.slice(0, 2).map((a) => (
              <span key={a} className="rounded-full border border-[#EDE6D6] bg-[#F5F1E9] px-[11px] py-1 text-xs font-bold text-[#1a1a1a]">{a}</span>
            ))}
          </div>
        )}
      </div>
    </a>
  );
}

function SkeletonCard() {
  return (
    <div className="w-[250px] flex-shrink-0 overflow-hidden rounded-[22px] border border-[#EDE6D6] bg-white">
      <div className="h-[150px] animate-pulse bg-[#F0EADC]" />
      <div className="px-[18px] pb-[18px] pt-3.5">
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#F0EADC]" />
        <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-[#F0EADC]" />
      </div>
    </div>
  );
}

export default function NearbyPlaces() {
  const [data, setData] = useState<Payload | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "empty">("loading");
  const [loc, setLoc] = useState<GeoPoint | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [highlight, setHighlight] = useState(-1);
  const scroller = useRef<HTMLDivElement>(null);
  const debounce = useRef<ReturnType<typeof setTimeout>>();
  const reqSeq = useRef(0);

  // Fetch the carousel for a chosen location, or the IP-geo default when null.
  const load = (point: GeoPoint | null, live = () => true) => {
    setBusy(true);
    const url = point
      ? `/api/places?lat=${point.lat}&lng=${point.lng}&city=${encodeURIComponent(point.label)}`
      : "/api/places";
    fetch(url)
      .then((r) => r.json())
      .then((d: Payload) => {
        if (!live()) return;
        setData(d);
        setPhase(d && Array.isArray(d.places) && d.places.length > 0 ? "ready" : "empty");
        setBusy(false);
      })
      .catch(() => {
        if (!live()) return;
        setBusy(false);
        setErr("Couldn't load places just now. Try again.");
        setPhase((p) => (p === "loading" ? "empty" : p));
      });
  };

  useEffect(() => {
    let alive = true;
    const live = () => alive;
    let saved: GeoPoint | null = null;
    try {
      const raw = localStorage.getItem(SAVED_LOC);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) saved = p;
      }
    } catch {
      saved = null;
    }
    if (saved) setLoc(saved);
    load(saved, live);
    return () => {
      alive = false;
    };
  }, []);

  const apply = (point: GeoPoint | null) => {
    setErr("");
    setSugs([]);
    setHighlight(-1);
    setLoc(point);
    try {
      if (point) localStorage.setItem(SAVED_LOC, JSON.stringify(point));
      else localStorage.removeItem(SAVED_LOC);
    } catch {
      /* storage can be blocked; the location still applies for this visit */
    }
    load(point);
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setErr("Your browser can't share a location. Type a town or postcode instead.");
      return;
    }
    setBusy(true);
    setErr("");
    navigator.geolocation.getCurrentPosition(
      (pos) => apply({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "your location" }),
      () => {
        setBusy(false);
        setErr("Location access was blocked. Type a town or postcode instead.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const closeSugs = () => {
    setSugs([]);
    setHighlight(-1);
  };

  const pick = (s: Suggestion) => {
    setQuery("");
    closeSugs();
    apply(s);
  };

  // Debounced live suggestions as the visitor types.
  const onType = (v: string) => {
    setQuery(v);
    setErr("");
    setHighlight(-1);
    if (debounce.current) clearTimeout(debounce.current);
    const q = v.trim();
    if (q.length < 2) {
      setSugs([]);
      return;
    }
    debounce.current = setTimeout(async () => {
      const seq = ++reqSeq.current;
      const list = await suggestUK(q);
      if (seq === reqSeq.current) setSugs(list);
    }, 220);
  };

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (highlight >= 0 && sugs[highlight]) return pick(sugs[highlight]);
    if (sugs[0]) return pick(sugs[0]);
    const q = query.trim();
    if (!q) return;
    setBusy(true);
    setErr("");
    const point = await geocodeUK(q);
    if (!point) {
      setBusy(false);
      setErr(`Couldn't find "${q}". Try a UK town or postcode.`);
      return;
    }
    setQuery("");
    apply(point);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && sugs.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % sugs.length);
    } else if (e.key === "ArrowUp" && sugs.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? sugs.length - 1 : h - 1));
    } else if (e.key === "Escape") {
      closeSugs();
    }
  };

  // Only the plain IP-geo view with nothing to show is hidden entirely; once a
  // visitor has set a location, keep the controls so they can change it again.
  if (phase === "empty" && !loc && !busy) return null;

  const label = loc?.label || (data?.city && data.city !== "you" ? data.city : "you");
  const scrollBy = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * 280, behavior: "smooth" });

  return (
    <section className="bg-white pt-16 md:pt-20 pb-8 md:pb-10">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#1a1a1a] md:text-3xl">
            Dog-friendly places near <span className="text-[#B74217]">{label}</span>
          </h2>
          <div className="hidden flex-shrink-0 gap-2 md:flex">
            <button type="button" aria-label="Scroll left" onClick={() => scrollBy(-1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EDE6D6] bg-white text-[#1a1a1a] transition hover:border-[#B74217]/40 hover:text-[#B74217]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="Scroll right" onClick={() => scrollBy(1)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EDE6D6] bg-white text-[#1a1a1a] transition hover:border-[#B74217]/40 hover:text-[#B74217]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>

        {/* Set your location for a better result */}
        <div className="mb-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={useMyLocation}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE6D6] bg-white px-3.5 py-2 text-sm font-semibold text-[#1a1a1a] transition hover:border-[#B74217]/40 hover:text-[#B74217] disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.5-7-11a7 7 0 0114 0c0 4.5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            Use my location
          </button>
          <form onSubmit={onSearch} className="flex items-center gap-2">
            <div className="relative">
              <input
                value={query}
                onChange={(e) => onType(e.target.value)}
                onKeyDown={onKeyDown}
                onBlur={() => setTimeout(closeSugs, 150)}
                placeholder="Town or postcode"
                aria-label="Town or postcode"
                autoComplete="off"
                role="combobox"
                aria-expanded={sugs.length > 0}
                aria-controls="nearby-suggestions"
                className="w-44 rounded-full border border-[#EDE6D6] bg-white px-4 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9a948a] focus:border-[#B74217]/40 focus:outline-none sm:w-56"
              />
              {sugs.length > 0 && (
                <ul id="nearby-suggestions" role="listbox" className="absolute left-0 top-[calc(100%+6px)] z-20 w-[260px] overflow-hidden rounded-2xl border border-[#EDE6D6] bg-white py-1 shadow-[0_8px_28px_rgba(0,0,0,0.12)]">
                  {sugs.map((s, i) => (
                    <li key={`${s.label}-${s.lat}-${i}`} role="option" aria-selected={i === highlight}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pick(s);
                        }}
                        onMouseEnter={() => setHighlight(i)}
                        className={`flex w-full flex-col items-start px-4 py-2 text-left ${i === highlight ? "bg-[#FAF6EC]" : ""}`}
                      >
                        <span className="text-sm font-semibold text-[#1a1a1a]">{s.label}</span>
                        {s.sub && <span className="text-xs text-[#6b6b6b]">{s.sub}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button type="submit" disabled={busy} className="rounded-full bg-[#B74217] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#9d3814] disabled:opacity-50">
              Go
            </button>
          </form>
          {loc && (
            <button type="button" onClick={() => apply(null)} className="text-sm font-semibold text-[#6b6b6b] underline underline-offset-2 hover:text-[#B74217]">
              Use my area instead
            </button>
          )}
        </div>
        {err && <p className="mb-5 -mt-2 text-sm text-[#B74217]">{err}</p>}

        {phase === "empty" ? (
          <p className="py-6 text-[#6b6b6b]">
            No dog-friendly places found near <span className="font-semibold text-[#1a1a1a]">{label}</span> yet. Try another town or postcode.
          </p>
        ) : (
          <div ref={scroller} className={`flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${busy ? "opacity-60" : ""}`}>
            {phase === "loading" || (busy && !data)
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
              : data!.places.map((p) => <Card key={p.id} place={p} />)}
          </div>
        )}

        <p className="mt-4 text-sm text-[#6b6b6b]">
          Checked for dog policies, not just a sticker in the window. Opening times and Mylo's verdict are in the app.
        </p>
      </div>
    </section>
  );
}
