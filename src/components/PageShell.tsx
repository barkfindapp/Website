import SiteNav from "./SiteNav";
import SiteFooter from "./SiteFooter";

// Shared layout for secondary pages (Support, Business, Discover, Privacy,
// Terms, Treats, Reactive dogs and the rest). It wears the same chrome as the
// homepage: the floating mega-nav, a top-filled hero panel with a curved
// bottom and the card hairline, and the shared footer.

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl md:text-3xl text-[#1a1a1a] mb-4">{title}</h2>
      <div className="flex flex-col gap-4 text-[#444] leading-relaxed">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="flex flex-col gap-2.5 list-none">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#B74217] flex-shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// The homepage hero's sand gradient, reused so every page's header matches.
const HERO_BG = "linear-gradient(150deg, #FFFFFF 0%, #FBF5EC 46%, #F2E9D6 100%)";

export default function PageShell({
  title,
  subtitle,
  meta,
  eyebrow,
  compact,
  children,
  maxWidth = "max-w-3xl",
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  // Small kicker line above the h1 (used by the creator pages). Undefined = not rendered.
  eyebrow?: string;
  // Tighter hero/body padding and a smaller phone h1, so a short page fits one phone
  // screen (used by the creator pages). Undefined = the default spacing below, unchanged.
  compact?: boolean;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="min-h-screen font-sans bg-white text-[#212121]">
      <SiteNav />

      {/* Hero: fills to the very top under the floating nav, curved bottom edge. */}
      <section className="relative z-0 -mt-[68px] px-3 sm:px-5 lg:px-8 pb-3 md:pb-5">
        <div
          className="relative overflow-hidden rounded-b-[32px] ring-1 ring-black/[0.07] mx-auto max-w-[1760px]"
          style={{ background: HERO_BG }}
        >
          <div className={`${maxWidth} mx-auto px-6 ${compact ? "pt-24 pb-9" : "pt-28 md:pt-36 pb-14 md:pb-16"}`}>
            {eyebrow && (
              <p className="text-sm font-bold uppercase tracking-widest text-[#B74217] mb-2">{eyebrow}</p>
            )}
            <h1 className={`font-serif ${compact ? "text-3xl md:text-5xl" : "text-4xl md:text-5xl"} text-[#1a1a1a] mb-3`}>{title}</h1>
            {subtitle && <p className="text-lg text-[#585858] max-w-2xl leading-relaxed">{subtitle}</p>}
            {meta && <p className="text-sm text-[#585858] font-semibold">{meta}</p>}
          </div>
        </div>
      </section>

      {/* Body */}
      <main className={`${maxWidth} mx-auto px-6 ${compact ? "py-9" : "py-12 md:py-14"}`}>{children}</main>

      <SiteFooter />
    </div>
  );
}
