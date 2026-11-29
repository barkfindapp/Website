import { useMemo, useState } from "react";
import PageShell, { Section } from "../../components/PageShell";
import NotFound from "../NotFound";
import { SITE_URL, breadcrumbSchema, faqSchema, useSeo } from "../../lib/seo";
import {
  events,
  formatDate,
  guideBySlug,
  guides,
  news,
  newsBySlug,
  type EventItem,
  type Guide,
  type NewsPost,
} from "./data";
import {
  BrandBlock,
  Breadcrumbs,
  DownloadCta,
  ListingCard,
  NewsCard,
  PhotoCredit,
  PlaceCard,
  Prose,
  TownSearch,
  placesLabel,
  plural,
  type Crumb,
} from "./parts";
import GuideExplorer from "./GuideExplorer";

// Router for the Discover section. Every page here renders from build-time
// JSON (see ./data.ts). A path with no published piece behind it falls through
// to the homepage, exactly like any other unknown URL: no stubs, no
// "coming soon" pages.

const HOME: Crumb = { name: "Home", path: "/" };
const DISCOVER: Crumb = { name: "Discover", path: "/discover" };
const GUIDES: Crumb = { name: "Dog-friendly guides", path: "/dog-friendly" };
const NEWS: Crumb = { name: "News", path: "/news" };
const EVENTS: Crumb = { name: "Events", path: "/events" };

const WIDE = "max-w-6xl";
const SEE_ALL = "font-semibold text-[#B74217] hover:underline";

// Must match METHOD_SLUG in scripts/build-resources.mjs.
const METHOD_PATH = "/dog-friendly/how-guides-are-made";
const DISCOVER_IMAGE = "/og-discover.png";
// og-discover.png is 1200x630; this alt describes the Discover share card.
const DISCOVER_IMAGE_ALT = "BarkFind Discover: dog-friendly town guides, news and events";

// Anything without a published page behind it is a 404, matching the server.
export default function ResourcesRoutes({ path }: { path: string }) {
  if (path === "/discover") return <DiscoverHub />;
  if (path === "/dog-friendly") return guides.length ? <GuideIndex /> : <NotFound />;
  if (path === METHOD_PATH) return guides.length ? <MethodPage /> : <NotFound />;
  if (path.startsWith("/dog-friendly/")) {
    const guide = guideBySlug(path.slice("/dog-friendly/".length));
    return guide ? <GuidePage guide={guide} /> : <NotFound />;
  }
  if (path === "/news") return news.length ? <NewsIndex /> : <NotFound />;
  if (path.startsWith("/news/")) {
    const post = newsBySlug(path.slice("/news/".length));
    return post ? <NewsPage post={post} /> : <NotFound />;
  }
  if (path === "/events") return events.length ? <EventsPage /> : <NotFound />;
  return <NotFound />;
}

function CardGrid({ children }: { children: React.ReactNode }) {
  return <ul className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-3">{children}</ul>;
}

// Filter and tab choices live in the query string (?q=, ?type=, ?area=,
// ?highlight=, ?reactive=, ?sort=) so a view can be shared or linked to.
function readParam(name: string) {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(name) || "";
}

function writeParam(name: string, value: string) {
  try {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(name, value);
    else params.delete(name);
    const q = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
  } catch {
    /* the filter still works without the URL */
  }
}

// ─── /discover ───────────────────────────────────────────────────────────────

type Tab = "guides" | "news" | "press";
const pressReleases = news.filter((n) => n.pressRelease);
const newsOnly = news.filter((n) => !n.pressRelease);

function textMatch(fields: (string | null | undefined)[], query: string) {
  const s = query.trim().toLowerCase();
  if (!s) return true;
  return fields.some((f) => f && f.toLowerCase().includes(s));
}

