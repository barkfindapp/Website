import { useEffect, useRef, useState } from "react";

// Animated mockup of the in-app Diary screen for the "See it in action"
// carousel. It uses the same real iPhone frame as every other showcase phone
// (public/media/hero-mockup.png) with a live screen overlaid in the aperture,
// exactly like MyloDemo, so it reads as a full-size phone alongside the static
// screenshots. The screen recreates the real Diary (status bar, dog switcher,
// "next up" card and the category grid) and auto-rotates between the Care and
// Appointments tabs so the card shows the feature in motion. Tabs are also
// tappable; honours reduced-motion (holds on Care) and only animates once
// scrolled into view.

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

type Tone = "care" | "active" | "muted";
type Item = { name: string; meta: string; icon: string; tone: Tone };

const CARE: Item[] = [
  { name: "Vaccinations", meta: "Due 22 Oct", icon: "syringe", tone: "care" },
  { name: "Flea", meta: "Due 18 Dec", icon: "droplet", tone: "care" },
  { name: "Tick", meta: "Due 18 Dec", icon: "bug", tone: "care" },
  { name: "Worming", meta: "Due 8 Jan", icon: "pill", tone: "care" },
  { name: "Weight", meta: "25.6kg, 3 Dec", icon: "scale", tone: "care" },
  { name: "Insurance", meta: "Renews 1 Jul", icon: "shield", tone: "care" },
];

const APPTS: Item[] = [
  { name: "Vet", meta: "Tue 12 Jan, Beaconsfield", icon: "stethoscope", tone: "active" },
  { name: "Groomer", meta: "Add next visit", icon: "scissors", tone: "muted" },
  { name: "Daycare", meta: "Add next visit", icon: "sun", tone: "muted" },
  { name: "Dog walker", meta: "Add next visit", icon: "paw", tone: "muted" },
  { name: "Sitter or kennels", meta: "Add next visit", icon: "home", tone: "muted" },
  { name: "Training", meta: "Add next visit", icon: "cap", tone: "muted" },
];

// Compact line icons (stroke follows the text colour of the circle).
function Glyph({ name, className = "" }: { name: string; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
  };
  switch (name) {
    case "syringe":
      return (
        <svg {...common}>
          <path d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6" />
        </svg>
      );
    case "droplet":
      return (
        <svg {...common}>
          <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z" />
        </svg>
      );
    case "bug":
      return (
        <svg {...common}>
          <path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1V6a3 3 0 1 1 6 0v1.1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 9A3.6 3.6 0 0 1 3 5M6 13H2M3 21a3.8 3.8 0 0 1 3.8-4M21 5a3.6 3.6 0 0 1-3.5 4M22 13h-4M17.2 17a3.8 3.8 0 0 1 3.8 4" />
        </svg>
      );
    case "pill":
      return (
        <svg {...common}>
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7" />
        </svg>
      );
    case "scale":
      return (
        <svg {...common}>
          <path d="m16 16 3-8 3 8c-.9.65-1.9 1-3 1s-2.1-.35-3-1ZM2 16l3-8 3 8c-.9.65-1.9 1-3 1s-2.1-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1ZM9 12l2 2 4-4" />
        </svg>
      );
    case "stethoscope":
      return (
        <svg {...common}>
          <path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1M8 15a6 6 0 0 0 12 0v-3" />
          <circle cx="20" cy="10" r="2" />
        </svg>
      );
    case "scissors":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M8.1 8.1 20 20M20 4 8.1 15.9M14.8 14.8 20 20" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "paw":
      return (
        <svg {...common}>
          <circle cx="8" cy="7" r="1.7" />
          <circle cx="16" cy="7" r="1.7" />
          <circle cx="4.5" cy="12" r="1.7" />
          <circle cx="19.5" cy="12" r="1.7" />
          <path d="M9 15c-1.6.7-3 1.9-3 3.5A2.5 2.5 0 0 0 8.5 21c1 0 1.7-.5 3.5-.5s2.5.5 3.5.5a2.5 2.5 0 0 0 2.5-2.5c0-1.6-1.4-2.8-3-3.5-1-.45-1.8-1-3-1s-2 .55-3 1Z" />
        </svg>
      );
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9.5 21v-5.5h5V21" />
        </svg>
      );
    case "cap":
      return (
        <svg {...common}>
          <path d="M22 10 12 5 2 10l10 5 10-5ZM6 12v5c0 1 2.5 3 6 3s6-2 6-3v-5M22 10v6" />
        </svg>
      );
    default:
      return null;
  }
}

