import LandingPage from "./pages/LandingPage";
import MockupCapture from "./pages/MockupCapture";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfUse from "./pages/TermsOfUse";
import Support from "./pages/Support";
import DeleteAccount from "./pages/DeleteAccount";
import Business from "./pages/Business";
import Treats from "./pages/Treats";
import Confirmed from "./pages/Confirmed";
import CreatorsPage from "./pages/CreatorsPage";
import ReactiveDogs from "./pages/ReactiveDogs";
import NotFound from "./pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { ANDROID_LIVE, APP_STORE_URL, PLAY_STORE_URL } from "./data/launch";
import { isAndroid, isIOS, trackDownloadClick } from "./lib/platform";

// /get: the target of the download QR code. On a phone it jumps straight to the
// right store; scanned from or opened on a desktop it lands on the homepage
// download section, which shows both badges.
function GetApp() {
  useEffect(() => {
    const url = ANDROID_LIVE && isAndroid() ? PLAY_STORE_URL : isIOS() ? APP_STORE_URL : "/#download";
    // Count the QR-code install intent. trackDownloadClick is a no-op on the
    // desktop "/#download" fallback, so only real store hops are counted.
    trackDownloadClick(url, "qr");
    const toStore = url !== "/#download";
    // Give GTM a moment to send the event before we navigate away; the page is
    // already an interstitial, so the short wait is not noticeable. Desktop
    // (no event) redirects immediately.
    const t = setTimeout(() => window.location.replace(url), toStore ? 200 : 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAEFD1] px-6 text-center font-sans text-[#585858]">
      Opening BarkFind in your app store…
    </div>
  );
}

// Lazy so the creator config (offer codes in src/data/creators.ts) ships in its
// own chunk, fetched only on /with/*, and never in the main bundle a homepage
// visitor downloads. Keeps the codes out of everything except the creator pages.
const CreatorPage = lazy(() => import("./pages/CreatorPage"));

// Per-venue pages: /place/:slug. Lazy so this chunk loads only on a venue page.
const VenuePage = lazy(() => import("./pages/VenuePage"));

// Discover section (/discover, /dog-friendly, /news, /events). Its build-time
// content JSON ships in this chunk only, so the homepage bundle does not grow.
const ResourcesRoutes = lazy(() => import("./pages/resources/ResourcesRoutes"));
const RESOURCE_SECTIONS = ["/discover", "/dog-friendly", "/news", "/events"];

// Lazy so supabase-js ships in its own chunk, loaded only on /reset-password and
// never in the main bundle a homepage visitor downloads.
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

// Business portal (/business/claim, and /business/manage in a later task). Lazy so
// supabase-js and the portal code stay out of the main bundle; only /business
// itself (the marketing page) is in the exact-match map below.
const BusinessClaim = lazy(() => import("./pages/BusinessClaim"));
const BusinessManage = lazy(() => import("./pages/BusinessManage"));

const ROUTES: Record<string, () => JSX.Element> = {
  "/mockup": MockupCapture,
  "/privacy": PrivacyPolicy,
  "/terms": TermsOfUse,
  "/support": Support,
  "/delete-account": DeleteAccount,
  "/business": Business,
  "/treats": Treats,
  "/confirmed": Confirmed,
  "/creators": CreatorsPage,
  "/reactive-dogs": ReactiveDogs,
};

export default function App() {
  const path = window.location.pathname;
  // Creator pages: /with/:slug. Parsed here so ROUTES stays an exact-match map.
  if (path.startsWith("/with/")) {
    const slug = decodeURIComponent(path.slice("/with/".length)).replace(/\/+$/, "");
    return (
      <Suspense fallback={null}>
        <CreatorPage slug={slug} />
      </Suspense>
    );
  }
  // Per-venue pages: /place/:slug.
  if (path.startsWith("/place/")) {
    const slug = decodeURIComponent(path.slice("/place/".length)).replace(/\/+$/, "");
    return (
      <Suspense fallback={null}>
        <VenuePage slug={slug} />
      </Suspense>
    );
  }
  const clean = path.replace(/\/+$/, "") || "/";
  if (RESOURCE_SECTIONS.some((s) => clean === s || clean.startsWith(`${s}/`))) {
    return (
      <Suspense fallback={null}>
        <ResourcesRoutes path={clean} />
      </Suspense>
    );
  }
  // Business portal: /business/claim (claim a venue), /business/manage (edit a
  // venue you own). Client-only, noindex.
  if (clean === "/business/claim") {
    return (
      <Suspense fallback={null}>
        <BusinessClaim />
      </Suspense>
    );
  }
  if (clean === "/business/manage") {
    return (
      <Suspense fallback={null}>
        <BusinessManage />
      </Suspense>
    );
  }
  // Download QR target: redirect to the right store by device.
  if (clean === "/get") return <GetApp />;
  // Password recovery landing: client-only, reads the token Supabase puts in the URL.
  if (clean === "/reset-password") {
    return (
      <Suspense fallback={null}>
        <ResetPassword />
      </Suspense>
    );
  }
  // Exact-match lookup on the path without a trailing slash, so /privacy/ shows
  // the privacy page rather than falling through to the homepage.
  const Page = ROUTES[clean];
  if (Page) return <Page />;
  return clean === "/" ? <LandingPage /> : <NotFound />;
}
