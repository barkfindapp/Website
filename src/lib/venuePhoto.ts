import { useState } from "react";

// Venue photos come from the place's own website (image_source "website") and
// are tagged the same whether they are a real photo or a brand logo. A photo
// should fill the card (cover); a logo must not be cropped (contain on cream).
// We can't tell them apart in the data, so we decide from the loaded image's
// shape: only an extreme aspect ratio (a wide banner logo, or a tall strip) is
// treated as a logo. Everything photo-shaped fills the card.
//
// Returns the image className plus an onLoad handler. Non-website photos
// (geograph etc.) always cover and don't need this.

const COVER = "h-full w-full object-cover";
const CONTAIN = "h-full w-full object-contain p-2";

export function useVenuePhotoFit() {
  // Default to cover: photos are the common case, so they render right away.
  const [cls, setCls] = useState(COVER);
  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const r = img.naturalWidth / img.naturalHeight;
    // > 2.2 wide or < 0.5 tall: logo-shaped, show whole on cream, never cropped.
    setCls(r > 2.2 || r < 0.5 ? CONTAIN : COVER);
  };
  return { cls, onLoad };
}
