import { useEffect } from "react";
import { ANDROID_LIVE } from "../data/launch";

// Lightweight, dependency-free head management for our hand-rolled router.
// Each route is a full page load (links are real <a href>), so we only need to
// set tags on mount. Written to be prerender-friendly: a static-site-generation
// pass (react-snap / vite-react-ssg) serialises the <head> after this runs, so
// the same code that helps client navigation also bakes real tags into the HTML
// that non-JS crawlers and AI answer engines read.

export const SITE_URL = "https://www.barkfind.com";
const SITE_NAME = "BarkFind";
const DEFAULT_IMAGE = `${SITE_URL}/og-default.jpg`;
// The share card is 1200x630; this alt describes it for pages that use it.
const DEFAULT_IMAGE_ALT =
  "BarkFind app on iPhone: a map of dog-friendly places in Weston-super-Mare and the filters screen";

type SeoConfig = {
  title: string;
  description: string;
  path: string; // canonical path, e.g. "/treats" or "/"
  image?: string; // absolute URL or site-root path
  imageAlt?: string; // alt text for the share image
  imageWidth?: number; // og:image:width, when known
  imageHeight?: number; // og:image:height, when known
  noindex?: boolean;
  ogType?: "website" | "article";
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function removeMeta(attr: "name" | "property", key: string) {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function toAbsolute(url: string) {
  return url.startsWith("http") ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function useSeo(config: SeoConfig) {
  useEffect(() => {
    const canonical = `${SITE_URL}${config.path}`;
    const image = toAbsolute(config.image ?? DEFAULT_IMAGE);
    // The default and Discover cards are 1200x630 with known alt text. A page
    // that passes its own image (for example a guide's venue photo) is of
    // unknown size, so dimensions and alt are emitted only when supplied.
    const usingDefaultImage = !config.image;
    const imageAlt = config.imageAlt ?? (usingDefaultImage ? DEFAULT_IMAGE_ALT : null);
    const imageWidth = config.imageWidth ?? (usingDefaultImage ? 1200 : null);
    const imageHeight = config.imageHeight ?? (usingDefaultImage ? 630 : null);
    const imageType = image.endsWith(".png") ? "image/png" : /\.jpe?g$/.test(image) ? "image/jpeg" : null;

    document.title = config.title;
    upsertMeta("name", "description", config.description);
    upsertLink("canonical", canonical);
    upsertMeta("name", "robots", config.noindex ? "noindex, nofollow" : "index, follow");

    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:type", config.ogType ?? "website");
    upsertMeta("property", "og:locale", "en_GB");
    upsertMeta("property", "og:title", config.title);
    upsertMeta("property", "og:description", config.description);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:image", image);
    upsertMeta("property", "og:image:secure_url", image);
    if (imageType) upsertMeta("property", "og:image:type", imageType);
    else removeMeta("property", "og:image:type");
    if (imageWidth != null) upsertMeta("property", "og:image:width", String(imageWidth));
    else removeMeta("property", "og:image:width");
    if (imageHeight != null) upsertMeta("property", "og:image:height", String(imageHeight));
    else removeMeta("property", "og:image:height");
    if (imageAlt) upsertMeta("property", "og:image:alt", imageAlt);
    else removeMeta("property", "og:image:alt");

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", config.title);
    upsertMeta("name", "twitter:description", config.description);
    upsertMeta("name", "twitter:image", image);
    if (imageAlt) upsertMeta("name", "twitter:image:alt", imageAlt);
    else removeMeta("name", "twitter:image:alt");

    // JSON-LD structured data (id-tagged so re-runs replace rather than stack).
    const existing = document.head.querySelectorAll('script[data-seo-jsonld="true"]');
    existing.forEach((n) => n.remove());
    if (config.jsonLd) {
      const blocks = Array.isArray(config.jsonLd) ? config.jsonLd : [config.jsonLd];
      for (const block of blocks) {
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-seo-jsonld", "true");
        script.textContent = JSON.stringify(block);
        document.head.appendChild(script);
      }
    }
  }, [config.title, config.description, config.path, config.image, config.imageAlt, config.imageWidth, config.imageHeight, config.noindex, config.ogType, config.jsonLd]);
}

// --- Shared structured-data building blocks ---

export const organizationSchema: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "BarkFind",
  legalName: "BarkFind Limited",
  url: SITE_URL,
  logo: `${SITE_URL}/barkfind-logo.png`,
  sameAs: ["https://www.instagram.com/barkfind", "https://www.tiktok.com/@barkfindapp"],
  areaServed: { "@type": "Country", name: "United Kingdom" },
};

export const softwareApplicationSchema: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "MobileApplication",
  name: "BarkFind",
  applicationCategory: "TravelApplication",
  // Reflects what BarkFind actually ships on: iOS today, "iOS, Android" once the
  // Google Play listing is live (ANDROID_LIVE in src/data/launch.ts).
  operatingSystem: ANDROID_LIVE ? "iOS, Android" : "iOS",
  description:
    "BarkFind is a UK app for finding dog-friendly places, cafes, pubs, parks, restaurants and more on one map, with reviews from dog owners.",
  url: SITE_URL,
  offers: [
    {
      "@type": "Offer",
      price: "5.99",
      priceCurrency: "GBP",
      description: "Monthly subscription",
    },
    {
      "@type": "Offer",
      price: "39.99",
      priceCurrency: "GBP",
      description: "Annual subscription",
    },
  ],
};

export function faqSchema(items: { q: string; a: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
