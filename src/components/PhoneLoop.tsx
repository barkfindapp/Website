import { useEffect, useRef, useState } from "react";

// A showcase phone that cross-fades through a set of real in-app screenshots,
// inside the same iPhone frame as the other "See it in action" phones
// (public/media/hero-mockup.png). Used for cards whose feature is best shown in
// motion: the map filtering by category, the Diary rotating between tabs. The
// screenshots are the app's own, nothing is recreated, so the card cannot drift
// from the real product (see memory: app mockups use real screenshots). Only the
// Dynamic Island is drawn, since flat screen-captures omit the hardware notch.
//
// Auto-advances once scrolled into view; tapping the phone steps to the next
// frame. Honours reduced-motion by holding on the first frame (still tappable).
// The first frame renders visible for SSR, so the prerendered page shows a real
// screenshot before any JavaScript runs.

export type Frame = { src: string; alt: string };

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

export default function PhoneLoop({
  frames,
  intervalMs = 3000,
  className = "",
}: {
  frames: Frame[];
  intervalMs?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [bump, setBump] = useState(0);

  // Remember the frame we just left. The incoming frame then cross-fades in on
  // top of it, so there is always a fully opaque screenshot underneath. Fading
  // both at once (old out, new in) dips through the card background at the
  // midpoint, which reads as a flicker.
  const prevIdxRef = useRef(0);
  useEffect(() => {
    prevIdxRef.current = idx;
  }, [idx]);

  // Start advancing only once the card is on screen.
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

  // Auto-advance. Restarts (via bump) after a manual tap so the chosen frame
  // gets its full dwell before the rotation resumes.
  useEffect(() => {
    if (!started || reduced || frames.length < 2) return;
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % frames.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [started, reduced, frames.length, intervalMs, bump]);

  const advance = () => {
    if (frames.length < 2) return;
    setIdx((i) => (i + 1) % frames.length);
    setBump((b) => b + 1);
  };

  return (
    <div ref={rootRef} className={`relative flex-shrink-0 drop-shadow-2xl ${className}`}>
      {/* The real iPhone frame used across the site. The screenshots below sit in
          its aperture and cover the map baked into the frame image. */}
      <img src="/media/hero-mockup.png" alt="" aria-hidden="true" draggable={false} className="block w-full select-none" />

      {/* Live screen: the real screenshots, cross-faded. */}
      <button
        type="button"
        onClick={advance}
        aria-label={`${frames[idx]?.alt ?? "App screen"}${frames.length > 1 ? ". Tap to see the next." : ""}`}
        className="absolute overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B74217]"
        style={{ left: "3.9%", right: "3.9%", top: "1.55%", bottom: "1.55%", borderRadius: "11% / 5.3%" }}
      >
        {frames.map((f, i) => {
          const isCurrent = i === idx;
          // The frame we just left stays fully opaque beneath the incoming one
          // until the fade finishes, so the background never shows through.
          const isLeaving = !isCurrent && i === prevIdxRef.current;
          return (
            <img
              key={f.src}
              src={f.src}
              alt={isCurrent ? f.alt : ""}
              aria-hidden={!isCurrent}
              draggable={false}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full select-none object-cover object-top transition-opacity duration-700 ease-in-out [will-change:opacity] [backface-visibility:hidden]"
              style={{
                opacity: isCurrent || isLeaving ? 1 : 0,
                zIndex: isCurrent ? 2 : isLeaving ? 1 : 0,
              }}
            />
          );
        })}
      </button>

      {/* Dynamic Island, drawn on top of the screenshots (which have none). */}
      <div className="pointer-events-none absolute left-1/2 top-[1.9%] z-10 h-[3.1%] w-[26%] -translate-x-1/2 rounded-full bg-black" />
    </div>
  );
}
