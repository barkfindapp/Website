import { useState, useEffect, useRef } from "react";
import { useSeo, organizationSchema, softwareApplicationSchema, faqSchema } from "../lib/seo";
import { ANDROID_LIVE, APP_STORE_URL } from "../data/launch";
import { GooglePlayButton } from "../components/StoreButtons";
import NearbyPlaces from "../components/NearbyPlaces";
import { Lu, Paw, Chip, type CatKey } from "../components/chips";
import { useIsAndroid, useDownloadHref } from "../lib/platform";
import BonfireBanner from "../components/BonfireBanner"; // TEMPORARY: remove after 10 Nov 2026

// Header and hero store buttons: when the Google Play listing is live
// (ANDROID_LIVE), both stores show, Google Play first on an Android phone, the
// App Store first everywhere else. Returns the two nodes in render order.
function ordered(android: boolean, ios: React.ReactNode, play: React.ReactNode) {
  return android ? [play, ios] : [ios, play];
}

// ─── Nav ─────────────────────────────────────────────────────────────────────

type NavItem = { label: string; href: string; desc: string };
type NavMenu = { id: string; label: string; items: NavItem[] };
const NAV_MENUS: NavMenu[] = [
  {
    id: "product",
    label: "Product",
    items: [
      { label: "Mylo AI", href: "/#mylo", desc: "The in-app guide that knows your dog" },
      { label: "Features", href: "/#features", desc: "Everything BarkFind does" },
      { label: "How it works", href: "/#how-it-works", desc: "Up and running in two minutes" },
      { label: "Pricing", href: "/#pricing", desc: "Free to browse, simple plans" },
    ],
  },
  {
    id: "discover",
    label: "Discover",
    items: [
      { label: "Town guides", href: "/dog-friendly", desc: "Dog-friendly places, town by town" },
      { label: "For reactive dogs", href: "/reactive-dogs", desc: "Places with space and calm corners" },
      { label: "News", href: "/news", desc: "Dog-friendly news and changes" },
      { label: "All of Discover", href: "/discover", desc: "Guides, news and more" },
    ],
  },
  {
    id: "more",
    label: "More",
    items: [
      { label: "Treats", href: "/treats", desc: "Earn rewards for honest reviews" },
      { label: "For business", href: "/business", desc: "Claim and manage your venue" },
      { label: "Creators", href: "/creators", desc: "Partner with BarkFind" },
      { label: "Support", href: "/support", desc: "Help, contact and FAQs" },
    ],
  },
];

