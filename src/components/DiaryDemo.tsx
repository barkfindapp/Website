import { useEffect, useRef, useState } from "react";

// Animated Diary mockup for the "See it in action" carousel. The two tab states
// are the real in-app screenshots (public/media/showcase-diary-care.png and
// showcase-diary-appointments.png), so the dog photos, status bar, colours and layout
// are exactly the app's, not a recreation. They sit in the same iPhone frame as
// every other showcase phone (hero-mockup.png) and cross-fade so the card
// rotates between Care and Appointments. Tapping the phone switches tab too.
// Honours reduced-motion (holds on Care, still tappable) and only auto-rotates
// once scrolled into view.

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

  // Auto-rotate between the two tabs. Restarts (via bump) after a manual tap so
  // the chosen tab gets its full dwell before the rotation resumes.
  useEffect(() => {
    if (!started || reduced) return;
    const id = window.setInterval(() => {
      setTab((t) => (t === "care" ? "appointments" : "care"));
    }, 3200);
    return () => window.clearInterval(id);
  }, [started, reduced, bump]);

  const toggle = () => {
    setTab((t) => (t === "care" ? "appointments" : "care"));
    setBump((b) => b + 1);
  };

  return (
    <div ref={rootRef} className={`relative flex-shrink-0 drop-shadow-2xl ${className}`}>
      {/* The real iPhone frame used across the site. The screenshots below sit in
          its aperture and cover the map baked into the frame image. */}
      <img src="/media/hero-mockup.png" alt="" aria-hidden="true" draggable={false} className="block w-full select-none" />

      {/* Live screen: the two real tab screenshots, cross-faded. */}
      <button
        type="button"
        onClick={toggle}
        aria-label={`BarkFind Diary, showing the ${tab} tab. Tap to switch tab.`}
        className="absolute overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B74217]"
        style={{ left: "3.9%", right: "3.9%", top: "1.55%", bottom: "1.55%", borderRadius: "11% / 5.3%" }}
      >
        <img
          src="/media/showcase-diary-care.png"
          alt="BarkFind Diary, Care tab"
          draggable={false}
          className={`absolute inset-0 h-full w-full select-none object-cover object-top transition-opacity duration-500 ease-out ${tab === "care" ? "opacity-100" : "opacity-0"}`}
        />
        <img
          src="/media/showcase-diary-appointments.png"
          alt="BarkFind Diary, Appointments tab"
          draggable={false}
          aria-hidden={tab !== "appointments"}
          className={`absolute inset-0 h-full w-full select-none object-cover object-top transition-opacity duration-500 ease-out ${tab === "appointments" ? "opacity-100" : "opacity-0"}`}
        />
      </button>

      {/* Dynamic Island, drawn on top of the screenshots (which have none). */}
      <div className="pointer-events-none absolute left-1/2 top-[1.9%] z-10 h-[3.1%] w-[26%] -translate-x-1/2 rounded-full bg-black" />
    </div>
  );
}
