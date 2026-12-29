import { useEffect, useRef, useState } from "react";
import { useDownloadHref, trackDownloadClick } from "../lib/platform";

// An interactive, in-phone "Ask Mylo" demo for the Meet Mylo block: a faithful
// rebuild of the app's Ask Mylo screen that plays a real search (tap a prompt →
// Mylo types → replies → drops a result card). It auto-plays one search when it
// scrolls into view, then the other prompts stay tappable. Tapping the composer
// nudges to download.
//
// Honesty: every venue, rating and amenity below is a real row from the BarkFind
// directory (places around Bristol / Weston-super-Mare), pulled on 29 Nov 2026.
// The panel is labelled an example, and the app's own AI caveat stays on screen.
// Where a place has no BarkFind paw rating yet, the card shows only the Google
// rating rather than inventing one.

type Place = {
  name: string;
  img: string; // the venue's or org's own photo (or a credited Geograph photo)
  credit?: string; // photo credit, shown on the thumbnail (required for Geograph)
  bf?: number; // BarkFind paw rating, omitted where the real row has none
  google: number;
  dist: string; // illustrative, like any "near me" result
  amenities: string[];
  rule?: string; // a council/seasonal dog rule, shown as a teal pill
};

type Demo = { q: string; a: string; influence?: string; place: Place };

// Every place here has a BarkFind paw rating and a real photo. Ratings and
// amenities are the live directory values (pulled 29 Nov 2026).
const DEMOS: Demo[] = [
  {
    q: "A dog-friendly pub for Sunday lunch",
    a: "The Windmill Inn at Portishead is set up for it: dogs welcome throughout, water bowls out and treats at the bar. Worth booking a table for a Sunday.",
    place: {
      name: "The Windmill Inn, Portishead",
      img: "https://www.thewindmillinn.org/-/media/sites/pubs-and-hotels/w/the-windmill-portishead-_-p179/images/2022-site-migration/heroes/hero-mobile.jpg",
      bf: 4.5, google: 4.2, dist: "0.8 mi", amenities: ["Dogs throughout", "Water bowls", "Treats"],
    },
  },
  {
    q: "A secure field for my reactive dog",
    a: "For a reactive dog, a secure field takes the pressure off. Woof Hall near Highbridge is fully fenced with an off-lead area and fresh water, so you get it to yourselves and nothing appears round a corner.",
    influence:
      "Because you said reactive, I skipped the busy parks and went to a private, fully fenced field where no other dog can turn up.",
    place: {
      name: "Woof Hall & Dog Field",
      img: "https://static.wixstatic.com/media/1e4e65_501b9cdf3b534775b9d3b11f99f5dd02~mv2.jpg/v1/fit/w_360,h_360,al_c/1e4e65_501b9cdf3b534775b9d3b11f99f5dd02~mv2.jpg",
      bf: 4.8, google: 4.8, dist: "1.4 mi", amenities: ["Fully fenced", "Off-lead", "Fresh water"],
    },
  },
  {
    q: "Off-lead woods for a long walk",
    a: "Weston Woods is a local favourite: open woodland above the seafront with off-lead trails, plenty of shade on a warm day and a car park up the top.",
    place: {
      name: "Weston Woods",
      img: "https://kwwnwniyijeuorpbyvmn.supabase.co/storage/v1/object/public/location-photos/geograph/f87a2dd1-7cc0-46d4-a5bc-809e1a349d2f.jpg?v=1788099262577",
      credit: "Oliver Mills · CC BY-SA",
      bf: 4.9, google: 4.8, dist: "0.6 mi", amenities: ["Off-lead", "Shaded", "Car park"],
    },
  },
  {
    q: "Dog-friendly brunch, nothing fussy",
    a: "The Boathouse at Uphill does a proper dog-friendly brunch, there's a dog menu and puppuccinos, plus water bowls and treats. Relaxed rather than fussy.",
    place: {
      name: "The Boathouse Uphill",
      img: "https://static.wixstatic.com/media/c9a67c_41075a480803456c9f6f2e40902f1d16~mv2.jpg/v1/fit/w_360,h_360,al_c/c9a67c_41075a480803456c9f6f2e40902f1d16~mv2.jpg",
      bf: 4.4, google: 4.5, dist: "0.9 mi", amenities: ["Dog menu", "Puppuccinos", "Water bowls"],
    },
  },
  {
    q: "A dog-friendly beach my dog can run on",
    a: "Lantic Bay is a stunning National Trust cove, a steep walk down to quiet sand with dogs welcome. Keep them under control near the cliff path and you've got the place to yourselves.",
    place: {
      name: "National Trust - Lantic Bay",
      img: "https://nt.global.ssl.fastly.net/binaries/content/gallery/website/national/regions/cornwall/places/lantivet-bay/library/view-over-lantivet-bay-pencarrow-head-cornwall-1361158.jpg?auto=webp&width=480&crop=16:9",
      bf: 4.0, google: 4.6, dist: "2.1 mi", amenities: ["Car park"], rule: "Keep dogs under control",
    },
  },
];