function Nav() {
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const downloadHref = useDownloadHref();
  // Close the mega panel on a short delay so the pointer can travel from the
  // trigger across the gap into the panel without it vanishing.
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();
  const openMenu = (id: string) => {
    clearTimeout(closeTimer.current);
    setOpen(id);
  };
  const cancelClose = () => clearTimeout(closeTimer.current);
  const scheduleClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 160);
  };

  return (
    <header className="sticky top-0 z-50 px-3 sm:px-5 lg:px-8 pt-3">
      <div
        className="relative mx-auto flex h-14 max-w-[1180px] items-center justify-between rounded-full bg-white/85 pl-5 pr-3 shadow-[0_8px_30px_rgba(40,30,15,0.10)] ring-1 ring-black/[0.06] backdrop-blur-md"
        onMouseLeave={scheduleClose}
      >
        <a href="/" className="flex flex-shrink-0 items-center">
          <img src="/barkfind-logo-rust.png" alt="BarkFind" className="h-7" />
        </a>

        {/* Desktop nav with mega dropdowns */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_MENUS.map((menu) => (
            <div key={menu.id} className="static" onMouseEnter={() => openMenu(menu.id)}>
              <button
                type="button"
                onClick={() => setOpen(open === menu.id ? null : menu.id)}
                aria-expanded={open === menu.id}
                className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${open === menu.id ? "bg-[#F5E6DE] text-[#B74217]" : "text-[#585858] hover:text-[#B74217]"}`}
              >
                {menu.label}
                <svg className={`h-3.5 w-3.5 transition-transform ${open === menu.id ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </button>
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href={downloadHref} className="hidden rounded-full bg-[#B74217] px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#B74217]/30 transition-colors hover:bg-[#9d3814] md:inline-flex">
            Start free trial
          </a>
          <button
            className="rounded-full p-2 text-[#212121] md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d={mobileOpen ? "M6 18 18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>

        {/* Mega panel */}
        {open && (
          <div
            className="absolute left-1/2 top-full hidden w-[560px] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-3 md:block"
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
          >
            <div className="rounded-[22px] bg-white p-3 shadow-[0_16px_40px_rgba(40,30,15,0.16)] ring-1 ring-black/[0.07]">
              <div className="grid grid-cols-2 gap-1">
                {NAV_MENUS.find((m) => m.id === open)!.items.map((it) => (
                  <a key={it.href} href={it.href} className="group/item rounded-2xl p-3 transition-colors hover:bg-[#FBF5EC]" onClick={() => setOpen(null)}>
                    <p className="text-sm font-bold text-[#1a1a1a] group-hover/item:text-[#B74217]">{it.label}</p>
                    <p className="mt-0.5 text-xs leading-snug text-[#6b6b6b]">{it.desc}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1180px] rounded-[22px] bg-white p-4 shadow-[0_16px_40px_rgba(40,30,15,0.16)] ring-1 ring-black/[0.07] md:hidden">
          {NAV_MENUS.map((menu) => (
            <div key={menu.id} className="mb-3">
              <p className="mb-1 px-1 text-xs font-bold uppercase tracking-widest text-[#B74217]">{menu.label}</p>
              <div className="grid grid-cols-2 gap-1">
                {menu.items.map((it) => (
                  <a key={it.href} href={it.href} onClick={() => setMobileOpen(false)} className="rounded-xl px-2 py-1.5 text-sm font-semibold text-[#585858]">{it.label}</a>
                ))}
              </div>
            </div>
          ))}
          <a href="/discover" onClick={() => setMobileOpen(false)} className="block px-1 py-1.5 text-sm font-semibold text-[#585858]">Discover</a>
          <a href={downloadHref} onClick={() => setMobileOpen(false)} className="mt-2 block rounded-full bg-[#B74217] px-5 py-2.5 text-center text-sm font-bold text-white">Start free trial</a>
        </div>
      )}
    </header>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

// Inset "banner" module: a near-full-width rounded panel (small side gutter) with
// the card hairline ring, so a section reads as one big card on the page.
function Banner({ bg, id, children }: { bg: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="px-3 sm:px-5 lg:px-8 py-3 md:py-5">
      <div
        className="relative overflow-hidden rounded-[32px] ring-1 ring-black/[0.07] mx-auto max-w-[1760px] py-20 md:py-24"
        style={{ background: bg }}
      >
        {children}
      </div>
    </section>
  );
}

function Hero() {
  const android = useIsAndroid();
  return (
    <section className="relative z-0 -mt-[68px] px-3 sm:px-5 lg:px-8 pb-3 md:pb-5">
      <div
        className="relative overflow-hidden rounded-b-[32px] ring-1 ring-black/[0.07] mx-auto max-w-[1760px]"
        style={{ background: "linear-gradient(150deg, #FFFFFF 0%, #FBF5EC 46%, #F2E9D6 100%)" }}
      >
      <div className="relative max-w-6xl mx-auto px-6 py-20 md:py-32 flex flex-col md:flex-row items-center gap-14">
        <div className="flex-1 text-center md:text-left">
          <div className="mb-7 flex justify-center md:justify-start">
            <Chip label="14-day free trial" cat="rust" selected icon={<Lu><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Lu>} />
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-[3.75rem] text-[#1a1a1a] leading-[1.1] mb-5 tracking-tight">
            Be the first to explore<br />
            <span className="text-[#B74217] italic">every dog-friendly place.</span>
          </h1>

          <p className="text-lg text-[#585858] mb-9 max-w-xl mx-auto md:mx-0 leading-relaxed">
            BarkFind is the community-powered map that helps you and your dog discover cafes, parks, pubs, and more, all reviewed by people who actually bring their dogs. Now on the App Store, free to download.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
            {ANDROID_LIVE ? (
              ordered(
                android,
                <a key="ios" href={APP_STORE_URL} aria-label="Download on the App Store" className="inline-block hover:opacity-90 transition-opacity">
                  <img src="/app-store-badge.svg" alt="Download on the App Store" className="h-[52px] w-auto" />
                </a>,
                <GooglePlayButton key="play" className="h-[52px] w-auto" />,
              )
            ) : (
              <a href={APP_STORE_URL} aria-label="Download on the App Store" className="inline-block hover:opacity-90 transition-opacity">
                <img src="/app-store-badge.svg" alt="Download on the App Store" className="h-[52px] w-auto" />
              </a>
            )}
            <a
              href="#features"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#B74217] text-white font-bold text-base hover:bg-[#333333] transition-colors shadow-lg shadow-[#B74217]/25 text-center"
            >
              See how it works
            </a>
          </div>
        </div>

        <div className="flex-shrink-0 relative mx-auto w-[300px] md:w-[360px] lg:w-[420px]">
          {/* Two-phone group: map + Ask Mylo */}
          <img
            src="/media/hero-group.png"
            alt="BarkFind app showing the map and the Ask Mylo assistant"
            className="relative w-full drop-shadow-2xl"
          />
          {/* Floating venue card */}
          <img
            src="/media/hero-card.png"
            alt=""
            aria-hidden="true"
            className="absolute -left-6 sm:-left-12 top-10 w-40 sm:w-48 drop-shadow-xl pointer-events-none"
            style={{ transform: "rotate(-5deg)" }}
          />
          {/* Floating search bar */}
          <img
            src="/media/hero-search.png"
            alt=""
            aria-hidden="true"
            className="absolute -right-4 sm:-right-8 bottom-12 w-44 sm:w-56 drop-shadow-xl pointer-events-none"
            style={{ transform: "rotate(4deg)" }}
          />
        </div>
      </div>
      </div>
    </section>
  );
}

// ─── App Showcase ─────────────────────────────────────────────────────────────

// Plain flat screenshot with a soft drop shadow (no CSS device frame).
function PhoneShot({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return <img src={src} alt={alt} className={`drop-shadow-2xl ${className}`} />;
}


const SCREENS = [
  {
    id: "map",
    label: "Discover",
    title: "Find every dog-friendly spot near you",
    description: "Interactive map with custom paw pins. Switch between map and list view. Filter by cafes, parks, pubs, vets, and more.",
    image: "/media/showcase-discover.png",
  },
  {
    id: "explore",
    label: "Explore",
    title: "Browse locations at a glance",
    description: "Rich listing cards with real photos, dual ratings (BarkFind + Google), distance, and verified amenity tags, all in one view.",
    image: "/media/showcase-explore.png",
  },
  {
    id: "saved",
    label: "Save",
    title: "Build your go-to list",
    description: "Save your favourite spots and access them instantly. Plan walks, days out, and trips around places you trust.",
    image: "/media/showcase-save.png",
  },
  {
    id: "reviews",
    label: "Reviews",
    title: "Reviews from real dog owners",
    description: "Paw ratings, honest written reviews, and real photos from dog owners. Know exactly what to expect before you arrive.",
    image: "/media/showcase-reviews.png",
  },
  {
    id: "dogprofile",
    label: "Dog Profile",
    title: "A profile built around your dog",
    description: "Add breed, age, weight and temperament, plus how your dog behaves with people, reacts to wildlife and copes with noise. Your dog's profile is free, and it is what our recommendations are matched to.",
    image: "/media/showcase-dogprofile.png",
  },
];

// Per-card slice of one continuous wash. Each card carries its own linear
// gradient (so the gaps between cards stay white, not sand), but the colour at
// each card's right edge matches the next card's left edge, so across the row it
// still reads as one gradient that dips in and out: white, up to a soft sand peak
// on Explore, back to white on Save, up to the peak again on Dog Profile, then
// white. Angle 80deg (a touch anti-clockwise of horizontal). The peak sand is light.
const SHOWCASE_GRADS = [
  "linear-gradient(80deg, #FFFFFF 0%, #F8F3E9 100%)", // Discover: white -> light
  "linear-gradient(80deg, #F8F3E9 0%, #F5EDDE 45%, #F9F5EC 100%)", // Explore: peak
  "linear-gradient(80deg, #F9F5EC 0%, #FFFFFF 52%, #FFFFFF 100%)", // Save: into white
  "linear-gradient(80deg, #FFFFFF 0%, #F6EFE1 100%)", // Reviews: white -> light
  "linear-gradient(80deg, #F6EFE1 0%, #F5EDDE 28%, #FFFFFF 100%)", // Dog Profile: peak -> white
];

function AppShowcase() {
  const scroller = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * 360, behavior: "smooth" });

  // Fade the carousel edges only where there is more to scroll: no left fade at
  // the very start (so the first card's edge shows in full), no right fade at the
  // end. Cards blend in/out as they scroll past the container edge.
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => {
      setEdges({
        start: el.scrollLeft <= 2,
        end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2,
      });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const maskStops = [
    edges.start ? "#000 0%" : "transparent 0%",
    edges.start ? null : "#000 5%",
    edges.end ? null : "#000 95%",
    edges.end ? "#000 100%" : "transparent 100%",
  ].filter(Boolean);
  const mask = `linear-gradient(to right, ${maskStops.join(", ")})`;

  return (
    <section className="pt-10 md:pt-12 pb-24 bg-white overflow-hidden">
      <div className="max-w-6xl mx-auto px-6">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="text-center md:text-left">
            <p className="text-sm font-bold text-[#B74217] uppercase tracking-widest mb-3">The App</p>
            <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a] mb-4">
              See it in action
            </h2>
            <p className="text-lg text-[#585858] max-w-xl mx-auto md:mx-0">
              Built for dog owners. Designed to make every outing easier.
            </p>
          </div>
          <div className="hidden flex-shrink-0 gap-2 md:flex">
            <button type="button" aria-label="Scroll left" onClick={() => scrollBy(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE6D6] bg-white text-[#1a1a1a] transition hover:border-[#B74217]/40 hover:text-[#B74217]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="Scroll right" onClick={() => scrollBy(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE6D6] bg-white text-[#1a1a1a] transition hover:border-[#B74217]/40 hover:text-[#B74217]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </div>

      {/* Left-to-right carousel. Each card carries its own slice of the wash
          (SHOWCASE_GRADS) so the gradient stays inside the cards and the gaps
          between them are plain white; the edge colours match so the row still
          reads as one continuous gradient. */}
      <div className="mx-auto max-w-6xl">
        <div ref={scroller} style={{ maskImage: mask, WebkitMaskImage: mask }} className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-6 px-6 py-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SCREENS.map((screen, i) => (
            <div
              key={screen.id}
              style={{ background: SHOWCASE_GRADS[i] }}
              className="flex w-[330px] flex-shrink-0 snap-start flex-col rounded-[28px] p-7 ring-1 ring-black/[0.07] shadow-[0_6px_34px_rgba(55,45,25,0.06)] sm:w-[370px]"
            >
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#B74217]">{screen.label}</p>
              <h3 className="mb-2.5 font-serif text-2xl leading-tight text-[#1a1a1a]">{screen.title}</h3>
              <p className="mb-8 text-sm leading-relaxed text-[#585858]">{screen.description}</p>
              <div className="mt-auto flex justify-center">
                <PhoneShot src={screen.image} alt={screen.title} className="w-60 sm:w-64" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Mylo AI Section ──────────────────────────────────────────────────────────

const MYLO_SHOTS = [
  { image: "/media/mylo-1.png", caption: "Tell Mylo what you're after" },
  { image: "/media/mylo-2.png", caption: "Mylo sniffs out the best matches" },
  { image: "/media/mylo-3.png", caption: "Straight to a real, rated place" },
];

const MYLO_POINTS = [
  {
    title: "Talk to it like a friend, not a search box",
    body: "No forms, no filter toggles. Say “a quiet pub where my Great Dane can stretch out with a water bowl” and Mylo just gets it.",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z" />
      </svg>
    ),
  },
  {
    title: "It thinks like a dog owner",
    body: "Off-lead space to run, fresh water, room for big dogs, indoor seating when it rains, and calm corners for nervous, reactive, or senior pups.",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    ),
  },
  {
    title: "Real places, real ratings, never made up",
    body: "Every suggestion comes from BarkFind's directory of genuinely dog-friendly places, each rated by real owners. Mylo never invents a name, address, or rating.",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: "It asks the right question, then gets out of your way",
    body: "If your request is broad, Mylo asks one quick clarifying question to narrow it down, then points you to specific places by name.",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
];

const MYLO_PROMPTS = [
  "Find a calm café where my anxious rescue can settle, with water and space away from the door.",
  "Somewhere my spaniel can run off-lead near me.",
  "A lively pub with a beer garden that's cool with dogs inside too.",
  "Dog-friendly brunch, not too pricey.",
];

function MyloAvatar({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-full bg-[#B74217] flex items-center justify-center ${className}`}>
      <img src="/barkfind-paw-logo.png" alt="" className="w-1/2 h-1/2 brightness-0 invert" />
    </div>
  );
}

function MyloCarousel() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % MYLO_SHOTS.length), 4500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex-shrink-0 flex flex-col items-center gap-5">
      <div className="relative">
        <div className="relative w-64 sm:w-72" style={{ aspectRatio: "1570 / 2932" }}>
          {MYLO_SHOTS.map((shot, i) => (
            <img
              key={shot.image}
              src={shot.image}
              alt={shot.caption}
              className="absolute inset-0 w-full h-full object-contain drop-shadow-2xl transition-opacity duration-700"
              style={{ opacity: i === idx ? 1 : 0 }}
            />
          ))}
        </div>
      </div>

      {/* Caption + dots */}
      <div className="flex flex-col items-center gap-3 relative z-10">
        <p className="text-sm font-semibold text-[#585858] min-h-[20px] text-center">
          {MYLO_SHOTS[idx].caption}
        </p>
        <div className="flex gap-2">
          {MYLO_SHOTS.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`Show screenshot ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === idx ? "w-6 bg-[#B74217]" : "w-2 bg-[#B74217]/25"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Mylo() {
  return (
    <Banner id="mylo" bg="linear-gradient(150deg, #FFFFFF 0%, #FBF5EC 46%, #F2E9D6 100%)">
      <div className="relative max-w-6xl mx-auto px-6">
        <div className="text-center mb-14">
          <div className="mb-5 flex justify-center">
            <Chip label="New · AI Assistant" cat="rust" selected icon={<Lu><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6 7.7 7.7M16.3 16.3l2.1 2.1M18.4 5.6 16.3 7.7M7.7 16.3l-2.1 2.1" /></Lu>} />
          </div>
          <div className="flex items-center justify-center gap-3 mb-5">
            <MyloAvatar className="w-12 h-12" />
            <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a]">
              Meet Mylo
            </h2>
          </div>
          <p className="text-lg md:text-xl text-[#585858] max-w-2xl mx-auto leading-relaxed">
            Mylo turns <span className="text-[#1a1a1a] font-semibold">“where can I take my dog?”</span> into a simple conversation, and answers it with real, dog-owner-rated places.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Carousel */}
          <div className="flex-1 flex justify-center w-full">
            <MyloCarousel />
          </div>

          {/* Copy */}
          <div className="flex-1 w-full">
            <div className="flex flex-col gap-5 mb-8">
              {MYLO_POINTS.map((p) => (
                <div key={p.title} className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#B74217] shadow-sm flex items-center justify-center text-white flex-shrink-0">
                    {p.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#1a1a1a] text-base mb-1">{p.title}</h3>
                    <p className="text-sm text-[#585858] leading-relaxed">{p.body}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Example prompts */}
            <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-5 border border-[#B74217]/10">
              <p className="text-xs font-bold text-[#585858] uppercase tracking-widest mb-3">Try saying things like…</p>
              <div className="flex flex-col gap-2">
                {MYLO_PROMPTS.map((prompt) => (
                  <div key={prompt} className="flex items-start gap-2.5 bg-[#FAEFD1] rounded-xl px-3.5 py-2.5">
                    <MyloAvatar className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-[#1a1a1a] italic leading-snug">“{prompt}”</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Banner>
  );
}

// ─── Trust Bar ────────────────────────────────────────────────────────────────

// Revolving trust banner, built from the shared app-category Chip (see
// components/chips.tsx). Live-verified figures: 45,169 places, 872 secure fields,
// 1,136 towns (rounded down). Colours/icons borrow from the app's categories
// where there's a match (secure fields = deep teal + fence, beaches = teal + palm).
type TrustChip = { label: string; cat: CatKey; selected?: boolean; icon: React.ReactNode };
const TRUST_CHIPS: TrustChip[] = [
  { label: "45,000+ places on the map", cat: "rust", selected: true, icon: <Paw /> },
  { label: "Matched to your dog's temperament", cat: "nature", icon: <Lu><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" /></Lu> },
  { label: "Free to browse", cat: "teal", selected: true, icon: <Lu><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Lu> },
  { label: "Ask Mylo, the guide who knows your dog", cat: "rust", icon: <Lu><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></Lu> },
  { label: "850+ secure dog fields", cat: "deepTeal", selected: true, icon: <Lu><path d="M4 3 2 5v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /><path d="M6 8h4" /><path d="M6 18h4" /><path d="m12 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /><path d="M14 8h4" /><path d="M14 18h4" /><path d="m20 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" /></Lu> },
  { label: "Dog policies checked, not assumed", cat: "ink", icon: <Lu><path d="M20 13c0 5-3.5 7.5-7.7 8.9a.9.9 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z" /><path d="m9 12 2 2 4-4" /></Lu> },
  { label: ANDROID_LIVE ? "14-day free trial, cancel any time" : "iOS now, Android coming soon", cat: "rust", selected: true, icon: <Lu><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Lu> },
  { label: "Made for reactive dogs", cat: "teal", icon: <Lu><path d="M20 13c0 5-3.5 7.5-7.7 8.9a.9.9 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z" /></Lu> },
  { label: "1,100+ towns and villages", cat: "woodland", selected: true, icon: <Lu><path d="M20 10c0 4.4-8 12-8 12s-8-7.6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></Lu> },
  { label: "Seasonal beach rules included", cat: "teal", icon: <Lu><path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" /><path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" /><path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" /><path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" /></Lu> },
  { label: "Reviewed by dog owners", cat: "nature", icon: <Lu><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" /></Lu> },
];

// A continuous right-to-left marquee, rendered twice so the track loops
// seamlessly. Pauses on hover and for reduced-motion.
function TrustBar() {
  return (
    <div className="group bg-white py-7">
      <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
        <div className="tb-marquee flex w-max gap-3.5">
          {[...TRUST_CHIPS, ...TRUST_CHIPS].map((chip, i) => (
            <span key={i} aria-hidden={i >= TRUST_CHIPS.length} className="flex-shrink-0">
              <Chip label={chip.label} cat={chip.cat} selected={chip.selected} icon={chip.icon} />
            </span>
          ))}
        </div>
      </div>
      <style>{`
        @keyframes tbMarquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        .tb-marquee { animation: tbMarquee 38s linear infinite; }
        .group:hover .tb-marquee { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .tb-marquee { animation: none; } }
      `}</style>
    </div>
  );
}

// ─── Features ─────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    title: "Mylo, your AI guide",
    description: "Just tell Mylo what you and your dog need in plain English, “a quiet pub with a water bowl”, and it finds the right spots from BarkFind's rated directory.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z" />
      </svg>
    ),
  },
  {
    title: "Everything on One Map",
    description: "Stop juggling multiple apps. BarkFind consolidates dog-friendly cafes, parks, restaurants, vets, groomers, and more onto a single interactive map.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
  },
  {
    title: "Advanced Filters",
    description: "Filter by off-lead areas, water access, indoor seating, and pet-fee transparency. Find exactly what you and your dog need, no guesswork.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
      </svg>
    ),
  },
  {
    title: "Paw Ratings & Verified Reviews",
    description: "Every location is rated with paws (1-5) by real dog owners. Photos, verified amenities, and honest reviews you can actually trust.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    ),
  },
  {
    title: "Real-Time Nearby Alerts",
    description: "Get notified when you're near a dog-friendly spot you haven't tried. Discover hidden gems on every walk.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
  {
    title: "Dog Profiles",
    description: "Add your dog's breed, size, and temperament so BarkFind can personalise recommendations to suit your specific dog.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    ),
  },
  {
    title: "Community Photos",
    description: "See real photos from dog owners before you go. Know exactly what to expect, no more turning up to a damp corner outside.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    title: "Save your favourite spots",
    description: "Keep the places that worked in one list, so your go-to cafes, parks and pubs are one tap away next time.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
  },
  {
    title: "Treats for reviewing",
    description: "Once you're using BarkFind, honest reviews earn treats: a little back on your subscription for helping other owners find their way.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
      </svg>
    ),
  },
];

function Features() {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-bold text-[#B74217] uppercase tracking-widest mb-3">Why BarkFind</p>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a] mb-5 leading-tight">
            Tired of Googling<br />"dog-friendly near me"?
          </h2>
          <p className="text-lg text-[#585858] max-w-2xl mx-auto leading-relaxed">
            BarkFind gives you community-backed recommendations, not outdated listings that call a damp bench outside "dog-friendly".
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group bg-white rounded-2xl p-7 flex flex-col gap-4 border border-stone-100 shadow-sm shadow-stone-100 hover:shadow-md hover:shadow-stone-200 hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="w-11 h-11 rounded-full bg-[#B74217] flex items-center justify-center text-white flex-shrink-0">
                {f.icon}
              </div>
              <div>
                <h3 className="font-bold text-[#1a1a1a] text-base mb-1.5">{f.title}</h3>
                <p className="text-sm text-[#585858] leading-relaxed">{f.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Reactive dogs band ───────────────────────────────────────────────────────

// Owned, long-form surface, so it leads with reactivity (see brand voice). Teal
// band to set it apart from the cream/white sections and tie to the reactive
// cues used across Discover. Links to the /reactive-dogs pillar.
function ReactiveBand() {
  return (
    <Banner bg="#EAF4F3">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <p className="text-sm font-bold text-[#2F6F6C] uppercase tracking-widest mb-3">For reactive dogs</p>
        <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a] mb-5 leading-tight">
          Built for the dog who can't<br className="hidden sm:block" /> settle just anywhere
        </h2>
        <p className="text-lg text-[#585858] max-w-2xl mx-auto leading-relaxed mb-8">
          BarkFind started with Mylo, a reactive Vizsla who needs space, a quiet corner and room away
          from other dogs. If your dog is the same, the app is built to tell you which places actually
          work before you set off, not just which ones let dogs in.
        </p>
        <a
          href="/reactive-dogs"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#3F8C89] text-white font-bold text-sm hover:bg-[#2F6F6C] transition-colors shadow-sm"
        >
          Finding places for a reactive dog
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </Banner>
  );
}

// ─── Rewards Section ──────────────────────────────────────────────────────────

// Brand paw mark (matches in-app rating icon)
function PawMark({ className = "", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill={color} className={className} aria-hidden="true">
      <path d="M7.29239 19.4593C8.11648 20.724 9.40644 21.4576 10.6485 21.4978C11.2588 21.5175 11.8582 21.3693 12.3828 21.0295C13.167 20.5196 13.6537 19.6758 13.7571 18.652C13.8591 17.6714 13.5952 16.6357 13.0081 15.7355C12.4209 14.8353 11.5826 14.1757 10.6464 13.8698C9.66742 13.5516 8.69637 13.6553 7.91763 14.1654C6.33819 15.1955 6.05616 17.5651 7.29239 19.4593Z"/>
      <path d="M16.4619 15.7553C17.3854 15.6176 18.1874 15.0543 18.708 14.1683C19.2112 13.3196 19.4019 12.2715 19.2471 11.2069C18.9192 8.97445 17.1434 7.38172 15.2804 7.65127C14.3569 7.789 13.5602 8.35251 13.0344 9.23292C12.5313 10.0816 12.3404 11.1351 12.4954 12.1942C12.6502 13.2588 13.133 14.2097 13.8573 14.8818C14.4716 15.4477 15.2022 15.7579 15.9474 15.7819C16.1202 15.7875 16.2936 15.7769 16.4619 15.7553Z"/>
      <path d="M27.8596 12.6908C28.0826 11.6438 27.9602 10.5803 27.5129 9.70083C27.045 8.78829 26.2864 8.17451 25.3738 7.97742C24.4609 7.78573 23.5176 8.03635 22.7183 8.68086C21.952 9.30482 21.4088 10.2225 21.1857 11.2695C20.7144 13.4761 21.8298 15.5935 23.666 15.9881C23.8379 16.0207 24.0048 16.0423 24.1722 16.0477C25.8409 16.1016 27.4324 14.6988 27.8596 12.6908Z"/>
      <path d="M25.1617 21.7288C24.7014 21.5842 24.3454 21.2267 24.1824 20.7511C23.5508 18.8818 21.9151 17.6396 20.0141 17.5781C18.1078 17.5165 16.3951 18.6559 15.6443 20.4751C15.4507 20.9446 15.0725 21.2729 14.6092 21.3877C12.4408 21.9069 10.8223 23.8115 10.7544 25.9123C10.6687 28.5639 12.6726 30.7911 15.227 30.8737C16.1235 30.9027 17.0285 30.667 17.8439 30.196C18.9679 29.5404 20.2856 29.583 21.3649 30.3099C22.1427 30.8324 23.0307 31.126 23.9271 31.1549C26.4815 31.2375 28.6251 29.1444 28.7109 26.4928C28.7789 24.3866 27.2866 22.3868 25.1617 21.7288Z"/>
      <path d="M33.5237 17.4148C33.4813 16.3863 33.05 15.5127 32.3004 14.9533C31.5562 14.3941 30.5939 14.2278 29.5964 14.4821C28.6424 14.7269 27.7579 15.3309 27.1192 16.1914C25.7686 18.002 25.897 20.3849 27.4012 21.5147C27.8921 21.882 28.4804 22.0794 29.1069 22.0996C29.4309 22.1101 29.7673 22.0723 30.1053 21.9859C31.0646 21.7412 31.9437 21.1372 32.5824 20.2766C33.2265 19.4162 33.5621 18.3999 33.5237 17.4148Z"/>
    </svg>
  );
}

const REWARDS = [
  {
    points: 10,
    reward: "25% off",
    detail: "off a monthly bill",
    icon: (
      <div className="w-9 h-9 rounded-full bg-[#4FA4A1]/10 flex items-center justify-center flex-shrink-0">
        <PawMark className="w-5 h-5" color="#4FA4A1" />
      </div>
    ),
  },
  {
    points: 20,
    reward: "50% off",
    detail: "off a monthly bill",
    icon: (
      <div className="w-9 h-9 rounded-full bg-[#4FA4A1]/15 flex items-center justify-center flex-shrink-0">
        <PawMark className="w-5 h-5" color="#3d8a87" />
      </div>
    ),
  },
  {
    points: 50,
    reward: "1 Year Free",
    detail: "lifetime · one-time",
    highlight: true,
    icon: (
      <div className="w-9 h-9 rounded-full bg-[#B74217] flex items-center justify-center flex-shrink-0">
        <svg className="w-[18px] h-[18px] text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3 8.5l3.2 2.4a.75.75 0 0 0 1.13-.27L9.9 5.4a.75.75 0 0 1 1.34 0l2.57 5.23a.75.75 0 0 0 1.13.27L18.99 8.5a.75.75 0 0 1 1.19.74l-1.2 6.86a1 1 0 0 1-.99.83H6.01a1 1 0 0 1-.99-.83L3.82 9.24A.75.75 0 0 1 5 8.5z"/>
          <rect x="5.5" y="18" width="13" height="2.2" rx="1" />
        </svg>
      </div>
    ),
  },
];

function Rewards() {
  return (
    <Banner bg="#F5F3EF">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Left: copy */}
          <div className="flex-1 text-center lg:text-left">
            <div className="mb-5 flex justify-center lg:justify-start">
              <Chip label="Upcoming Treats" cat="teal" icon={<Paw />} />
            </div>
            <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a] mb-5 leading-tight">
              Review places.<br />
              <span className="text-[#4FA4A1]">Earn real rewards.</span>
            </h2>
            <p className="text-lg text-[#585858] mb-8 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Every review earns points: one per review, or two when you add a description of 40 characters or more. The more points you earn, the more you save, all the way up to a full year free.
            </p>
            <p className="text-sm text-[#585858] bg-white rounded-xl px-4 py-3 inline-block border border-stone-100">
              When Treats go live, hit a points tier and claim in the app, and the reward applies to your next bill, no code to enter. Percentage discounts are for monthly plans; annual members get time added to their subscription instead. Fifty points earns a free year on either plan.
            </p>
            <p className="mt-4">
              <a href="/treats" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B74217] hover:underline">
                How Treats work
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
              </a>
            </p>
          </div>

          {/* Right: milestone cards */}
          <div className="flex-1 w-full max-w-md mx-auto lg:mx-0">
            <div className="rounded-2xl border border-stone-100 shadow-sm overflow-hidden mb-4 bg-white">
              <div className="px-6 py-5" style={{ background: "linear-gradient(135deg, #4FA4A1 0%, #3d8a87 100%)" }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-bold text-base">Upcoming Treats</span>
                </div>
                <div className="flex items-center justify-between text-white/70 text-xs mb-2">
                  <span>0 points</span>
                  <span>10 to go</span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full w-0 bg-white rounded-full" />
                </div>
              </div>

              <div className="divide-y divide-stone-100">
                {REWARDS.map((r) => (
                  <div key={r.points} className={`flex items-center justify-between px-6 py-4 ${r.highlight ? "bg-[#FAEFD1]/40" : "bg-white"}`}>
                    <div className="flex items-center gap-3">
                      {r.icon}
                      <div>
                        <p className="text-sm font-semibold text-[#1a1a1a]">
                          {r.points} points
                          <span className="mx-2 text-[#4FA4A1]">→</span>
                          <span className={r.highlight ? "text-[#B74217]" : "text-[#1a1a1a]"}>{r.reward}</span>
                        </p>
                        <p className="text-xs text-[#585858]">{r.detail}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#585858] bg-stone-100 px-2.5 py-1 rounded-full">Locked</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-center text-xs text-[#585858]">Monthly: a discount off your next bill · Annual: time added to your subscription · 50 points: a free year on either plan</p>
          </div>
        </div>
      </div>
    </Banner>
  );
}

// ─── How It Works ─────────────────────────────────────────────────────────────

const STEPS = [
  {
    number: "01",
    title: "Download BarkFind",
    description: "Get BarkFind free from the App Store. You can browse straight away, and make an account when you want to review or save a place.",
  },
  {
    number: "02",
    title: "Add your dog",
    description: "Set up your dog's profile in under a minute so Mylo can tailor recommendations to your pup.",
  },
  {
    number: "03",
    title: "Explore & review",
    description: "Discover dog-friendly spots near you, save your favourites, and share reviews with the community.",
  },
];

function HowItWorks() {
  return (
    <Banner id="how-it-works" bg="linear-gradient(135deg, #FAEFD1 0%, #f5e8c8 100%)">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-bold text-[#B74217] uppercase tracking-widest mb-3">Getting Started</p>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a] mb-5">How it works</h2>
          <p className="text-lg text-[#585858] max-w-xl mx-auto">Getting started takes less than two minutes.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 relative">
          {/* Connector line on desktop */}
          <div className="hidden md:block absolute top-10 left-[calc(16.7%+1rem)] right-[calc(16.7%+1rem)] h-px bg-[#B74217]/20" />

          {STEPS.map((step) => (
            <div key={step.number} className="flex flex-col items-center text-center gap-4 relative">
              <div className="w-16 h-16 rounded-full bg-white shadow-md shadow-[#B74217]/10 flex items-center justify-center flex-shrink-0 relative z-10">
                <span className="font-serif text-xl font-bold text-[#B74217]">{step.number}</span>
              </div>
              <div>
                <h3 className="font-bold text-[#1a1a1a] text-lg mb-2">{step.title}</h3>
                <p className="text-[#585858] text-sm leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Banner>
  );
}

// ─── Pricing ──────────────────────────────────────────────────────────────────

// Prices are the single source of truth. The savings badge and "months free"
// are derived from them, never hardcoded, so they can't silently go stale if a
// price changes. Months are rounded DOWN so the claim is never overstated.
const MONTHLY_PRICE = 5.99;
const ANNUAL_PRICE = 39.99;
const YEAR_AT_MONTHLY = MONTHLY_PRICE * 12;
const SAVE_PCT = Math.round(((YEAR_AT_MONTHLY - ANNUAL_PRICE) / YEAR_AT_MONTHLY) * 100);
const MONTHS_FREE = Math.floor((YEAR_AT_MONTHLY - ANNUAL_PRICE) / MONTHLY_PRICE);

// Free, and stays free: browsing, reading and writing reviews, your dog's profile,
// and anything already saved. None of this needs a subscription.
const FREE_FEATURES = [
  "Browse the map and open any place, with its amenities, opening hours, the venue's own dog policy and official council restrictions",
  "Read community reviews and paw ratings",
  "Write your own reviews and add photos",
  "Your dog's profile",
  "Every spot you have already saved stays yours, even if you never subscribe",
];

// The four premium features (from the app's PremiumGate): search, mylo, save,
// recommendations. Shared by both paid plans; Mylo's allowance differs by plan.
const SHARED_FEATURES = [
  "Search built around your dog, not just what's nearby",
  "Save new spots as you find them",
  "Recommendations matched to your dog's temperament, size and how they cope indoors",
];

function Pricing() {
  const downloadHref = useDownloadHref();
  const [annual, setAnnual] = useState(true);
  const monthlyEquiv = (ANNUAL_PRICE / 12).toFixed(2);
  const tick = (
    <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#4FA4A1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </svg>
  );
  // Billing pills: each owns a colour (Monthly rust, Annual teal). Active fills
  // that colour with white text; the unused one is white with a hairline border.
  const segBase = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors";

  return (
    <section id="pricing" className="py-24 bg-white">
      <div className="mx-auto max-w-5xl px-6">
        <div className="mb-12 text-center">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-[#B74217]">Pricing</p>
          <h2 className="mb-5 font-serif text-3xl text-[#1a1a1a] md:text-4xl lg:text-5xl">Simple, transparent pricing</h2>
          <p className="mx-auto max-w-xl text-lg text-[#585858]">
            Browsing and reading are free. A subscription adds search, Ask Mylo and more, starting with a 14-day free trial you can cancel anytime before it renews.
          </p>
        </div>

        <div className="grid items-stretch gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {/* Always free */}
          <div className="flex flex-col rounded-[24px] bg-white p-7 ring-1 ring-black/[0.07] shadow-[0_4px_20px_rgba(40,30,15,0.05)] sm:p-8">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#4FA4A1]">Always free</p>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-4xl font-bold text-[#1a1a1a]">£0</span>
              <span className="text-sm text-[#585858]">no account needed</span>
            </div>
            <p className="mb-6 mt-1 text-sm text-[#585858]">Browse and read, forever. Your saved spots and your own reviews stay yours, always.</p>
            <ul className="flex flex-1 flex-col gap-2.5">
              {FREE_FEATURES.map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm text-[#1a1a1a]">{tick}<span>{text}</span></li>
              ))}
            </ul>
            <a href="/discover" className="mt-6 rounded-full border border-[#EDE6D6] bg-white px-5 py-3 text-center text-sm font-bold text-[#1a1a1a] transition-colors hover:border-[#B74217]/40 hover:text-[#B74217]">
              Browse now
            </a>
          </div>

          {/* Premium */}
          <div
            className="relative flex flex-col rounded-[24px] p-7 ring-1 ring-black/[0.07] shadow-[0_12px_40px_rgba(40,30,15,0.10)] sm:p-8"
            style={{ background: "linear-gradient(150deg, #FFFFFF 0%, #FCF7EF 48%, #F7F0E2 100%)" }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#B74217]">Premium</p>
              <div className="inline-flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  aria-pressed={!annual}
                  className={`${segBase} ${!annual ? "bg-[#B74217] text-white shadow-sm shadow-[#B74217]/20" : "border border-[#E7DECB] bg-white text-[#B74217] hover:border-[#B74217]/50"}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  aria-pressed={annual}
                  className={`${segBase} ${annual ? "bg-[#4FA4A1] text-white shadow-sm shadow-[#4FA4A1]/20" : "border border-[#E7DECB] bg-white text-[#2F6F6C] hover:border-[#4FA4A1]/50"}`}
                >
                  Annual · Save {SAVE_PCT}%
                </button>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-5xl font-bold text-[#1a1a1a]">£{annual ? monthlyEquiv : MONTHLY_PRICE.toFixed(2)}</span>
              <span className="mb-1 text-sm text-[#585858]">/month{annual ? ", billed yearly" : ""}</span>
            </div>
            <p className="mb-5 mt-1.5 text-sm text-[#585858]">
              {annual ? `£${ANNUAL_PRICE.toFixed(2)} a year, about ${MONTHS_FREE} months free` : "Billed monthly, cancel anytime"}
            </p>
            <ul className="flex flex-1 flex-col gap-2.5">
              {SHARED_FEATURES.map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm text-[#1a1a1a]">{tick}<span>{text}</span></li>
              ))}
              <li className="flex items-start gap-2.5 text-sm text-[#1a1a1a]">{tick}<span className="font-bold">Ask Mylo: {annual ? "60" : "15"} questions a day</span></li>
              <li className="flex items-start gap-2.5 text-sm text-[#1a1a1a]">{tick}<a href="/treats" className="font-bold underline decoration-dotted underline-offset-2 hover:text-[#B74217]">Review rewards: earn points toward discounts</a></li>
            </ul>
            <a href={downloadHref} className="mt-6 rounded-full bg-[#B74217] px-5 py-3.5 text-center text-sm font-bold text-white shadow-sm shadow-[#B74217]/20 transition-colors hover:bg-[#9d3814]">
              Start 14-day free trial
            </a>
            <p className="mt-3 text-center text-xs text-[#8a857c]">Full access during the trial, cancel anytime</p>
          </div>
        </div>

        {/* 14-day trial value-add banner */}
        <div className="mt-6 flex flex-col items-center gap-4 rounded-[24px] bg-[#FBF5EC] p-5 text-center ring-1 ring-black/[0.07] sm:flex-row sm:p-6 sm:text-left">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#B74217]">
            <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-base font-bold text-[#1a1a1a]">14-day free trial, full access, every feature</p>
            <p className="mt-0.5 text-sm text-[#585858]">Pay nothing for 14 days. It becomes a paid plan when the trial ends, unless you cancel first. During the trial you get the full annual Ask Mylo allowance, so you can try BarkFind at its best.</p>
          </div>
        </div>

        <p className="mx-auto mt-10 max-w-2xl text-center text-xs text-[#8a857c]">
          Ask Mylo questions are counted over a rolling 30 days rather than a calendar month, and fair-use limits apply. Prices apply in the app.
        </p>
      </div>
    </section>
  );
}

// ─── Testimonials ─────────────────────────────────────────────────────────────

const TESTIMONIALS = [
  {
    quote: "Finally an app that actually helps me plan walks with my dog. I've discovered three new cafes in my area that I'd walked past for years without knowing they were dog-friendly.",
    author: "Sarah M.",
    role: "Labrador owner, London",
    initial: "S",
  },
  {
    quote: "The paw rating system is genius. I can tell at a glance whether a place is genuinely welcoming to dogs or just tolerates them. Made our last holiday trip so much easier.",
    author: "James R.",
    role: "Golden Retriever owner, Edinburgh",
    initial: "J",
  },
  {
    quote: "I love that other dog owners leave photos. You can see exactly what the space looks like, no more turning up to a 'dog-friendly' pub that means a damp corner outside.",
    author: "Priya K.",
    role: "Dachshund owner, Manchester",
    initial: "P",
  },
];

function Testimonials() {
  return (
    <Banner bg="linear-gradient(135deg, #FAEFD1 0%, #f5e8c8 100%)">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-bold text-[#B74217] uppercase tracking-widest mb-3">From our beta testers</p>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a]">
            What dog owners say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.author}
              className="bg-white rounded-2xl p-7 flex flex-col gap-5 shadow-sm shadow-stone-200 border border-stone-50"
            >
              {/* Paw rating + beta pill */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} width="20" height="20" viewBox="0 0 40 40" fill="#B74217">
                    <path d="M7.29239 19.4593C8.11648 20.724 9.40644 21.4576 10.6485 21.4978C11.2588 21.5175 11.8582 21.3693 12.3828 21.0295C13.167 20.5196 13.6537 19.6758 13.7571 18.652C13.8591 17.6714 13.5952 16.6357 13.0081 15.7355C12.4209 14.8353 11.5826 14.1757 10.6464 13.8698C9.66742 13.5516 8.69637 13.6553 7.91763 14.1654C6.33819 15.1955 6.05616 17.5651 7.29239 19.4593Z"/>
                    <path d="M16.4619 15.7553C17.3854 15.6176 18.1874 15.0543 18.708 14.1683C19.2112 13.3196 19.4019 12.2715 19.2471 11.2069C18.9192 8.97445 17.1434 7.38172 15.2804 7.65127C14.3569 7.789 13.5602 8.35251 13.0344 9.23292C12.5313 10.0816 12.3404 11.1351 12.4954 12.1942C12.6502 13.2588 13.133 14.2097 13.8573 14.8818C14.4716 15.4477 15.2022 15.7579 15.9474 15.7819C16.1202 15.7875 16.2936 15.7769 16.4619 15.7553Z"/>
                    <path d="M27.8596 12.6908C28.0826 11.6438 27.9602 10.5803 27.5129 9.70083C27.045 8.78829 26.2864 8.17451 25.3738 7.97742C24.4609 7.78573 23.5176 8.03635 22.7183 8.68086C21.952 9.30482 21.4088 10.2225 21.1857 11.2695C20.7144 13.4761 21.8298 15.5935 23.666 15.9881C23.8379 16.0207 24.0048 16.0423 24.1722 16.0477C25.8409 16.1016 27.4324 14.6988 27.8596 12.6908Z"/>
                    <path d="M25.1617 21.7288C24.7014 21.5842 24.3454 21.2267 24.1824 20.7511C23.5508 18.8818 21.9151 17.6396 20.0141 17.5781C18.1078 17.5165 16.3951 18.6559 15.6443 20.4751C15.4507 20.9446 15.0725 21.2729 14.6092 21.3877C12.4408 21.9069 10.8223 23.8115 10.7544 25.9123C10.6687 28.5639 12.6726 30.7911 15.227 30.8737C16.1235 30.9027 17.0285 30.667 17.8439 30.196C18.9679 29.5404 20.2856 29.583 21.3649 30.3099C22.1427 30.8324 23.0307 31.126 23.9271 31.1549C26.4815 31.2375 28.6251 29.1444 28.7109 26.4928C28.7789 24.3866 27.2866 22.3868 25.1617 21.7288Z"/>
                    <path d="M33.5237 17.4148C33.4813 16.3863 33.05 15.5127 32.3004 14.9533C31.5562 14.3941 30.5939 14.2278 29.5964 14.4821C28.6424 14.7269 27.7579 15.3309 27.1192 16.1914C25.7686 18.002 25.897 20.3849 27.4012 21.5147C27.8921 21.882 28.4804 22.0794 29.1069 22.0996C29.4309 22.1101 29.7673 22.0723 30.1053 21.9859C31.0646 21.7412 31.9437 21.1372 32.5824 20.2766C33.2265 19.4162 33.5621 18.3999 33.5237 17.4148Z"/>
                  </svg>
                ))}
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4FA4A1]/12 text-[#4FA4A1] text-[11px] font-bold whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4FA4A1]" />
                  Beta tester
                </span>
              </div>

              <p className="text-[#1a1a1a] text-sm leading-relaxed flex-1">"{t.quote}"</p>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <div className="w-9 h-9 rounded-full bg-[#B74217] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {t.initial}
                </div>
                <div>
                  <p className="font-bold text-sm text-[#1a1a1a]">{t.author}</p>
                  <p className="text-xs text-[#585858]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Banner>
  );
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  { q: "How do I get started?", a: "Download BarkFind free from the App Store. You can browse straight away, and make an account when you want to review or save a place." },
  { q: "How does the free trial work?", a: "New subscribers get a 14-day free trial. It's card-gated through Apple: you add a payment method to begin, but you're charged £0 up front. After 14 days it auto-renews into your chosen plan (Monthly £5.99 or Annual £39.99) unless you cancel before then." },
  { q: "What happens after my trial ends?", a: "If you don't subscribe, BarkFind switches to read-only rather than locking you out. You keep your saved spots, your profile and dog profile, and your own reviews, and you can still read other people's reviews and leave new ones. You lose searching for new places, Ask Mylo, saving new favourites, and dog-profile recommendations until you subscribe." },
  { q: "Is BarkFind available on Android?", a: ANDROID_LIVE ? "Yes. BarkFind is on Google Play as well as the App Store, UK only, with the same prices and the same 14-day free trial." : "BarkFind is on iOS first. Android is on the roadmap and coming soon. Join the list on our homepage to be the first to know when it lands." },
  { q: "How are locations verified?", a: "Locations are verified through a combination of community reports, business owner claims, and our moderation team. A verified badge means the dog-friendly status has been confirmed." },
  { q: "What is a Dog Profile?", a: "A Dog Profile lets you add details about your dog, breed, size, temperament, so BarkFind can personalise recommendations based on what suits your dog specifically." },
  { q: "How do the review rewards work?", a: "Once you're using BarkFind, leaving honest reviews earns treats: a little back on your subscription for helping other owners find their way. What you get depends on whether you're on the monthly or annual plan. The full rules, and how claiming works, are on the Treats page." },
  { q: "Can I list my business on BarkFind?", a: "Yes. Business owners can claim their listing for free, and more business features are on the roadmap." },
  { q: "Is my data safe?", a: "Absolutely. We never sell your data. All personal information is stored securely and you can delete your account at any time." },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-bold text-[#B74217] uppercase tracking-widest mb-3">FAQ</p>
          <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-[#1a1a1a]">
            Common questions
          </h2>
        </div>

        <div className="flex flex-col gap-2">
          {FAQ_ITEMS.map((item, i) => (
            <div
              key={i}
              className={`rounded-xl border transition-all ${open === i ? "border-[#B74217]/20 bg-[#FAEFD1]/40" : "border-stone-100 bg-white hover:border-stone-200"}`}
            >
              <button
                className="w-full flex items-center justify-between text-left gap-4 px-5 py-4"
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="font-semibold text-[#1a1a1a] text-sm md:text-base">{item.q}</span>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${open === i ? "bg-[#B74217] text-white" : "bg-stone-100 text-[#585858]"}`}>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${open === i ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>
              {open === i && (
                <p className="px-5 pb-4 text-sm text-[#585858] leading-relaxed">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Download CTA ─────────────────────────────────────────────────────────────

function DownloadCTA() {
  const android = useIsAndroid();
  const appStoreBadge = (
    <a key="ios" href={APP_STORE_URL} aria-label="Download on the App Store" className="inline-block hover:opacity-90 transition-opacity">
      <img src="/app-store-badge.svg" alt="Download on the App Store" className="h-[52px] w-auto" />
    </a>
  );
  const playButton = (
    <GooglePlayButton key="play" className="h-[52px] w-auto" />
  );

  return (
    <section
      id="download"
      className="relative py-28 overflow-hidden"
      style={{ background: "linear-gradient(135deg, #B74217 0%, #9a3512 100%)" }}
    >
      {/* Decorative circles */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle, #fff 0%, transparent 70%)" }} />
      <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full opacity-10 pointer-events-none" style={{ background: "radial-gradient(circle, #F5F1E9 0%, transparent 70%)" }} />

      <div className="relative max-w-2xl mx-auto px-6 text-center">
        <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-white mb-5">Get BarkFind</h2>
        <p className="text-white/80 text-lg mb-8 leading-relaxed">
          Download BarkFind free and start a 14-day free trial.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {ANDROID_LIVE ? ordered(android, appStoreBadge, playButton) : appStoreBadge}
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="bg-[#1a1a1a] text-white/50 py-14">
      <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex flex-col items-center md:items-start gap-4">
          <img src="/barkfind-logo-white.png" alt="BarkFind" className="h-7 opacity-80" />
        </div>

        <nav className="flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          <a href="/treats" className="hover:text-white transition-colors">Treats</a>
          <a href="/discover" className="hover:text-white transition-colors">Discover</a>
          <a href="/reactive-dogs" className="hover:text-white transition-colors">Reactive dogs</a>
          <a href="/business" className="hover:text-white transition-colors">For Businesses</a>
          <a href="/support" className="hover:text-white transition-colors">Support</a>
          <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
          <a href="/terms" className="hover:text-white transition-colors">Terms</a>
          <a href="mailto:info@barkfind.com" className="hover:text-white transition-colors">Contact</a>
        </nav>

        <div className="flex items-center gap-4">
          <a
            href="https://www.instagram.com/barkfind"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            aria-label="Instagram"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
            </svg>
          </a>
          <a
            href="https://www.tiktok.com/@barkfindapp"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            aria-label="TikTok"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
            </svg>
          </a>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 mt-10 pt-6 border-t border-white/10 flex flex-col-reverse sm:flex-row items-center justify-between gap-6">
        <p className="text-xs text-center sm:text-left">© {new Date().getFullYear()} BarkFind. All rights reserved.</p>
        <div className="flex items-center gap-3">
          <a href={APP_STORE_URL} aria-label="Download on the App Store" className="inline-block hover:opacity-90 transition-opacity">
            <img src="/app-store-badge.svg" alt="Download on the App Store" className="h-10 w-auto" />
          </a>
          {ANDROID_LIVE && <GooglePlayButton className="h-10 w-auto" />}
        </div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  // Arriving at /#pricing, /#features or similar: the page renders on the client
  // after the browser has already tried to jump to the anchor, so scroll to it
  // once rendered, and again while images load and shift the layout.
  // The jump is instant (the site's smooth scrolling gets cut short while the
  // page is still settling) and stops as soon as the visitor scrolls themselves.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let userMoved = false;
    const stop = () => (userMoved = true);
    const go = () => {
      if (!userMoved) document.getElementById(id)?.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
    };
    const timers = [0, 300, 1000, 2000].map((ms) => window.setTimeout(go, ms));
    window.addEventListener("load", go, { once: true });
    for (const e of ["wheel", "touchstart", "keydown"]) window.addEventListener(e, stop, { once: true, passive: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("load", go);
      for (const e of ["wheel", "touchstart", "keydown"]) window.removeEventListener(e, stop);
    };
  }, []);

  useSeo({
    title: "BarkFind: Dog-friendly places, found in seconds.",
    description:
      "BarkFind is a UK app for finding dog-friendly places reviewed by dog owners: cafes, pubs, parks, restaurants and more on one map.",
    path: "/",
    jsonLd: [organizationSchema, softwareApplicationSchema, faqSchema(FAQ_ITEMS)],
  });
  return (
    <div className="min-h-screen font-sans bg-white">
      <Nav />
      <Hero />
      <TrustBar />
      <NearbyPlaces />
      <AppShowcase />
      <Mylo />
      <Features />
      <ReactiveBand />
      <HowItWorks />
      <Pricing />
      <Rewards />
      <FAQ />
      <DownloadCTA />
      <Footer />
      <BonfireBanner /> {/* TEMPORARY: seasonal, self-hides after 10 Nov 2026 */}
    </div>
  );
}
