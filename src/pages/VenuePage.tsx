import { useEffect, useState } from "react";
import PageShell from "../components/PageShell";
import { useSeo, SITE_URL, organizationSchema } from "../lib/seo";
import { useDownloadHref, trackDownloadClick } from "../lib/platform";
import { useVenuePhotoFit } from "../lib/venuePhoto";

// A public page per dog-friendly venue (/place/:slug). The taster level of our
// data only: category, street, BarkFind dog-policy reading and amenities. The
// paw rating, Mylo's verdict, opening times and reviews stay in the app.
// Data comes from window.__PLACE__ when the server rendered it, else /api/places.

type Photo =
  | { kind: "geograph"; src: string; width?: number; height?: number; credit: string; creditUrl: string | null; licence: string; licenceUrl: string | null }
  | { kind: "website"; src: string; credit: string; creditUrl: string }
  | null;

type Place = {
  slug: string;
  id: string;
  name: string;
  town: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  category: string | null;
  categoryLabel: string | null;
  street: string | null;
  policy: { kind: string; label: string } | null;
  amenities: string[];
  reactiveFriendly: boolean;
  photo: Photo;
};

declare global {
  interface Window {
    __PLACE__?: Place;
  }
}

function PlacePhoto({ place }: { place: Place }) {
  const [failed, setFailed] = useState(false);
  const fit = useVenuePhotoFit();
  const photo = place.photo;
  if (!photo || failed) {
    return (
      <div className="flex h-64 flex-col items-center justify-center border-b border-[#EDE6D6] bg-[#F5F1E9] px-6 text-center md:h-80">
        <span className="font-serif text-3xl text-[#1a1a1a]">{place.name}</span>
        <i aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-sm bg-[#B74217]" />
      </div>
    );
  }
  const link = "underline underline-offset-2 hover:text-white";
  return (
    <div className="relative h-64 bg-[#F5F1E9] md:h-80">
      <img
        src={photo.src}
        alt={place.name}
        loading="eager"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        onLoad={photo.kind === "website" ? fit.onLoad : undefined}
        className={photo.kind === "website" ? fit.cls : "h-full w-full object-cover"}
      />
      <span className="absolute bottom-2 right-2 max-w-[92%] truncate rounded-md bg-black/45 px-1.5 py-0.5 text-[11px] text-white/95">
        Photo:{" "}
        {photo.kind === "website" ? (
          <a href={photo.creditUrl} rel="noopener" referrerPolicy="no-referrer" className={link}>{photo.credit}</a>
        ) : (
          <>
            {photo.creditUrl ? <a href={photo.creditUrl} rel="noopener" className={link}>{photo.credit}</a> : photo.credit}
            {", "}
            {photo.licenceUrl ? <a href={photo.licenceUrl} rel="license noopener" className={link}>{photo.licence}</a> : photo.licence}
          </>
        )}
      </span>
    </div>
  );
}

function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "welcome" | "plain" }) {
  const cls = tone === "welcome" ? "bg-[#E3EFDF] text-[#3F6B44]" : "bg-[#E7E4E0] text-[#2F291E]";
  return <span className={`rounded-full px-3 py-1 text-sm font-bold ${cls}`}>{children}</span>;
}

