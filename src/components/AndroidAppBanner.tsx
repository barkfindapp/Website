import { useEffect, useState } from "react";
import { ANDROID_LIVE, PLAY_STORE_URL } from "../data/launch";
import { isAndroid } from "../lib/platform";
import { trackDownload } from "../lib/track";

// Android's answer to Safari's Smart App Banner (the apple-itunes-app tag in
// index.html). Renders only after mount on an Android device, so it never lands
// in the prerendered HTML. Mounted once from main.tsx.

const KEY = "bf-app-banner-closed";
const SKIP = /^\/(with\/|creators|get|reset-password|business\/(claim|manage)|confirmed|delete-account|mockup)/;

export default function AndroidAppBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let closed = false;
    try {
      closed = localStorage.getItem(KEY) === "1";
    } catch {
      // blocked storage: show the banner, it can still be closed for this visit
    }
    setShow(ANDROID_LIVE && !closed && isAndroid() && !SKIP.test(window.location.pathname));
  }, []);

  if (!show) return null;

  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // not remembered
    }
  };

  return (
    <div className="flex items-center gap-3 border-b border-[#EDE6D6] bg-white px-3 py-2 font-sans">
      <button type="button" onClick={close} aria-label="Close" className="p-1 text-xl leading-none text-[#585858]">
        ×
      </button>
      <img src="/barkfind-paw-logo.png" alt="" className="h-10 w-10 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-[#1a1a1a]">BarkFind</p>
        <p className="truncate text-xs text-[#585858]">Free on Google Play</p>
      </div>
      <a
        href={PLAY_STORE_URL}
        onClick={() => trackDownload("android", "banner")}
        className="rounded-full bg-[#B74217] px-4 py-2 text-sm font-bold text-white"
      >
        Get the app
      </a>
    </div>
  );
}
