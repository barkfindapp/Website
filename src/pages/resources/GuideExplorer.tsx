import { useState } from "react";
import { groupByCounty, slug, type Guide } from "./data";
import { GuideCard, plural } from "./parts";
import { Chip, Lu } from "../../components/chips";

// The faceted town-guide explorer: a persistent left rail (reactive toggle,
// multi-select Region and Highlight facets with live counts, clear-all) over a
// results grid with a sort control and removable active-filter chips. Shared by
// /discover (Town guides tab) and /dog-friendly. The text query is owned by the
// caller and passed in, so each page keeps its own search box.

const HIGHLIGHT_ORDER = ["Beaches", "Woodland", "Parks", "Walks", "Pubs", "Cafes", "Restaurants", "Places to stay"];
const isReactive = (g: Guide) => g.places.some((p) => p.reactiveFriendly);
type Sort = "county" | "az" | "places";

function readParam(name: string) {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(name) || "";
}
function readList(name: string) {
  return readParam(name).split(",").map((s) => s.trim()).filter(Boolean);
}
function writeParam(name: string, value: string) {
  try {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(name, value);
    else params.delete(name);
    const q = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
  } catch {
    /* the filter still works without the URL */
  }
}

const Tick = () => (
  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 13l4 4L19 7" />
  </svg>
);

