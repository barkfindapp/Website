import { useEffect, useRef, useState } from "react";

// A persistent, low-key opt-out trigger pinned bottom-left. Clicking it opens
// the ConsentChip panel (via the "bf:open-consent" event). It is deliberately
// container-free and faint: just a small cookie glyph and label that firm up
// on hover. Because the page scrolls across cream, rust, teal and a near-black
// footer, the text colour adapts to whatever sits behind it: ink on light
// backgrounds, white on the dark and brand sections, so it stays legible
// everywhere. It hides itself while the panel is open to avoid overlapping it.

// Reads the effective background colour at a viewport point and returns its
// relative luminance (0 = black, 1 = white). Climbs ancestors past transparent
// layers until it finds a painted background.
function luminanceAt(x: number, y: number): number {
  let el = document.elementFromPoint(x, y) as HTMLElement | null;
  while (el) {
    const match = getComputedStyle(el).backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const [r, g, b, a = 1] = match[1].split(",").map((s) => parseFloat(s.trim()));
      if (a > 0) {
        const lin = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      }
    }
    el = el.parentElement;
  }
  return 1; // nothing painted: assume light
}

// Left edge of the body text: the content container is centred with a max
// width, so on wide screens the text starts well inside the viewport. Measure
// the real container's content box and line the button up with it, falling
// back to the known max-w-6xl (1152px) + px-6 (24px) gutter.
function textLeftEdge(): number {
  const el = document.querySelector(".max-w-6xl");
  if (el) {
    const rect = el.getBoundingClientRect();
    const paddingLeft = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    return Math.max(rect.left + paddingLeft, 16);
  }
  return Math.max((window.innerWidth - 1152) / 2 + 24, 16);
}

export default function CookieCornerButton() {
  const [onDark, setOnDark] = useState(true); // white by default, safe over a dark hero
  const [left, setLeft] = useState(16);
  const [hidden, setHidden] = useState(false);
  const raf = useRef(0);

  useEffect(() => {
    // Sample mid-width at the button's vertical band. Sections are full-width
    // horizontal blocks, so the colour there matches what is behind the button
    // without the button itself being under the sample point.
    const measure = () => {
      const x = Math.round(window.innerWidth / 2);
      const y = window.innerHeight - 28;
      setOnDark(luminanceAt(x, y) < 0.55);
      setLeft(textLeftEdge());
    };
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(measure);
    };
    const hide = () => setHidden(true);
    const show = () => setHidden(false);

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("bf:open-consent", hide);
    window.addEventListener("bf:consent-closed", show);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("bf:open-consent", hide);
      window.removeEventListener("bf:consent-closed", show);
    };
  }, []);

  if (hidden) return null;

  return (
    <button
      type="button"
      aria-label="Cookie settings"
      onClick={() => window.dispatchEvent(new Event("bf:open-consent"))}
      style={{ color: onDark ? "#ffffff" : "#1a1a1a", left: `${left}px` }}
      className="fixed bottom-4 z-50 inline-flex items-center gap-1.5 font-sans text-[11px] leading-none opacity-60 transition-opacity duration-200 hover:opacity-100 focus:outline-none focus-visible:opacity-100 motion-reduce:transition-none"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4-4 4 4 0 0 1-4-4 2 2 0 0 0-2-2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="13" r="1" fill="currentColor" />
        <circle cx="13.5" cy="16" r="1" fill="currentColor" />
        <circle cx="15" cy="11" r="1" fill="currentColor" />
      </svg>
      Cookies
    </button>
  );
}