function DiscoverHub() {
  useSeo({
    title: "Discover dog-friendly places, news and events | BarkFind",
    description: "Dog-friendly town guides, news and events from BarkFind, free to read.",
    path: "/discover",
    image: DISCOVER_IMAGE,
    imageAlt: DISCOVER_IMAGE_ALT,
    imageWidth: 1200,
    imageHeight: 630,
  });
  // The search term lives in the URL (/discover?q=bonfire) so a view can be
  // shared or linked to.
  const [query, setQuery] = useState(() => readParam("q"));

  const tabsAvail: { id: Tab; label: string }[] = [
    ...(guides.length ? [{ id: "guides" as Tab, label: "Town guides" }] : []),
    ...(newsOnly.length ? [{ id: "news" as Tab, label: "News" }] : []),
    ...(pressReleases.length ? [{ id: "press" as Tab, label: "Press" }] : []),
  ];
  const firstTab = tabsAvail[0]?.id ?? "guides";
  const [tab, setTab] = useState<Tab>(() => {
    const t = readParam("type") as Tab;
    return tabsAvail.some((x) => x.id === t) ? t : firstTab;
  });
  function choose(t: Tab) {
    setTab(t);
    writeParam("type", t === firstTab ? "" : t);
  }

  const guideMatches = guides.filter((g) => textMatch([g.town, g.county], query));
  const newsMatches = newsOnly.filter((n) => textMatch([n.title, n.summary], query));
  const pressMatches = pressReleases.filter((n) => textMatch([n.title, n.summary], query));
  const countFor = (id: Tab) =>
    id === "guides" ? guideMatches.length : id === "news" ? newsMatches.length : pressMatches.length;
  const hasAny = guides.length + news.length > 0;

  return (
    <PageShell title="Discover" subtitle="Dog-friendly town guides, news and events from BarkFind." maxWidth={WIDE}>
      <Breadcrumbs items={[HOME, DISCOVER]} />

      {hasAny && (
        <div className="rounded-[22px] border border-[#EDE6D6] bg-[#F5F1E9] p-4 md:p-5">
          <TownSearch
            value={query}
            onChange={(v) => {
              setQuery(v);
              writeParam("q", v);
            }}
            label="Search town guides, news and press"
            placeholder="Search towns, news and press"
          />
          {tabsAvail.length > 1 && (
            <div role="tablist" aria-label="Discover" className="mt-3 flex flex-wrap gap-2">
              {tabsAvail.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => choose(t.id)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${
                    tab === t.id
                      ? "border-[#B74217] bg-[#B74217] text-white"
                      : "border-[#EDE6D6] bg-white text-[#1a1a1a] hover:border-[#B74217]/40"
                  }`}
                >
                  {t.label}
                  <span className={`ml-1.5 text-xs font-semibold ${tab === t.id ? "text-white/70" : "text-[#8a8275]"}`}>
                    {countFor(t.id)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "guides" &&
        (guides.length ? (
          <GuideExplorer guides={guides} query={query} />
        ) : (
          <p className="mt-8 text-[#585858]">Town guides are on the way.</p>
        ))}

      {tab === "news" && (
        <div className="mt-8" aria-live="polite">
          {newsMatches.length ? (
            <CardGrid>
              {newsMatches.map((n) => (
                <li key={n.slug}>
                  <NewsCard post={n} />
                </li>
              ))}
            </CardGrid>
          ) : (
            <p className="text-[#585858]">Nothing in the news matches that yet.</p>
          )}
        </div>
      )}

      {tab === "press" && (
        <div className="mt-8" aria-live="polite">
          {pressMatches.length ? (
            <CardGrid>
              {pressMatches.map((n) => (
                <li key={n.slug}>
                  <NewsCard post={n} />
                </li>
              ))}
            </CardGrid>
          ) : (
            <p className="text-[#585858]">No press releases match that yet.</p>
          )}
        </div>
      )}

      <a
        href="/reactive-dogs"
        className="mt-10 block rounded-[22px] border border-[#EDE6D6] bg-[#F5F1E9] p-5 md:p-6 hover:border-[#B74217]/40 transition-colors"
      >
        <p className="text-xs font-bold uppercase tracking-widest text-[#B74217] mb-1">For reactive dogs</p>
        <h2 className="font-serif text-xl md:text-2xl text-[#1a1a1a] mb-1">Finding places that suit a reactive dog</h2>
        <p className="text-[#585858] leading-relaxed">
          Room to spread out, a corner away from the door, space where another dog is not about to appear. How to find the
          places that work, and why it is the thing BarkFind cares about most.
        </p>
      </a>

      <DownloadCta />
    </PageShell>
  );
}

// ─── /dog-friendly ───────────────────────────────────────────────────────────

function GuideIndex() {
  useSeo({
    title: "Dog-friendly town guides | BarkFind",
    description: `Dog-friendly cafes, pubs, walks and beaches in ${plural(guides.length, "UK town")}, with local dog restrictions, from BarkFind.`,
    path: "/dog-friendly",
    image: DISCOVER_IMAGE,
    imageAlt: DISCOVER_IMAGE_ALT,
    imageWidth: 1200,
    imageHeight: 630,
    jsonLd: breadcrumbSchema([HOME, DISCOVER, GUIDES]),
  });
  const [query, setQuery] = useState(() => readParam("q"));

  return (
    <PageShell
      title="Dog-friendly town guides"
      subtitle="Places that welcome dogs, town by town, built from BarkFind's venue data and dog owners' reviews."
      maxWidth={WIDE}
    >
      <Breadcrumbs items={[HOME, DISCOVER, GUIDES]} />
      <div className="rounded-[22px] border border-[#EDE6D6] bg-[#F5F1E9] p-4 md:p-5">
        <TownSearch
          value={query}
          onChange={(v) => {
            setQuery(v);
            writeParam("q", v);
          }}
        />
      </div>
      <GuideExplorer guides={guides} query={query} />
      <DownloadCta />
    </PageShell>
  );
}

// ─── /dog-friendly/<town> ────────────────────────────────────────────────────

function GuidePage({ guide }: { guide: Guide }) {
  const path = `/dog-friendly/${guide.slug}`;
  const crumbs = [HOME, DISCOVER, GUIDES, { name: guide.town, path }];
  const image = `${SITE_URL}${guide.photo?.src || DISCOVER_IMAGE}`;
  useSeo({
    title: `${guide.seoTitle} | BarkFind`,
    description: guide.description,
    path,
    ogType: "article",
    image: guide.photo?.src,
    jsonLd: [
      breadcrumbSchema(crumbs),
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        ...(guide.publishedAt ? { datePublished: guide.publishedAt } : {}),
        ...(guide.updated ? { dateModified: guide.updated } : {}),
        mainEntityOfPage: `${SITE_URL}${path}`,
        image: [image],
        publisher: { "@type": "Organization", name: "BarkFind", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/barkfind-logo.png` } },
      },
      // Built from exactly the strings shown in the "Questions about dog rules" section.
      ...(guide.faq.length ? [faqSchema(guide.faq.map((f) => ({ q: f.question, a: f.answer })))] : []),
    ],
  });
  const nearby = guide.nearby.map((s) => guides.find((g) => g.slug === s)).filter((g): g is Guide => Boolean(g));
  const reactiveCount = guide.places.filter((p) => p.reactiveFriendly).length;

  return (
    <PageShell
      title={guide.title}
      subtitle={`${placesLabel(guide.venueCount)} · ${guide.county}`}
      meta={guide.updated ? `Updated ${formatDate(guide.updated)}` : undefined}
    >
      <Breadcrumbs items={crumbs} />
      <figure className="mb-8 overflow-hidden rounded-[22px] border border-[#EDE6D6]">
        {guide.photo ? (
          <div className="relative">
            <img
              src={guide.photo.src}
              alt={guide.photo.alt}
              width={guide.photo.width}
              height={guide.photo.height}
              className="h-56 w-full object-cover md:h-72"
            />
            <PhotoCredit photo={guide.photo} linked />
          </div>
        ) : (
          <BrandBlock town={guide.town} tall />
        )}
      </figure>
      {reactiveCount > 0 && (
        <a
          href="/reactive-dogs"
          className="mb-8 block rounded-[22px] border-l-4 border-[#3F8C89] bg-[#E2F0EF] px-5 py-4 transition-colors hover:bg-[#D2E8E6]"
        >
          <p className="font-bold text-[#1a1a1a]">Travelling with a reactive dog?</p>
          <p className="mt-1 text-[#2F6F6C]">
            {reactiveCount === 1
              ? "One place in this guide has space, an enclosure or room to keep your distance."
              : `${reactiveCount} places in this guide have space, an enclosure or room to keep your distance.`}{" "}
            More on finding places that suit a reactive dog.
          </p>
        </a>
      )}
      <div className="flex flex-col gap-4">
        {guide.blocks.map((b, i) => {
          const cards = guide.places.filter((p) => p.after === i);
          return (
            <div key={i}>
              <Prose html={b.html} />
              {cards.length > 0 && (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {cards.map((p) => (
                    <li key={p.id}>
                      <PlaceCard place={p} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {guide.faq.length > 0 && (
        <Section title="Questions about dog rules">
          <dl className="flex flex-col gap-5">
            {guide.faq.map((f) => (
              <div key={f.question}>
                <dt className="font-bold text-[#1a1a1a]">{f.question}</dt>
                <dd className="mt-1">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {nearby.length > 0 && (
        <Section title="Nearby town guides">
          <ul className="grid gap-3 sm:grid-cols-3">
            {nearby.map((g) => (
              <li key={g.slug}>
                <ListingCard href={`/dog-friendly/${g.slug}`} title={g.town} meta={placesLabel(g.venueCount)} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <p className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-6">
        <a href="/dog-friendly" className={SEE_ALL}>All dog-friendly town guides</a>
        <a href={METHOD_PATH} className={SEE_ALL}>How our town guides are made</a>
      </p>
      <DownloadCta placeCount={guide.venueCount} />
    </PageShell>
  );
}

// ─── /dog-friendly/how-guides-are-made ───────────────────────────────────────

function MethodPage() {
  const crumbs = [HOME, DISCOVER, GUIDES, { name: "How our town guides are made", path: METHOD_PATH }];
  useSeo({
    title: "How our town guides are made | BarkFind",
    description: "Where the facts in BarkFind's dog-friendly town guides come from, how they are checked, and how to report a mistake.",
    path: METHOD_PATH,
    jsonLd: breadcrumbSchema(crumbs),
  });
  return (
    <PageShell title="How our town guides are made" subtitle="Where the facts in our dog-friendly town guides come from, and how we check them.">
      <Breadcrumbs items={crumbs} />
      <Section title="What goes into a guide">
        <p>
          Each guide is drafted from BarkFind's own place data and nothing else: the venue's own dog policy where it
          publishes one, reviews from BarkFind members where there are any, opening hours and facilities. We do not add
          places or details that are not in that data.
        </p>
        <p>
          A town only gets a guide once we hold enough checked places there, such as cafes, pubs, restaurants, parks and
          beaches. A guide is a selection, not a complete list.
        </p>
      </Section>
      <Section title="Council dog rules">
        <p>
          Beach bans, lead rules and other local restrictions come from the council's own published rules. Each one names
          the council and the date we last checked it. Rules change, so always follow the signs when you arrive.
        </p>
      </Section>
      <Section title="Checked by a person">
        <p>
          Guides are drafted with the help of AI from the data above. Josh, who founded BarkFind, reads and approves every
          guide before it is published, and nothing goes live automatically. If we withdraw a guide, it comes off the site
          at the next update.
        </p>
      </Section>
      <Section title="Photos">
        <p>
          Town and place photos come from Geograph, credited to the photographer under a Creative Commons licence, or from
          the venue's own website, credited and linked. We never use Google photos.
        </p>
      </Section>
      <Section title="Money">
        <p>
          A venue cannot pay to be included in a guide or to change what a guide says about it. Anything paid for is
          labelled Paid partnership.
        </p>
      </Section>
      <Section title="Spotted a mistake?">
        <p>
          Email{" "}
          <a href="mailto:info@barkfind.com" className={SEE_ALL}>info@barkfind.com</a> with the town and the place. We
          check every report and correct the guide if it's wrong.
        </p>
      </Section>
      <p className="mt-8">
        <a href="/dog-friendly" className={SEE_ALL}>All dog-friendly town guides</a>
      </p>
      <DownloadCta />
    </PageShell>
  );
}

// ─── /news ───────────────────────────────────────────────────────────────────

function NewsIndex() {
  useSeo({
    title: "News and press releases | BarkFind",
    description: "News and press releases from BarkFind, the UK app for finding dog-friendly places.",
    path: "/news",
  });
  const rest = news.filter((n) => !n.pressRelease);

  return (
    <PageShell title="News" subtitle="What's new at BarkFind, with press releases for journalists first." maxWidth={WIDE}>
      <Breadcrumbs items={[HOME, DISCOVER, NEWS]} />
      {pressReleases.length > 0 && (
        <Section title="Press releases">
          <CardGrid>
            {pressReleases.map((n) => (
              <li key={n.slug}>
                <NewsCard post={n} />
              </li>
            ))}
          </CardGrid>
        </Section>
      )}
      {rest.length > 0 && (
        <Section title={pressReleases.length ? "More news" : "Latest"}>
          <CardGrid>
            {rest.map((n) => (
              <li key={n.slug}>
                <NewsCard post={n} />
              </li>
            ))}
          </CardGrid>
        </Section>
      )}
      <DownloadCta />
    </PageShell>
  );
}

// ─── /news/<slug> ────────────────────────────────────────────────────────────

function NewsPage({ post }: { post: NewsPost }) {
  const path = `/news/${post.slug}`;
  useSeo({
    title: `${post.title} | BarkFind`,
    description: post.summary,
    path,
    ogType: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.summary,
      ...(post.date ? { datePublished: post.date } : {}),
      mainEntityOfPage: `${SITE_URL}${path}`,
      image: [`${SITE_URL}/og-default.jpg`],
      author: { "@type": "Organization", name: "BarkFind", url: SITE_URL },
      publisher: { "@type": "Organization", name: "BarkFind", logo: { "@type": "ImageObject", url: `${SITE_URL}/barkfind-logo.png` } },
    },
  });

  return (
    <PageShell
      title={post.title}
      eyebrow={post.pressRelease ? "Press release" : undefined}
      meta={post.date ? formatDate(post.date) : undefined}
    >
      <Breadcrumbs items={[HOME, DISCOVER, NEWS, { name: post.title, path }]} />
      <Prose html={post.html} />
      {post.pressRelease && (
        <p className="mt-8 text-sm text-[#585858]">
          Press enquiries:{" "}
          <a href="mailto:info@barkfind.com" className={SEE_ALL}>info@barkfind.com</a>
        </p>
      )}
      <p className="mt-6">
        <a href="/news" className={SEE_ALL}>All news</a>
      </p>
      <DownloadCta />
    </PageShell>
  );
}

// ─── /events ─────────────────────────────────────────────────────────────────

function eventSchema(e: EventItem): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    startDate: e.date,
    description: e.summary,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: e.venueName || e.town || "United Kingdom",
      address: {
        "@type": "PostalAddress",
        ...(e.town ? { addressLocality: e.town } : {}),
        addressCountry: "GB",
      },
    },
    ...(e.sourceUrl ? { url: e.sourceUrl } : {}),
  };
}

function EventsPage() {
  const schema = useMemo(() => events.map(eventSchema), []);
  useSeo({
    title: "Events for dog owners | BarkFind",
    description: "Upcoming dog-friendly events, listed by BarkFind.",
    path: "/events",
    noindex: events.length === 0,
    jsonLd: schema.length ? schema : undefined,
  });

  return (
    <PageShell title="Events" subtitle="Upcoming events for dog owners.">
      <Breadcrumbs items={[HOME, DISCOVER, EVENTS]} />
      {events.length ? (
        <ul className="flex flex-col gap-5">
          {events.map((e) => (
            <li key={e.id} id={`event-${e.id}`} className="scroll-mt-24 rounded-[22px] border border-[#EDE6D6] px-5 py-5">
              <p className="text-sm font-bold text-[#B74217]">{formatDate(e.date, true)}</p>
              <h2 className="mt-1 font-serif text-2xl text-[#1a1a1a]">{e.title}</h2>
              {(e.town || e.venueName) && (
                <p className="mt-1 text-sm text-[#6b6b6b]">{[e.town, e.venueName].filter(Boolean).join(" · ")}</p>
              )}
              <div className="mt-3">
                <Prose html={e.html} />
              </div>
              {e.sourceUrl && (
                <p className="mt-3 text-sm">
                  <a href={e.sourceUrl} rel="noopener" className={SEE_ALL}>
                    Event details
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[#585858]">No upcoming events listed at the moment.</p>
      )}
      <DownloadCta />
    </PageShell>
  );
}