const INTRO =
  "Hi, I'm Mylo. Tell me the kind of dog-friendly place you're after, like a quiet pub with a garden or a cafe that lets big dogs inside, and I'll find the one that fits.";

// ─── tiny icon set (Lucide-style) ───
const Ic = ({ d, size = 20, fill = "none" }: { d: string; size?: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={fill === "none" ? "currentColor" : "none"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const PawGlyph = ({ size = 22, color = "currentColor" }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
    <circle cx="5.5" cy="11" r="2.1" /><circle cx="9.5" cy="6.5" r="2.1" /><circle cx="14.5" cy="6.5" r="2.1" /><circle cx="18.5" cy="11" r="2.1" />
    <path d="M12 12.2c-2.5 0-4.6 1.7-5.3 3.9-.5 1.6.7 3.1 2.4 3.1.9 0 1.7-.4 2.9-.4s2 .4 2.9.4c1.7 0 2.9-1.5 2.4-3.1-.7-2.2-2.8-3.9-5.2-3.9z" />
  </svg>
);
const GoogleG = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z" />
    <path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3C3.7 21.5 7.6 24 12 24z" />
    <path fill="#FBBC05" d="M5.6 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.7l3.8-3z" />
    <path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 1.2 15.1 0 12 0 7.6 0 3.7 2.5 1.8 6.1l3.8 3C6.5 6.7 9 4.8 12 4.8z" />
  </svg>
);

// The venue's own website photo, hotlinked with no referrer (same as the venue
// pages). If it fails to load, fall back to a branded cream tile with the name.
function PlacePhoto({ place }: { place: Place }) {
  const [failed, setFailed] = useState(false);
  if (!place.img || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F5F1E9] px-1.5 text-center">
        <span className="line-clamp-3 font-serif text-[11px] leading-tight text-[#1a1a1a]">{place.name}</span>
      </div>
    );
  }
  return (
    <>
      <img
        src={place.img}
        alt={place.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      {place.credit && (
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/45 px-1 py-px text-[7px] leading-tight text-white/95">
          {place.credit}
        </span>
      )}
    </>
  );
}

type Msg =
  | { role: "mylo-intro" }
  | { role: "user"; text: string }
  | { role: "typing" }
  | { role: "mylo"; demo: Demo };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

export default function MyloDemo() {
  const downloadHref = useDownloadHref();
  const reduced = useReducedMotion();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "mylo-intro" }]);
  const [asked, setAsked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [influenceOpen, setInfluenceOpen] = useState<number | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [nudge, setNudge] = useState(false);
  const [started, setStarted] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const nudgeTimer = useRef<number>();

  const scrollDown = () => {
    const s = scrollerRef.current;
    if (s) s.scrollTop = s.scrollHeight;
  };
  useEffect(() => { scrollDown(); }, [msgs, influenceOpen]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); clearTimeout(nudgeTimer.current); }, []);

  function ask(i: number) {
    if (busy || asked.has(i)) return;
    setAsked((prev) => new Set(prev).add(i));
    const demo = DEMOS[i];
    if (reduced) {
      // No animation: show the exchange resolved.
      setMsgs((m) => [...m, { role: "user", text: demo.q }, { role: "mylo", demo }]);
      return;
    }
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: demo.q }, { role: "typing" }]);
    const t = window.setTimeout(() => {
      setMsgs((m) => {
        const next = m.slice();
        const ti = next.findIndex((x) => x.role === "typing");
        if (ti >= 0) next[ti] = { role: "mylo", demo };
        return next;
      });
      setBusy(false);
    }, 1050);
    timers.current.push(t);
  }

  // Auto-play the first search once, when scrolled into view.
  useEffect(() => {
    if (started) return;
    const node = rootRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
          // Only once the phone is well in view, and after a pause so the intro
          // is read first, does the first search play. Otherwise it's been and
          // gone before you arrive at it.
          const t = window.setTimeout(() => ask(0), reduced ? 0 : 2000);
          timers.current.push(t);
        }
      },
      { threshold: 0.66 }
    );
    io.observe(node);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, reduced]);

  function showNudge() {
    setNudge(true);
    clearTimeout(nudgeTimer.current);
    nudgeTimer.current = window.setTimeout(() => setNudge(false), 3400);
  }

  const remaining = DEMOS.map((_, i) => i).filter((i) => !asked.has(i));
  const showPrompts = !busy && remaining.length > 0;
  // After the one auto-played search, draw a tap cue on the first prompt so it's
  // clear the demo is interactive. Drops once the viewer taps one themselves.
  const showTapCue = !reduced && asked.size === 1 && !busy && remaining.length > 0;

  return (
    <div ref={rootRef} className="flex flex-col items-center gap-4">
      <style>{`@keyframes myloFlash{0%,100%{background-color:#1a1a1a;transform:scale(1)}50%{background-color:#B74217;transform:scale(1.06)}}@keyframes myloFlashBg{0%,100%{background-color:#1a1a1a}50%{background-color:#B74217}}`}</style>
      {/* Phone: light titanium iPhone frame, matching the app mockups elsewhere
          on the site (the "iPhone 16 Light" exports). */}
      {/* The real iPhone frame used across the site (public/media/hero-mockup.png),
          with the live Ask Mylo screen overlaid exactly on its screen area, so the
          demo wears the same device as the hero and showcase mockups. */}
      <div className="relative w-[320px] max-w-full flex-shrink-0 drop-shadow-[0_30px_45px_rgba(40,24,8,0.28)]">
        <img src="/media/hero-mockup.png" alt="" aria-hidden="true" draggable={false} className="block w-full select-none" />
        <div
          className="absolute flex flex-col overflow-hidden bg-white font-sans text-[#212121]"
          style={{ left: "3.9%", right: "3.9%", top: "1.55%", bottom: "1.55%", borderRadius: "11% / 5.3%" }}
        >
          {/* Render the screen 11% larger, then scale to 0.9, so everything is
              ~10% smaller and more of the chat fits on screen. */}
          <div className="relative flex flex-col" style={{ width: "111.112%", height: "111.112%", transform: "scale(0.9)", transformOrigin: "top left" }}>
            {/* Dynamic island */}
            <div className="absolute left-1/2 top-[11px] z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
            {/* status bar */}
            <div className="flex items-center justify-between bg-white px-6 pb-1.5 pt-3">
              <span className="text-[14px] font-extrabold tracking-tight text-[#1a1a1a]">9:41</span>
              <span className="flex items-center gap-1.5 text-[#1a1a1a]">
                <svg width="17" height="11" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="7" width="3" height="5" rx="1" fill="currentColor" /><rect x="5" y="4.5" width="3" height="7.5" rx="1" fill="currentColor" /><rect x="10" y="2" width="3" height="10" rx="1" fill="currentColor" /><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" /></svg>
                <svg width="24" height="12" viewBox="0 0 26 13" aria-hidden="true"><rect x=".6" y=".6" width="21.5" height="11.8" rx="3.2" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2.2" y="2.2" width="16" height="8.6" rx="1.8" fill="currentColor" /><rect x="23.4" y="4" width="1.8" height="5" rx="1" fill="currentColor" fillOpacity=".4" /></svg>
              </span>
            </div>
            {/* header */}
            <div className="relative flex items-center justify-center border-b border-black/[0.05] bg-white px-4 pb-3 pt-1">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#B74217] text-white"><PawGlyph size={26} color="#fff" /></span>
                <span className="font-serif text-[19px] leading-tight text-[#2F2F2F]">Mylo</span>
              </div>
              <button type="button" onClick={() => { timers.current.forEach(clearTimeout); setMsgs([{ role: "mylo-intro" }]); setAsked(new Set()); setBusy(false); setInfluenceOpen(null); }} aria-label="New chat" className="absolute right-3 top-2 p-2 text-[#585858]">
                <Ic d="M3 2v6h6M3 13a9 9 0 1 0 3-7.7L3 8" size={18} />
              </button>
            </div>
            {/* AI caveat */}
            <div className="flex items-center justify-center gap-1.5 border-b border-black/[0.05] bg-[#FAFAF7] px-3 py-1.5 text-[10.5px] font-medium text-[#585858]">
              <Ic d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 16v-4M12 8h.01" size={13} />
              Mylo is AI-generated. Always check with the venue.
            </div>

            {/* thread */}
            <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex flex-col gap-3" role="log" aria-live="polite">
                {msgs.map((m, i) => {
                  if (m.role === "mylo-intro") {
                    return (
                      <div key={i} className="flex items-start gap-2 self-start" style={{ maxWidth: "90%" }}>
                        <span className="mt-0.5 grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#FAEFD1]"><PawGlyph size={20} color="#B74217" /></span>
                        <div className="rounded-2xl rounded-tl-md bg-[#F4F1EA] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#2F2F2F]">{INTRO}</div>
                      </div>
                    );
                  }
                  if (m.role === "user") {
                    return (
                      <div key={i} className="flex justify-end">
                        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#B74217] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white">{m.text}</div>
                      </div>
                    );
                  }
                  if (m.role === "typing") {
                    return (
                      <div key={i} className="flex items-center gap-2 self-start py-1 pl-1 text-[#888]">
                        <span className="mt-0.5 grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#FAEFD1]"><PawGlyph size={20} color="#B74217" /></span>
                        <span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#888] [animation-delay:0ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#888] [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#888] [animation-delay:300ms]" /></span>
                      </div>
                    );
                  }
                  // mylo answer + optional influence + result card
                  const { demo } = m;
                  const p = demo.place;
                  const isSaved = saved.has(p.name);
                  return (
                    <div key={i} className="flex flex-col gap-2">
                      <div className="flex items-start gap-2 self-start" style={{ maxWidth: "90%" }}>
                        <span className="mt-0.5 grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#FAEFD1]"><PawGlyph size={20} color="#B74217" /></span>
                        <div className="rounded-2xl rounded-tl-md bg-[#F4F1EA] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#2F2F2F]">
                          {demo.a}
                          <p className="mt-2 text-[10.5px] leading-snug text-[#888]">Mylo can be wrong, so check with the venue before you go.</p>
                        </div>
                      </div>

                      {demo.influence && (
                        <div className="overflow-hidden rounded-[14px] border border-[#4FA4A1]/25 bg-white">
                          <button type="button" aria-expanded={influenceOpen === i} onClick={() => setInfluenceOpen((v) => (v === i ? null : i))} className="flex w-full items-center justify-between gap-2 bg-[#4FA4A1]/[0.08] px-2.5 py-2 text-left text-[11.5px] font-bold">
                            <span className="flex min-w-0 items-center gap-2"><span className="grid h-5 w-5 flex-shrink-0 place-items-center rounded-full bg-[#4FA4A1] text-white"><Ic d="M10 5 8 3 5 5l-.9 4.3M14 5l2-2 3 2 .9 4.3M4.1 9.3 4 14l2 2v4h3v-3h6v3h3v-5l2-1-.1-4.7" size={12} /></span>Why this pick?</span>
                            <span className={`text-[#4FA4A1] transition-transform ${influenceOpen === i ? "rotate-90" : ""}`}><Ic d="m9 18 6-6-6-6" size={15} /></span>
                          </button>
                          {influenceOpen === i && <div className="px-2.5 py-2 text-[11.5px] leading-snug text-[#595959]">{demo.influence}</div>}
                        </div>
                      )}

                      {/* result card: full width (like the app), one-line name,
                          distance only, so nothing wraps awkwardly. */}
                      <div className="flex gap-2.5 rounded-2xl bg-white p-2.5 shadow-[0_10px_25px_rgba(55,55,55,0.18)]">
                        <div className="relative h-[72px] w-[72px] flex-shrink-0 overflow-hidden rounded-xl bg-[#F5F1E9]">
                          <PlacePhoto place={p} />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex items-start gap-1.5">
                            <h3 className="min-w-0 flex-1 truncate text-[15px] font-extrabold leading-tight text-[#212121]">{p.name}</h3>
                            <button type="button" aria-label="Save" aria-pressed={isSaved} onClick={() => setSaved((s) => { const n = new Set(s); n.has(p.name) ? n.delete(p.name) : n.add(p.name); return n; })} className={`-mt-0.5 grid h-[28px] w-[28px] flex-shrink-0 place-items-center rounded-full bg-[#EEE] ${isSaved ? "text-[#B74217]" : "text-[#595959]"}`}>
                              <Ic d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" size={14} fill={isSaved ? "currentColor" : "none"} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-[13px] text-[#585858]">
                            {p.bf != null && (
                              <>
                                <span className="flex items-center gap-1.5"><span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#EEE]"><PawGlyph size={14} color="#B74217" /></span>{p.bf.toFixed(1)}</span>
                                <span className="h-[18px] w-px bg-[#CBCBCB]" />
                              </>
                            )}
                            <span className="flex items-center gap-1.5"><span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#EEE]"><GoogleG /></span>{p.google.toFixed(1)}</span>
                            <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-[12px] text-[#595959]"><Ic d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" size={12} />{p.dist}</span>
                          </div>
                          <div className="flex gap-1.5 overflow-hidden">
                            {p.rule && <span className="flex-shrink-0 whitespace-nowrap rounded-full bg-[#E6F2F1] px-2 py-1 text-[11px] font-bold text-[#2c6f6c]">{p.rule}</span>}
                            {p.amenities.map((a) => <span key={a} className="flex-shrink-0 whitespace-nowrap rounded-full bg-[#EEE] px-2 py-1 text-[11px] font-medium text-[#595959]">{a}</span>)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {showPrompts && (
                  <div className="pt-0.5">
                    {showTapCue ? (
                      <div className="mb-2.5 flex justify-center">
                        <span className="relative rounded-full px-3.5 py-1.5 text-[11px] font-bold text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)] [animation:myloFlash_1.2s_ease-in-out_infinite]">
                          Tap a question to see Mylo answer
                          <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 [animation:myloFlashBg_1.2s_ease-in-out_infinite]" />
                        </span>
                      </div>
                    ) : (
                      <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-bold text-[#B74217]">
                        <Ic d="M9 11.5V5.5a1.5 1.5 0 0 1 3 0v6M12 8.5a1.5 1.5 0 0 1 3 0v3M15 9.5a1.5 1.5 0 0 1 3 0v4a5 5 0 0 1-5 5h-1.5a5 5 0 0 1-3.6-1.5l-3-3a1.6 1.6 0 0 1 2.3-2.2l1.3 1.2" size={13} />
                        {asked.size === 0 ? "Tap a question to try Mylo" : "Your turn, tap any question"}
                      </p>
                    )}
                    <div className="flex flex-col gap-1.5">
                      {remaining.map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => ask(idx)}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-[#B74217]/30 bg-[#FAEFD1] px-3 py-2.5 text-left text-[13px] font-semibold text-[#B74217] shadow-[0_1px_2px_rgba(183,66,23,0.1)] transition hover:bg-[#FBF3DD] active:scale-[0.97]"
                        >
                          <span>{DEMOS[idx].q}</span>
                          <Ic d="m9 18 6-6-6-6" size={15} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* composer */}
            <div className="border-t border-black/[0.05] bg-white px-3 pb-3 pt-2.5">
              <div
                role="button"
                tabIndex={0}
                onClick={showNudge}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showNudge(); } }}
                className="flex cursor-pointer items-center gap-2 rounded-2xl border border-black/10 py-2 pl-3.5 pr-2"
              >
                <span className="flex-1 text-[13px] text-[#888]">Ask Mylo anything…</span>
                <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-[#B74217] text-white"><Ic d="m22 2-7 20-4-9-9-4ZM22 2 11 13" size={15} /></span>
              </div>
            </div>

            {/* download nudge */}
            <div className={`pointer-events-none absolute inset-x-3 bottom-[74px] z-20 flex items-center gap-3 rounded-2xl bg-[#1a1a1a] px-4 py-3 text-white shadow-[0_20px_40px_-18px_rgba(0,0,0,.6)] transition-all ${nudge ? "pointer-events-auto translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>
              <span className="flex-shrink-0"><PawGlyph size={26} color="#fff" /></span>
              <div className="min-w-0">
                <b className="block text-[13px]">Ask Mylo your own</b>
                <a href={downloadHref} onClick={() => trackDownloadClick(downloadHref, "body")} className="text-[12px] leading-snug text-white/80 underline-offset-2 hover:underline">Get the free app to search 45,000+ dog-friendly places near you.</a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-sm font-semibold text-[#585858]">
        Go on, tap a question and Mylo answers. Real places from the BarkFind directory.
      </p>
    </div>
  );
}
