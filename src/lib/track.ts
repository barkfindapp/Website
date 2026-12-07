// Analytics helper for store-download clicks. Pushes a single, named event to
// the GTM dataLayer when someone clicks an App Store or Google Play badge. In
// GTM (container GTM-K7KDMNHT), a Custom Event trigger listens for
// "app_download_click" and fires a GA4 event, broken down by `store` and by
// `location` (which button on the site was clicked), so installs can be
// attributed to a placement.
//
// Safe no-op if the dataLayer is not present. When analytics is opted out,
// GA4 simply does not record the event; the push itself is harmless.

type Store = "ios" | "android";

export function trackDownload(store: Store, location: string) {
  try {
    const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "app_download_click", store, location });
  } catch {
    // analytics must never break a download
  }
}
