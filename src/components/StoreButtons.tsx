import { PLAY_STORE_URL, APP_STORE_URL, ANDROID_LIVE } from "../data/launch";
import { useIsAndroid } from "../lib/platform";
import { trackDownload } from "../lib/track";

// Official "Get it on Google Play" badge (public/google-play-badge.png, taken
// from Google's own badge resource and kept unaltered, as the guidelines
// require). `className` sizes the image: pass a height that matches the App Store
// control it sits beside (h-[52px] next to the App Store badge). `wrapClassName`
// is for layout of the link itself, for example centring it in a column.
export function GooglePlayButton({
  className = "h-[52px] w-auto",
  wrapClassName = "inline-flex items-center hover:opacity-90 transition-opacity",
  label = "Get it on Google Play",
  location = "other",
}: {
  className?: string;
  wrapClassName?: string;
  label?: string;
  location?: string;
}) {
  return (
    <a
      href={PLAY_STORE_URL}
      aria-label={label}
      className={wrapClassName}
      onClick={() => trackDownload("android", location)}
    >
      <img src="/google-play-badge.png" alt={label} className={className} />
    </a>
  );
}

// Official App Store badge, sized to match the Google Play badge beside it.
export function AppStoreButton({
  className = "h-[52px] w-auto",
  wrapClassName = "inline-flex items-center hover:opacity-90 transition-opacity",
  location = "other",
}: {
  className?: string;
  wrapClassName?: string;
  location?: string;
}) {
  return (
    <a
      href={APP_STORE_URL}
      aria-label="Download on the App Store"
      className={wrapClassName}
      onClick={() => trackDownload("ios", location)}
    >
      <img src="/app-store-badge.svg" alt="Download on the App Store" className={className} />
    </a>
  );
}

// The one download control used across the whole site, so every "get the app"
// looks the same: the App Store badge, and the Google Play badge once the Play
// listing is live (ANDROID_LIVE), Google Play first on an Android phone. Never
// mix an official badge with a text button in the same row.
export function StoreButtons({
  size = "h-[52px] w-auto",
  className = "flex flex-col items-center gap-4 sm:flex-row",
  location = "other",
}: {
  size?: string;
  className?: string;
  location?: string;
}) {
  const android = useIsAndroid();
  const ios = <AppStoreButton key="ios" className={size} location={location} />;
  const play = <GooglePlayButton key="play" className={size} location={location} />;
  return <div className={className}>{ANDROID_LIVE ? (android ? [play, ios] : [ios, play]) : ios}</div>;
}