function Card({ item }: { item: Item }) {
  const circle =
    item.tone === "care"
      ? "bg-[#D5EAE4] text-[#2F7D76]"
      : item.tone === "active"
        ? "bg-[#F6E0D4] text-[#B74217]"
        : "bg-[#E9E6E0] text-[#A49E95]";
  const shell =
    item.tone === "muted"
      ? "bg-[#EFEDE8]"
      : "bg-white shadow-[0_1px_4px_rgba(55,45,25,0.06)]";
  const nameCol = item.tone === "muted" ? "text-[#6E6A63]" : "text-[#1a1a1a]";
  return (
    <div className={`relative flex flex-col gap-1 rounded-xl p-2 ${shell}`}>
      {item.tone === "muted" && (
        <span className="absolute right-1.5 top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#E3E0DA] text-[9px] leading-none text-[#8C877E]">
          +
        </span>
      )}
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${circle}`}>
        <Glyph name={item.icon} className="h-3.5 w-3.5" />
      </span>
      <span className={`text-[9.5px] font-bold leading-tight ${nameCol}`}>{item.name}</span>
      <span className="text-[8px] leading-tight text-[#908A81]">{item.meta}</span>
    </div>
  );
}

export default function DiaryDemo({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [tab, setTab] = useState<"care" | "appointments">("care");
  const [bump, setBump] = useState(0);

  // Start rotating only once the card is on screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof window === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-rotate between the two tabs. Restarts (via bump) when a tab is tapped,
  // so a manual choice gets its full dwell before the rotation resumes.
  useEffect(() => {
    if (!started || reduced) return;
    const id = window.setInterval(() => {
      setTab((t) => (t === "care" ? "appointments" : "care"));
    }, 3200);
    return () => window.clearInterval(id);
  }, [started, reduced, bump]);

  const pick = (t: "care" | "appointments") => {
    setTab(t);
    setBump((b) => b + 1);
  };

  const panel = (active: boolean) =>
    `absolute inset-0 flex flex-col gap-2 transition-all duration-500 ease-out ${
      active ? "opacity-100" : "pointer-events-none opacity-0"
    }`;

  return (
    <div ref={rootRef} className={`relative flex-shrink-0 drop-shadow-2xl ${className}`}>
      {/* The real iPhone frame used across the site. The screen below sits in its
          aperture and covers the map baked into the image. */}
      <img src="/media/hero-mockup.png" alt="" aria-hidden="true" draggable={false} className="block w-full select-none" />

      {/* Dynamic Island, redrawn on top of the screen overlay. */}
      <div className="absolute left-1/2 top-[1.9%] z-20 h-[3.1%] w-[26%] -translate-x-1/2 rounded-full bg-black" />

      {/* Live screen */}
      <div
        className="absolute flex flex-col overflow-hidden bg-[#F4F1EC] font-sans"
        style={{ left: "3.9%", right: "3.9%", top: "1.55%", bottom: "1.55%", borderRadius: "11% / 5.3%" }}
      >
        <div className="flex flex-1 flex-col px-[7%] pb-[5%] pt-[5.5%]">
          {/* Status bar */}
          <div className="mb-[3%] flex items-center justify-between text-[9px] font-semibold text-[#1a1a1a]">
            <span>7:57</span>
            <span className="flex items-center gap-1">
              <svg viewBox="0 0 24 14" className="h-2.5 w-4" fill="currentColor" aria-hidden="true">
                <rect x="0" y="9" width="3" height="5" rx="1" />
                <rect x="5" y="6" width="3" height="8" rx="1" />
                <rect x="10" y="3" width="3" height="11" rx="1" />
                <rect x="15" y="0" width="3" height="14" rx="1" opacity="0.4" />
              </svg>
              <span className="flex h-2.5 items-center rounded-[3px] border border-[#1a1a1a] px-[2px] text-[6px] font-bold">91</span>
            </span>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECEAE4] text-[#4A463F]">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </span>
            <span className="font-serif text-[15px] font-bold text-[#1a1a1a]">Diary</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B74217] text-white">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
          </div>

          <p className="mt-1.5 text-[8px] leading-tight text-[#6E6A63]">
            Everything your dog has coming up, in one place.
          </p>

          {/* Dog switcher */}
          <div className="mt-2 flex gap-1.5">
            <span className="flex items-center gap-1 rounded-full bg-[#F2E2D8] py-0.5 pl-0.5 pr-2">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#C8A48E] text-white">
                <Glyph name="paw" className="h-2.5 w-2.5" />
              </span>
              <span className="text-[8.5px] font-semibold text-[#6E6A63]">Ralph</span>
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#B74217] py-0.5 pl-0.5 pr-2">
              <img src="/media/creator-mylo.jpg" alt="" className="h-4 w-4 rounded-full object-cover" />
              <span className="text-[8.5px] font-semibold text-white">Mylo</span>
            </span>
          </div>

          {/* Next up */}
          <div className="mt-2 flex items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_1px_5px_rgba(55,45,25,0.06)]">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#D5EAE4] text-[#2F7D76]">
              <Glyph name="bug" className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[6.5px] font-bold uppercase tracking-wide text-[#A49E95]">Next up · Fri 18 Dec, in 15 days</span>
              <span className="block text-[10px] font-bold leading-tight text-[#1a1a1a]">Tick treatment</span>
            </span>
            <span className="flex-shrink-0 rounded-full bg-[#B74217] px-2.5 py-1 text-[8px] font-bold text-white">Done</span>
          </div>

          {/* Tabs */}
          <div className="relative mt-2.5 flex text-[10px] font-bold">
            <button type="button" onClick={() => pick("care")} className={`flex-1 pb-1.5 transition-colors ${tab === "care" ? "text-[#1a1a1a]" : "text-[#A49E95]"}`}>Care</button>
            <button type="button" onClick={() => pick("appointments")} className={`flex-1 pb-1.5 transition-colors ${tab === "appointments" ? "text-[#1a1a1a]" : "text-[#A49E95]"}`}>Appointments</button>
            <span className="absolute bottom-0 left-0 h-px w-full bg-[#E6E1D7]" />
            <span
              className="absolute bottom-0 h-[2px] w-1/2 rounded-full bg-[#B74217] transition-transform duration-500 ease-out"
              style={{ transform: tab === "care" ? "translateX(0%)" : "translateX(100%)" }}
            />
          </div>

          {/* Tab content: both panels stacked, cross-faded */}
          <div className="relative mt-2.5 flex-1">
            {/* Care */}
            <div className={panel(tab === "care")} aria-hidden={tab !== "care"}>
              <div className="grid grid-cols-2 gap-2">
                {CARE.map((it) => (
                  <Card key={it.name} item={it} />
                ))}
              </div>
              <div className="mt-auto">
                <div className="rounded-xl bg-white px-2.5 py-1.5 text-[8px] font-bold text-[#6E6A63] shadow-[0_1px_4px_rgba(55,45,25,0.05)]">
                  + Set up 4 more · Medication, Check-in, Feed…
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="whitespace-nowrap text-[7px] font-semibold text-[#908A81]">6 of 9 set up</span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#E3E0DA]">
                    <span className="block h-full w-2/3 rounded-full bg-[#5BA06B]" />
                  </span>
                </div>
              </div>
            </div>
            {/* Appointments */}
            <div className={panel(tab === "appointments")} aria-hidden={tab !== "appointments"}>
              <div className="grid grid-cols-2 gap-2">
                {APPTS.map((it) => (
                  <Card key={it.name} item={it} />
                ))}
              </div>
              <div className="mt-auto flex items-center gap-2 rounded-xl bg-[#EFEDE8] p-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E9E6E0] text-[13px] leading-none text-[#A49E95]">+</span>
                <span className="leading-tight">
                  <span className="block text-[9.5px] font-bold text-[#6E6A63]">Something else</span>
                  <span className="block text-[8px] text-[#908A81]">Add</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
