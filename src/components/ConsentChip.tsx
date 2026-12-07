import { useEffect, useState } from "react";

// A deliberately small, discreet consent chip (not a full-width banner). Google
// Tag Manager is loaded in index.html with Consent Mode defaulting
// analytics_storage to "denied", so no analytics cookies are set until someone
// chooses here. Choosing "Allow" flips consent to granted for this and future
// visits; "No thanks" keeps it denied. The choice is remembered in
// localStorage, and index.html reads it on load so repeat visitors are not
// re-asked.
//
// Mounted once, globally, from main.tsx so it shows on every route. Renders
// nothing on the server / prerender and nothing once a choice exists, so it
// never lands in the prerendered HTML.

const KEY = "bf-analytics-consent";

type Consent = "granted" | "denied";

function setConsent(value: Consent) {
  try {
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("consent", "update", {
      analytics_storage: value,
    });
  } catch {
    // ignore: analytics must never throw
  }
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // ignore: a blocked localStorage just means we may ask again next visit
  }
}

export default function ConsentChip() {
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(false); // drives the slide/fade in

  // Show on first visit (no stored choice). Also re-openable any time via the
  // "Cookie settings" link in the footer, which dispatches "bf:open-consent".
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      // ignore
    }
    const open = () => {
      setVisible(true);
      requestAnimationFrame(() => setShown(true));
    };
    if (stored !== "granted" && stored !== "denied") open();
    window.addEventListener("bf:open-consent", open);
    return () => window.removeEventListener("bf:open-consent", open);
  }, []);

  if (!visible) return null;

  const choose = (value: Consent) => {
    setConsent(value);
    setShown(false);
    // Let the transition play out before unmounting.
    window.setTimeout(() => setVisible(false), 250);
  };

  return (
    <div
      role="dialog"
      aria-label="Analytics cookies"
      className={`fixed bottom-4 left-4 z-[60] max-w-[20rem] rounded-2xl border border-[#EDE6D6] bg-white/95 p-4 font-sans text-[#1a1a1a] shadow-xl backdrop-blur transition-all duration-300 ease-out motion-reduce:transition-none ${
        shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      <p className="text-sm leading-snug text-[#585858]">
        Mind if we use analytics cookies? They help us see what's working on BarkFind.{" "}
        <a href="/privacy" className="font-semibold text-[#B74217] underline-offset-2 hover:underline">
          Privacy
        </a>
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => choose("granted")}
          className="rounded-full bg-[#B74217] px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-[#9d3813] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B74217] focus-visible:ring-offset-2"
        >
          Allow
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-[#585858] transition-colors hover:text-[#1a1a1a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B74217]"
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