function Content({ place }: { place: Place }) {
  const downloadHref = useDownloadHref();
  const mapHref =
    place.lat != null && place.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`
      : place.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address)}`
        : null;

  const policyLine = place.policy
    ? place.policy.kind === "welcome"
      ? "Dogs are welcome here."
      : "Dogs are welcome in parts of this venue."
    : "";
  const desc = [
    `${place.name}${place.town ? ` in ${place.town}` : ""} is a dog-friendly ${place.categoryLabel?.toLowerCase() || "place"}.`,
    policyLine,
  ]
    .filter(Boolean)
    .join(" ");

  useSeo({
    title: `${place.name}${place.town ? `, ${place.town}` : ""}: dog-friendly | BarkFind`,
    description: desc,
    path: `/place/${place.slug}`,
    jsonLd: [
      organizationSchema,
      {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: place.name,
        url: `${SITE_URL}/place/${place.slug}`,
        ...(place.address ? { address: place.address } : {}),
        ...(place.lat != null && place.lng != null
          ? { geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng } }
          : {}),
        ...(place.photo ? { image: place.photo.src } : {}),
        areaServed: { "@type": "Country", name: "United Kingdom" },
      },
    ],
  });

  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-[22px] border border-[#EDE6D6] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
        <PlacePhoto place={place} />
        <div className="px-6 py-6 md:px-8">
          {place.street && <p className="text-[#6b6b6b]">{place.street}</p>}

          {place.reactiveFriendly && (
            <a
              href="/reactive-dogs"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E2F0EF] px-3 py-1.5 text-sm font-bold text-[#2F6F6C] transition-colors hover:bg-[#D2E8E6]"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3F8C89]" />
              Good for a reactive dog
            </a>
          )}

          {(place.policy || place.amenities.length > 0) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {place.policy && <Chip tone={place.policy.kind === "welcome" ? "welcome" : "plain"}>{place.policy.label}</Chip>}
              {place.amenities.map((a) => (
                <Chip key={a}>{a}</Chip>
              ))}
            </div>
          )}

          {place.address && (
            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-sm font-bold uppercase tracking-widest text-[#B74217]">Where it is</p>
              <p className="mt-1.5 text-[#444]">{place.address}</p>
              {mapHref && (
                <a href={mapHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B74217] hover:underline">
                  Open in Maps
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M9 7h8v8" /></svg>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Taster, not the full record: the verdict and reviews are in the app. */}
        <div className="border-t border-[#EDE6D6] bg-[#FAEFD1] px-6 py-6 md:px-8">
          <p className="font-bold text-[#1a1a1a]">Mylo's verdict, opening times and reviews are in the app</p>
          <p className="mt-1 text-sm text-[#585858]">
            BarkFind checks the dog policy and the council restrictions so you know before you set off. The full picture, with
            your dog's profile, is in the app.
          </p>
          <a
            href={downloadHref}
            onClick={() => trackDownloadClick(downloadHref, "venue")}
            className="mt-4 inline-flex items-center rounded-full bg-[#B74217] px-6 py-3 font-bold text-white shadow-sm shadow-[#B74217]/30 transition-colors hover:bg-[#333333]"
          >
            Start free trial
          </a>
        </div>
      </div>

      <div className="mt-6 text-center">
        <a href={place.town ? `/discover?q=${encodeURIComponent(place.town)}` : "/discover"} className="text-sm font-semibold text-[#B74217] hover:underline">
          More dog-friendly places{place.town ? ` in ${place.town}` : ""}
        </a>
      </div>
    </div>
  );
}

function NotFound() {
  useSeo({ title: "Place not found | BarkFind", description: "This place is not on BarkFind.", path: "/place", noindex: true });
  return (
    <PageShell title="Place not found">
      <p className="text-[#444]">We could not find that place. Try the <a href="/discover" className="text-[#B74217] font-semibold hover:underline">Discover</a> page.</p>
    </PageShell>
  );
}

export default function VenuePage({ slug }: { slug: string }) {
  const [place, setPlace] = useState<Place | null | undefined>(
    typeof window !== "undefined" && window.__PLACE__?.slug === slug ? window.__PLACE__ : undefined
  );

  useEffect(() => {
    if (place !== undefined) return; // already have server-injected data
    let live = true;
    fetch(`/api/places?slug=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { place: Place }) => live && setPlace(d.place))
      .catch(() => live && setPlace(null));
    return () => {
      live = false;
    };
  }, [slug, place]);

  if (place === undefined) return null; // loading; keeps a live page from flashing not-found
  if (place === null) return <NotFound />;
  const area = [place.categoryLabel, place.town].filter(Boolean).join(" · ");
  return (
    <PageShell title={place.name} subtitle={area || undefined} eyebrow="Dog-friendly" compact maxWidth="max-w-2xl">
      <Content place={place} />
    </PageShell>
  );
}
