import { useState, useRef } from "react";
import { useDownloadHref, trackDownloadClick } from "../lib/platform";

// The floating, curved mega-nav used across the whole site (homepage and every
// PageShell page). One source of truth: edit the menus here.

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
      { label: "For reactive dogs", href: "/reactive-dogs", desc: "Places that suit a reactive dog, not just allow one" },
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

export default function SiteNav() {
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
          <a href={downloadHref} onClick={() => trackDownloadClick(downloadHref, "header")} className="hidden rounded-full bg-[#B74217] px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#B74217]/30 transition-colors hover:bg-[#9d3814] md:inline-flex">
            Get the free app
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

      {/* Mobile menu: sections split by a hairline so Product / Discover / More
          read as distinct groups. */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1180px] rounded-[22px] bg-white p-5 shadow-[0_16px_40px_rgba(40,30,15,0.16)] ring-1 ring-black/[0.07] md:hidden">
          {NAV_MENUS.map((menu, i) => (
            <div key={menu.id} className={i > 0 ? "mt-4 border-t border-[#EDE6D6] pt-4" : ""}>
              <p className="mb-2 px-1 text-xs font-extrabold uppercase tracking-widest text-[#B74217]">{menu.label}</p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                {menu.items.map((it) => (
                  <a key={it.href} href={it.href} onClick={() => setMobileOpen(false)} className="rounded-xl px-2 py-2 text-sm font-semibold text-[#1a1a1a] hover:bg-[#FBF5EC]">{it.label}</a>
                ))}
              </div>
            </div>
          ))}
          <a href={downloadHref} onClick={() => { trackDownloadClick(downloadHref, "header"); setMobileOpen(false); }} className="mt-5 block rounded-full bg-[#B74217] px-5 py-3 text-center text-sm font-bold text-white">Get the free app</a>
        </div>
      )}
    </header>
  );
}
