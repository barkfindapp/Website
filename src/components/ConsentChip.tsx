import { useEffect, useState } from "react";

// A small, discreet analytics control (not a banner). Google Tag Manager is
// loaded in index.html with Consent Mode defaulting analytics_storage to
// "granted", so analytics tracks from the first visit. This chip is the
// opt-out: it does NOT show on its own. It opens only when someone clicks the
// "Cookie settings" link in the footer (which dispatches "bf:open-consent"),
// letting them turn analytics off, or back on. The choice is stored in
// localStorage and read in index.html on load, so it sticks across visits.
//
// Mounted once, globally, from main.tsx. Renders nothing until opened, so it
// never lands in the prerendered HTML.

const KEY = "bf-analytics-consent";

type Consent = "granted" | "denied";

function storedConsent(): Consent {
  try {
    return localStorage.getItem(KEY) === "denied" ? "denied" : "granted";
  } catch {
    return "granted"; // default-on when storage is unavailable
  }
}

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
    // ignore: a blocked localStorage just means the choice is not remembered
  }
}

export default function ConsentChip() {
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(false); // drives the slide/fade in
  const [isOn, setIsOn] = useState(true);

  // Opens only on request from the footer "Cookie settings" link.
  useEffect(() => {
    const open = () => {
      setIsOn(storedConsent() === "granted");
      setVisible(true);
      requestAnimationFrame(() => setShown(true));
    };
    window.addEventListener("bf:open-consent", open);
    return () => window.removeEventListener("bf:open-consent", open);
  }, []);

  if (!visible) return null;

  const choose = (value: Consent) => {
    setConsent(value);
    setIsOn(value === "granted");
    setShown(false);
    window.setTimeout(() => {
      setVisible(false);
      window.dispatchEvent(new Event("bf:consent-closed"));
    }, 250);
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
        Analytics cookies are currently <span className="font-bold text-[#1a1a1a]">{isOn ? "on" : "off"}</span>. They
        help us see what's working on BarkFind, with no ad tracking.{" "}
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
          Turn on
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-[#585858] transition-colors hover:text-[#1a1a1a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B74217]"
        >
          Turn off
        </button>
      </div>
    </div>
  );
}