export default function GuideExplorer({ guides, query }: { guides: Guide[]; query: string }) {
  const countyOpts = groupByCounty(guides).map(({ county }) => ({ name: county, s: slug(county) }));
  const highlightOpts = HIGHLIGHT_ORDER.filter((h) => guides.some((g) => g.highlights.includes(h))).map((h) => ({ name: h, s: slug(h) }));
  // Only offer the reactive toggle when some, but not all, guides qualify: a
  // filter that keeps everything (or nothing) is noise.
  const hasReactive = guides.some(isReactive) && !guides.every(isReactive);

  const validSlugs = (list: string[], opts: { s: string }[]) => list.filter((v) => opts.some((o) => o.s === v));
  const [regions, setRegions] = useState<string[]>(() => validSlugs(readList("area"), countyOpts));
  const [hls, setHls] = useState<string[]>(() => validSlugs(readList("highlight"), highlightOpts));
  const [reactive, setReactive] = useState(() => hasReactive && readParam("reactive") === "1");
  const [sort, setSort] = useState<Sort>(() => {
    const s = readParam("sort");
    return s === "az" || s === "places" ? s : "county";
  });
  const [open, setOpen] = useState(false); // mobile facet panel

  const q = query.trim().toLowerCase();
  type Filters = { regions: string[]; hls: string[]; reactive: boolean };
  const pass = (g: Guide, over: Partial<Filters> = {}) => {
    const f: Filters = { regions, hls, reactive, ...over };
    if (q && !`${g.town} ${g.county}`.toLowerCase().includes(q)) return false;
    if (f.reactive && !isReactive(g)) return false;
    if (f.regions.length && !f.regions.includes(slug(g.county))) return false;
    if (f.hls.length && !f.hls.some((h) => g.highlights.map(slug).includes(h))) return false;
    return true;
  };

  const list = guides.filter((g) => pass(g));
  const activeCount = regions.length + hls.length + (reactive ? 1 : 0);

  const toggle = (
    arr: string[],
    set: (v: string[]) => void,
    param: string,
    value: string
  ) => {
    const next = arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value];
    set(next);
    writeParam(param, next.join(","));
  };
  const clearAll = () => {
    setRegions([]);
    setHls([]);
    setReactive(false);
    writeParam("area", "");
    writeParam("highlight", "");
    writeParam("reactive", "");
  };

  // ── Facet row ──
  function FacetRow({ label, count, on, active }: { label: string; count: number; on: () => void; active: boolean }) {
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={active}
        onClick={on}
        disabled={count === 0 && !active}
        className={`flex w-full items-center gap-2.5 py-1.5 text-left text-sm transition ${
          active ? "font-bold text-[#1a1a1a]" : count === 0 ? "text-[#b8afa0]" : "text-[#444] hover:text-[#1a1a1a]"
        }`}
      >
        <span
          className={`grid h-[18px] w-[18px] flex-shrink-0 place-items-center rounded-md border transition ${
            active ? "border-[#B74217] bg-[#B74217] text-white" : "border-[#d8cfbd] bg-white text-transparent"
          }`}
        >
          <Tick />
        </span>
        <span className="flex-1">{label}</span>
        <span className="text-xs font-semibold tabular-nums text-[#8a8275]">{count}</span>
      </button>
    );
  }

  const rail = (
    <div className="flex flex-col gap-6">
      {hasReactive && (
        <button
          type="button"
          aria-pressed={reactive}
          onClick={() => {
            const v = !reactive;
            setReactive(v);
            writeParam("reactive", v ? "1" : "");
          }}
          className="inline-flex self-start rounded-full transition hover:opacity-90"
        >
          <Chip
            label="Good for reactive dogs"
            cat="teal"
            selected={reactive}
            icon={<Lu><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" /></Lu>}
          />
        </button>
      )}

      {countyOpts.length > 1 && (
        <div>
          <h4 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#8a8275]">Region</h4>
          <div className="flex flex-col">
            {countyOpts.map((c) => {
              const count = guides.filter((g) => slug(g.county) === c.s && pass(g, { regions: [] })).length;
              return (
                <FacetRow
                  key={c.s}
                  label={c.name}
                  count={count}
                  active={regions.includes(c.s)}
                  on={() => toggle(regions, setRegions, "area", c.s)}
                />
              );
            })}
          </div>
        </div>
      )}

      {highlightOpts.length > 1 && (
        <div>
          <h4 className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#8a8275]">Highlights</h4>
          <div className="flex flex-col">
            {highlightOpts.map((h) => {
              const count = guides.filter((g) => g.highlights.map(slug).includes(h.s) && pass(g, { hls: [] })).length;
              return (
                <FacetRow
                  key={h.s}
                  label={h.name}
                  count={count}
                  active={hls.includes(h.s)}
                  on={() => toggle(hls, setHls, "highlight", h.s)}
                />
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={clearAll}
        disabled={activeCount === 0}
        className="self-start text-sm font-bold text-[#B74217] transition enabled:hover:underline disabled:text-[#b8afa0]"
      >
        Clear all filters
      </button>
    </div>
  );

  // ── Active-filter chips ──
  const chips: { label: string; remove: () => void }[] = [];
  regions.forEach((s) => {
    const name = countyOpts.find((c) => c.s === s)?.name || s;
    chips.push({ label: name, remove: () => toggle(regions, setRegions, "area", s) });
  });
  hls.forEach((s) => {
    const name = highlightOpts.find((h) => h.s === s)?.name || s;
    chips.push({ label: name, remove: () => toggle(hls, setHls, "highlight", s) });
  });
  if (reactive)
    chips.push({
      label: "Good for reactive dogs",
      remove: () => {
        setReactive(false);
        writeParam("reactive", "");
      },
    });

  // ── Results ──
  const grid = "grid gap-[18px] grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";
  let results: React.ReactNode;
  if (!list.length) {
    results = <p className="py-10 text-[#585858]">No town guide matches those filters yet.</p>;
  } else if (sort === "county") {
    results = (
      <div className="flex flex-col gap-8">
        {groupByCounty(list).map(({ county, items }) => (
          <section key={county}>
            <div className="mb-3 flex items-baseline gap-2.5 border-b border-[#EDE6D6] pb-2">
              <h3 className="font-serif text-xl text-[#1a1a1a]">{county}</h3>
              <span className="text-xs font-semibold text-[#8a8275]">{plural(items.length, "guide")}</span>
            </div>
            <ul className={grid}>
              {items.map((g) => (
                <li key={g.slug}>
                  <GuideCard guide={g} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  } else {
    const sorted = [...list].sort((a, b) =>
      sort === "az" ? a.town.localeCompare(b.town, "en-GB") : b.venueCount - a.venueCount
    );
    results = (
      <ul className={grid}>
        {sorted.map((g) => (
          <li key={g.slug}>
            <GuideCard guide={g} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="mt-6 lg:grid lg:grid-cols-[244px_1fr] lg:gap-10">
      {/* Rail: sticky on desktop, collapsible panel on mobile */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#EDE6D6] bg-white px-4 py-2 text-sm font-bold text-[#1a1a1a] lg:hidden"
        >
          Filters
          {activeCount > 0 && <span className="rounded-full bg-[#B74217] px-1.5 text-xs text-white">{activeCount}</span>}
        </button>
        <div className={`${open ? "block" : "hidden"} rounded-2xl border border-[#EDE6D6] bg-white p-4 lg:block lg:border-0 lg:bg-transparent lg:p-0`}>
          {rail}
        </div>
      </aside>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-serif text-xl text-[#1a1a1a]">
            {list.length} <span className="font-sans text-sm font-semibold text-[#8a8275]">{list.length === 1 ? "town guide" : "town guides"}</span>
          </p>
          <label className="inline-flex items-center gap-2 text-sm">
            <span className="font-semibold text-[#6b6b6b]">Sort</span>
            <span className="relative inline-flex">
              <select
                value={sort}
                onChange={(e) => {
                  const v = e.target.value as Sort;
                  setSort(v);
                  writeParam("sort", v === "county" ? "" : v);
                }}
                className="appearance-none rounded-full border border-[#d8cfbd] bg-white py-1.5 pl-3.5 pr-9 text-sm font-bold text-[#1a1a1a] focus:border-[#B74217] focus:outline-none"
              >
                <option value="county">Group by county</option>
                <option value="az">Town A–Z</option>
                <option value="places">Most places</option>
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6b6b6b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </label>
        </div>

        {chips.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.remove}
                className="group inline-flex items-center gap-1.5 rounded-full border border-[#d8cfbd] bg-[#F5F1E9] py-1 pl-3 pr-1.5 text-sm font-bold text-[#1a1a1a]"
              >
                {c.label}
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[#6b6b6b] transition group-hover:bg-[#B74217] group-hover:text-white">
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </span>
              </button>
            ))}
          </div>
        )}

        {results}
      </div>
    </div>
  );
}
