import { useEffect, useRef, useState } from "react";
import { useDownloadHref } from "../lib/platform";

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
  kind: "cafe" | "pub" | "field" | "brunch";
  area: string;
  bf?: number; // BarkFind paw rating, omitted where the real row has none
  google: number;
  dist: string; // illustrative, like any "near me" result
  amenities: string[];
};

type Demo = { q: string; a: string; influence?: string; place: Place };

const DEMOS: Demo[] = [
  {
    q: "A cafe where a big dog can settle inside",
    a: "Stones Cafe in Weston is a good shout. It has an indoor dog zone away from the counter, so a bigger dog can settle inside, with water bowls and treats kept behind the bar.",
    influence:
      "You wanted a larger dog settling indoors, so I leaned to places with a proper indoor dog area, not just 'dogs allowed'.",
    place: { name: "Stones Cafe", kind: "cafe", area: "Weston-super-Mare", bf: 4.1, google: 4.4, dist: "0.5 mi", amenities: ["Indoor dog zone", "Water bowls", "Treats"] },
  },
  {
    q: "A dog-friendly pub for Sunday lunch",
    a: "The Windmill Inn at Portishead is set up for it: dogs welcome throughout, water bowls out and treats at the bar. Worth booking a table for a Sunday.",
    place: { name: "The Windmill Inn, Portishead", kind: "pub", area: "Portishead", bf: 4.5, google: 4.2, dist: "0.8 mi", amenities: ["Dogs throughout", "Water bowls", "Treats"] },
  },
  {
    q: "A secure field for my reactive dog",
    a: "For a reactive dog, a secure field takes the pressure off. Nailsea & Backwell is fully fenced with an off-lead area, so you get it to yourselves and nothing appears round a corner.",
    influence:
      "Because you said reactive, I skipped the busy parks and went to a private, fully fenced field where no other dog can turn up.",
    place: { name: "Nailsea & Backwell Secure Dog Field", kind: "field", area: "Nailsea", google: 4.8, dist: "1.4 mi", amenities: ["Fully fenced", "Off-lead"] },
  },
  {
    q: "Dog-friendly brunch, nothing fussy",
    a: "The Boathouse at Uphill does a proper dog-friendly brunch, there's a dog menu and puppuccinos, plus water bowls and treats. Relaxed rather than fussy.",
    place: { name: "The Boathouse Uphill", kind: "brunch", area: "Weston-super-Mare", bf: 4.4, google: 4.5, dist: "0.6 mi", amenities: ["Dog menu", "Puppuccinos", "Water bowls"] },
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

// Muted brand-tone placeholder "photo" per category (no stock imagery claims).
const PHOTO: Record<Place["kind"], [string, string]> = {
  cafe: ["#b79a72", "#8a6f4e"],
  pub: ["#8a9a7d", "#5f6e52"],
  field: ["#86a081", "#5d7a58"],
  brunch: ["#c2a06f", "#8a6f4e"],
};
function PlacePhoto({ kind }: { kind: Place["kind"] }) {
  const [a, b] = PHOTO[kind];
  const id = `mg-${kind}`;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="h-full w-full" style={{ filter: "grayscale(1) contrast(.95) brightness(.97)" }} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
      <circle cx="74" cy="26" r="13" fill="#fff" opacity=".22" />
      <path d="M0 78 28 54 50 70 74 46 100 66 100 100 0 100Z" fill="#000" opacity=".16" />
      <path d="M0 88 32 70 56 82 100 58 100 100 0 100Z" fill="#000" opacity=".12" />
    </svg>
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
          const t = window.setTimeout(() => ask(0), reduced ? 0 : 600);
          timers.current.push(t);
        }
      },
      { threshold: 0.4 }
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
      <style>{`@keyframes myloTap{0%,58%,100%{transform:translateY(0)}72%{transform:translateY(5px)}84%{transform:translateY(0)}}`}</style>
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
          <div className="relative flex h-full flex-col">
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
                        <div className="relative h-[72px] w-[72px] flex-shrink-0 overflow-hidden rounded-xl">
                          <PlacePhoto kind={p.kind} />
                          <span className="absolute bottom-1 left-1 rounded bg-[#2F2F2F] px-1 py-px text-[7.5px] uppercase tracking-wide text-white">Stock</span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex items-start gap-1.5">
                            <h3 className="min-w-0 flex-1 truncate text-[15px] font-extrabold leading-tight text-[#212121]">{p.name}</h3>
                            <button type="button" aria-label="Save" aria-pressed={isSaved} onClick={() => setSaved((s) => { const n = new Set(s); n.has(p.name) ? n.delete(p.name) : n.add(p.name); return n; })} className={`-mt-0.5 grid h-[28px] w-[28px] flex-shrink-0 place-items-center rounded-full bg-[#EEE] ${isSaved ? "text-[#B74217]" : "text-[#595959]"}`}>
                              <Ic d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" size={14} fill={isSaved ? "currentColor" : "none"} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-[13px] text-[#585858]">
                            {p.bf != null ? (
                              <span className="flex items-center gap-1.5"><span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#EEE]"><PawGlyph size={14} color="#B74217" /></span>{p.bf.toFixed(1)}</span>
                            ) : (
                              <span className="rounded-full bg-[#E7F1F0] px-2 py-0.5 text-[11px] font-bold text-[#2F6F6C]">Secure field</span>
                            )}
                            <span className="h-[18px] w-px bg-[#CBCBCB]" />
                            <span className="flex items-center gap-1.5"><span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#EEE]"><GoogleG /></span>{p.google.toFixed(1)}</span>
                            <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-[12px] text-[#595959]"><Ic d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" size={12} />{p.dist}</span>
                          </div>
                          <div className="flex gap-1.5 overflow-hidden">
                            {p.amenities.map((a) => <span key={a} className="flex-shrink-0 whitespace-nowrap rounded-full bg-[#EEE] px-2 py-1 text-[11px] font-medium text-[#595959]">{a}</span>)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {showPrompts && (
                  <div className="pt-0.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-bold text-[#B74217]">
                      <Ic d="M9 11.5V5.5a1.5 1.5 0 0 1 3 0v6M12 8.5a1.5 1.5 0 0 1 3 0v3M15 9.5a1.5 1.5 0 0 1 3 0v4a5 5 0 0 1-5 5h-1.5a5 5 0 0 1-3.6-1.5l-3-3a1.6 1.6 0 0 1 2.3-2.2l1.3 1.2" size={13} />
                      {asked.size === 0 ? "Tap a question to try Mylo" : "Your turn, tap any question"}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {remaining.map((idx, pos) => {
                        const cue = pos === 0 && showTapCue;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => ask(idx)}
                            className={`group relative flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold text-[#B74217] transition hover:bg-[#FBF3DD] active:scale-[0.97] ${cue ? "border-[#B74217]/60 bg-[#FBF1D8] shadow-[0_0_0_3px_rgba(183,66,23,0.14)]" : "border-[#B74217]/30 bg-[#FAEFD1] shadow-[0_1px_2px_rgba(183,66,23,0.1)]"}`}
                          >
                            <span>{DEMOS[idx].q}</span>
                            <Ic d="m9 18 6-6-6-6" size={15} />
                            {cue && (
                              <span className="pointer-events-none absolute right-5 top-1/2 z-10 -translate-y-1/2">
                                <span className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#B74217]/30" />
                                <svg viewBox="0 0 24 24" className="relative h-[26px] w-[26px] text-[#2F2F2F] [animation:myloTap_1.5s_ease-in-out_infinite]" style={{ filter: "drop-shadow(0 1.5px 1.5px rgba(0,0,0,.3))" }} fill="#fff" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M22 14a8 8 0 0 1-8 8M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
                                </svg>
                              </span>
                            )}
                          </button>
                        );
                      })}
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
                <a href={downloadHref} className="text-[12px] leading-snug text-white/80 underline-offset-2 hover:underline">Get the free app to search 45,000+ dog-friendly places near you.</a>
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
