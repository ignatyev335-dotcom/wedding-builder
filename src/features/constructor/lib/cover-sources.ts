import type { WeddingBuilderData } from "@/entities/wedding/model";

type CoverSources = Pick<WeddingBuilderData, "heroImageDesktop" | "heroImageMobile" | "coverPhoto" | "casketCrop" | "casketMobileCrop" | "coverFocusDesktop" | "coverFocusMobile">;

// The normalized rectangle belongs to the source file, not the current viewport.
export function coverSources(data: CoverSources, device?: "mobile" | "desktop") {
  const desktop = data.heroImageDesktop || data.coverPhoto;
  const mobile = data.heroImageMobile;
  const distinct = Boolean(mobile && mobile !== desktop);
  const primaryIsMobile = distinct && (device === "mobile" || !desktop);
  return {
    ...(data.casketCrop || data.casketMobileCrop ? {
      casketCrop: primaryIsMobile ? data.casketMobileCrop : data.casketCrop,
      casketMobileCrop: !device && distinct && desktop ? data.casketMobileCrop : undefined,
    } : {}),
    photo: primaryIsMobile ? mobile : desktop,
    coverFocusDesktop: primaryIsMobile ? data.coverFocusMobile : data.coverFocusDesktop,
    mobilePhoto: !device && distinct && desktop ? mobile : null,
    coverFocusMobile: !device && distinct && desktop ? data.coverFocusMobile : null,
  };
}
