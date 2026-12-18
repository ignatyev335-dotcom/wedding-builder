import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";
import { isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { effectiveDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { afterWedding } from "@/features/constructor/ui/theme/invitation-time";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import { isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";

function upload(value: string | null) {
  return isCoverPhoto(value) ? value : null;
}

export function designPortrait(data: WeddingBuilderData, device: "mobile" | "desktop", now = Date.now()) {
  const postWedding = data.postWeddingMode || (data.postWeddingAutoEnabled && afterWedding(data.weddingDate, now));
  const replacement = postWedding ? upload(data.postWeddingHeroImage) : null;
  const source = coverSources({
    heroImageDesktop: replacement || upload(data.heroImageDesktop),
    heroImageMobile: replacement || upload(data.heroImageMobile),
    coverPhoto: upload(data.coverPhoto),
    casketCrop: replacement ? undefined : data.casketCrop,
    casketMobileCrop: replacement ? undefined : data.casketMobileCrop,
    coverFocusDesktop: replacement ? null : data.coverFocusDesktop,
    coverFocusMobile: replacement ? null : data.coverFocusMobile,
  }, device);
  return { ...source, postWedding };
}

/** The catalog can illustrate an empty portrait slot. A draft proof never can.
 * Use the target template’s styling with the same device and focus rectangle. */
export function designProof(data: WeddingBuilderData, code: ThemeCode, surface: "catalog" | "draft",
  device: "mobile" | "desktop" = "mobile", now = Date.now()) {
  const design = effectiveDesign(data, code);
  const source = designPortrait(data, device, now);
  const own = isPhotoTheme(code) ? source.photo : null;
  const sample = !own && surface === "catalog" ? demoPortraitFor(code) : null;
  return {
    theme: code,
    book: surface === "catalog" || code !== data.currentTheme || data.russianEdition === "BOOK",
    summer: data.russianEdition === "SUMMER",
    partnerOneName: data.partnerOneName,
    partnerTwoName: data.partnerTwoName,
    weddingDate: data.weddingDate,
    language: data.language,
    postWedding: source.postWedding,
    photo: own || sample,
    casketCrop: own && code === "FIREBIRD" ? source.casketCrop : undefined,
    coverFocusDesktop: own ? source.coverFocusDesktop : null,
    coverFont: design.coverFont,
    coverLayout: sample ? undefined : design.coverLayout,
    photoComposer: code === "EDITORIAL" ? design.photoComposer ?? (surface === "catalog" ? defaultPhotoComposer : undefined) : undefined,
    plainCaption: isUniversalDesign(code, design.designPolicy),
    composerDevice: device,
  };
}
