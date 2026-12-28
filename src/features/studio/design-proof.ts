import type { ThemeCode, WeddingBuilderData } from "@/entities/wedding/model";
import { isCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { centeredCrop, defaultPhotoComposer, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { coverSources } from "@/features/constructor/lib/cover-sources";
import { effectiveDesign, isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { afterWedding } from "@/features/constructor/ui/theme/invitation-time";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import { isPhotoTheme, requiresCoverPhoto, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { coverPortrait } from "@/invitations/cover-frame";
import { designPreset } from "@/invitations/presets";
import { editionForSlug } from "@/invitations/registry";

function upload(value: string | null) {
  return isCoverPhoto(value) ? value : null;
}

export function composerForDesign(current: PhotoComposer | undefined, target: NonNullable<PhotoComposer["edition"]>): PhotoComposer {
  if (current?.edition === target) return current;
  return { ...(current ?? newPhotoStudioComposer), edition: target,
    ...(target === "SEA" && {seaEdition: "PIER" as const}),
    ...(target === "FLASH" && {flashEdition: "LAB" as const}) };
}

export function galleryProof(data: WeddingBuilderData, item: EditorialTheme) {
  const edition = editionForSlug(item.slug);
  const composer = composerForDesign(data.photoComposer, edition);
  const desktop = upload(data.heroImageDesktop) || upload(data.coverPhoto);
  const mobile = upload(data.heroImageMobile);
  const { coverLimit } = designPreset(edition);
  // The strip has one order on both devices, unlike a single portrait.
  const own = coverLimit > 1 ? desktop || mobile : mobile || desktop;
  const example = !own && requiresCoverPhoto(item.code, edition) ? demoPortraitFor(item.code, item.slug) : null;
  const frames = coverLimit > 1 ? [own, ...data.stripPhotos ?? []].slice(0, coverLimit).flatMap((url, i) =>
    isCoverPhoto(url) ? [coverPortrait(edition, url, composer.stripCrops?.[i], true, false, false)] : []) : [];
  return {
    sample: !!example,
    card: {
      theme: item.code,
      partnerOneName: data.partnerOneName.trim(),
      partnerTwoName: data.partnerTwoName.trim(),
      weddingDate: data.weddingDate,
      photo: own || example,
      photoComposer: composer,
      templateLayout: edition === "KADR" ? data.templateLayout : data.templateLayouts?.[edition],
    },
    desktop: desktop || example, mobile, frames,
  };
}

export type GalleryProof = ReturnType<typeof galleryProof>;

// Only the read-only preview gets the sample. Applying a design uses composerForDesign alone.
export function comparisonDraft(data: WeddingBuilderData, proof: GalleryProof): WeddingBuilderData {
  const { card, desktop, mobile, sample } = proof;
  return {
    ...data, currentTheme:card.theme, coverPhoto:null, heroImageDesktop:desktop, heroImageMobile:mobile,
    photoComposer: sample ? {...card.photoComposer, cropDesktop:centeredCrop, cropMobile:centeredCrop} : card.photoComposer,
    postWeddingMode:false, postWeddingAutoEnabled:false,
  };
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
