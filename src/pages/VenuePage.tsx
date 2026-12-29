import { useEffect, useState } from "react";
import PageShell from "../components/PageShell";
import { useSeo, SITE_URL, organizationSchema } from "../lib/seo";
import { useVenuePhotoFit } from "../lib/venuePhoto";
import { StoreButtons } from "../components/StoreButtons";
import { Paw } from "../components/chips";

// A public page per dog-friendly venue (/place/:slug). Shows the photo, full
// address, dog policy and reactive flag, dog-friendly amenities, up to two
// independent BarkFind reviews (connected accounts filtered out server-side),
// both store badges, and up to three dog-welcoming places nearby. The paw
// rating, Mylo's verdict, opening times and any overall score stay in the app.
// Data comes from window.__PLACE__ when the server rendered it, else /api/places.

type Photo =
  | { kind: "geograph"; src: string; width?: number; height?: number; credit: string; creditUrl: string | null; licence: string; licenceUrl: string | null }
  | { kind: "website"; src: string; credit: string; creditUrl: string }
  | null;

type Review = { paw_rating: number | null; review_text: string; created_at: string };
type Nearby = { slug: string; name: string; categoryLabel: string | null; miles: number };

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
  reviews?: Review[];
  reviewsAnyApproved?: boolean;
  reviewsFailed?: boolean;
  nearby?: Nearby[];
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

function ReviewCard({ review }: { review: Review }) {
  const d = new Date(review.created_at);
  const when = isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  return (
    <div className="rounded-xl p-4 shadow-[0_8px_24px_rgba(149,157,165,0.20)]">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex h-[45px] w-[45px] flex-shrink-0 items-center justify-center rounded-full bg-[#EDEDED] text-sm font-bold text-[#585858]">
          BU
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#1a1a1a]">BarkFind user</p>
          {when && <p className="text-xs text-[#585858]">{when}</p>}
        </div>
        {review.paw_rating != null && (
          <span className="flex flex-shrink-0 items-center gap-1 text-[#B74217]" aria-label={`Rated ${review.paw_rating} out of 5 paws`}>
            <Paw size={18} />
            <span className="text-sm font-bold">{review.paw_rating}</span>
          </span>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[#585858]">{review.review_text}</p>
    </div>
  );
}

function Content({ place }: { place: Place }) {
  const hasPhoto = place.photo != null;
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

  const reviews = place.reviews ?? [];
  const nearby = place.nearby ?? [];
  const failed = place.reviewsFailed ?? false;
  const anyApproved = place.reviewsAnyApproved ?? false;
  const hasReviews = reviews.length > 0;
  const emptyNone = !failed && !hasReviews && !anyApproved; // no approved reviews at all
  const emptyExcluded = !failed && !hasReviews && anyApproved; // only connected-account reviews

  // Reviews section shows for real reviews, or the "be the first" prompt when
  // there are none at all. Hidden when only excluded reviews exist, or the
  // lookup failed, so the page never implies something it cannot show.
  const showReviews = hasReviews || emptyNone;
  const ctaHeading = hasReviews || failed ? "Will it suit your dog?" : "Been here with your dog?";
  const ctaLine = hasReviews
    ? "Get Mylo's verdict, save the place and add your own review."
    : emptyNone
      ? "Add the first review in the app. It helps the next owner decide."
      : emptyExcluded
        ? "Add your review in the app. It helps the next owner decide."
        : "Get Mylo's verdict and save the place in the app.";

  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-[22px] border border-[#EDE6D6] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
        <PlacePhoto place={place} />
        <div className={`px-6 py-6 md:px-8 ${hasPhoto ? "relative -mt-6 rounded-t-[26px] bg-white" : ""}`}>
          {place.address && <p className="text-[#585858]">{place.address}</p>}

          {(place.reactiveFriendly || place.policy) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {place.reactiveFriendly && (
                <a
                  href="/reactive-dogs"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F0EF] px-3 py-1.5 text-sm font-bold text-[#2F6F6C] transition-colors hover:bg-[#D2E8E6]"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3F8C89]" />
                  Good for a reactive dog
                </a>
              )}
              {place.policy && <Chip tone={place.policy.kind === "welcome" ? "welcome" : "plain"}>{place.policy.label}</Chip>}
            </div>
          )}

          {mapHref && (
            <a
              href={mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#B74217]/30 px-5 py-3 text-sm font-bold text-[#B74217] transition-colors hover:border-[#B74217]/60"
            >
              Get directions
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" /></svg>
            </a>
          )}

          {place.amenities.length > 0 && (
            <div className="mt-6 border-t border-[#EAEAEA] pt-5">
              <h2 className="text-base font-semibold text-[#1a1a1a]">Dog-friendly amenities</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {place.amenities.map((a) => (
                  <span key={a} className="inline-flex h-[35px] items-center rounded-full bg-[#FAEFD1] px-3.5 text-sm text-[#585858]">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {showReviews && (
            <div className="mt-6 border-t border-[#EAEAEA] pt-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#1a1a1a]">
                <span className="text-[#B74217]"><Paw size={20} /></span>
                BarkFind reviews
              </h2>
              {hasReviews ? (
                <div className="mt-4 flex flex-col gap-3">
                  {reviews.map((r, i) => (
                    <ReviewCard key={i} review={r} />
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#585858]">No BarkFind reviews yet. Yours would be the first.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Call to action */}
      <div className="mt-6 rounded-[22px] bg-[#FAEFD1] px-6 py-7 text-center">
        <p className="font-serif text-xl text-[#1a1a1a]">{ctaHeading}</p>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#585858]">{ctaLine}</p>
        <div className="mt-5 flex justify-center">
          <StoreButtons location="venue" />
        </div>
      </div>

      {nearby.length > 0 && (
        <div className="mt-6">
          <h2 className="text-base font-semibold text-[#1a1a1a]">Dogs are welcome nearby too</h2>
          <div className="mt-3 flex flex-col divide-y divide-[#EEEEEE] overflow-hidden rounded-[18px] border border-[#EDE6D6] bg-white">
            {nearby.map((n) => (
              <a
                key={n.slug}
                href={`/place/${n.slug}`}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#FBF5EC]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-[#1a1a1a]">{n.name}</span>
                  {n.categoryLabel && <span className="block text-xs text-[#585858]">{n.categoryLabel}</span>}
                </span>
                <span className="flex-shrink-0 text-sm text-[#585858]">{n.miles.toFixed(1)} miles</span>
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#8a857c]">Distances are in a straight line.</p>
        </div>
      )}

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
