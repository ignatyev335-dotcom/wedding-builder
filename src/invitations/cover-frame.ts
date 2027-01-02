import type { Portrait } from "@/invitations/contract";
import { coverFrameRatio, centeredCrop, cropFit, cropPosition, cropZoom, type CoverCrop, type PhotoComposer } from "@/features/constructor/lib/photo-composer";
import { isCanvas, type CanvasSlug } from "@/invitations/registry";
import { book } from "@/invitations/russian-book/settings";

export type CoverDevice = keyof typeof coverFrameRatio;
export type CoverEdition = PhotoComposer["edition"];
type Ratio = Record<CoverDevice, string>;
const portrait = { mobile: "4 / 5", desktop: "4 / 5" };
const square = { mobile: "1", desktop: "1" };

// Saved aliases use their original frame, even when they now share a catalogue slug.
const frames: Record<Exclude<CoverEdition, CanvasSlug | undefined>, Ratio> = {
  DUET: coverFrameRatio, FIELDS: coverFrameRatio, AMALFI: coverFrameRatio,
  OPERA: coverFrameRatio, UZOR: coverFrameRatio, UZOR7: coverFrameRatio, KADR: coverFrameRatio,
  MINIMAL: portrait, TABLE: portrait, KISS: portrait, LAKE: portrait, BLOOM: portrait, LUNA: square, WINDOWS: { mobile:"94 / 100", desktop:"94 / 100" }, ZEMLYANIKA: portrait, SWEET: square, VINYL: square, PARTY: square,
  RECORD: square, VOLGA: { mobile: "100 / 93", desktop: "62 / 53" },
  BLUE: { mobile: "5 / 4", desktop: "1.6" },
  LILAC: { mobile: "4 / 5", desktop: "4 / 5" },
  HYDRANGEA: { mobile: "510 / 530", desktop: "866 / 575" },
  TEREM: { mobile: "283 / 377.4", desktop: "283 / 289.82" },
  VOW: { mobile: "390 / 844", desktop: "5 / 8" },
  SCARF: { mobile: "1 / 1", desktop: "1 / 1" },
  EMBOSS: { mobile: "223 / 263.5", desktop: "223 / 263.5" },
  RIVIERA: { mobile: "388 / 568", desktop: "384 / 357" },
  SVET: { mobile: "100 / 124", desktop: "52 / 51" },
  WIND: { mobile: "1", desktop: "79 / 59.6" },
  PAPER: { mobile: "1.26", desktop: "1.26" },
  LIMONAIA: { mobile: "5 / 6", desktop: "6 / 5" },
  MEADOW: { mobile: "1 / 1.16", desktop: "1.2 / 1" },
  FLASH: { mobile: "1 / 1.12", desktop: "1.64 / 1" },
  IRIS: { mobile: "10 / 11", desktop: "10 / 11" },
  ORANGERIE: { mobile: "1 / 1.16", desktop: "1.8582 / 1" },
  SEA: { mobile: "100 / 124", desktop: "1.728 / 1" },
  GARDEN: { mobile: "100 / 135", desktop: coverFrameRatio.desktop },
};

export function coverFrame(edition: CoverEdition, device: CoverDevice, onPhoto = false, casket = false, version?: PhotoComposer["flashEdition" | "seaEdition"]) {
  const mobile = device === "mobile";
  const namePlacement = edition === "BLUE";
  const ratio = isCanvas(edition) ? portrait : edition && Object.hasOwn(frames, edition) ? frames[edition] : coverFrameRatio;
  let aspectRatio = ratio[device];
  if (edition === "FLASH" && version === "LAB") aspectRatio = mobile ? "1 / 1.12" : "55 / 57";
  if (edition === "SEA" && version === "PIER") aspectRatio = mobile ? "100 / 110" : "70 / 59";
  if (namePlacement && onPhoto) aspectRatio = mobile ? "316 / 464" : "1216 / 463";
  if (casket) aspectRatio = book.portraitRatio;
  const borderRadius = edition === "RIVIERA"
    ? mobile ? "50% 50% 0 0 / 35% 35% 0 0" : "50% 50% 0 0 / 36% 36% 0 0"
    : edition === "WINDOWS" ? "50% 50% 0 0 / 40% 40% 0 0"
    : edition === "TEREM" ? "50% 50% 0 0 / 28% 28% 0 0"
    : edition === "EMBOSS" || edition === "LUNA" ? "50%"
    : edition === "ZEMLYANIKA" ? "49%" : undefined;
  return { aspectRatio, borderRadius, namePlacement, filter: edition === "FLASH" || edition === "PARTY" || edition === "OPERA" ? "grayscale(1)" : undefined };
}

export function coverPortrait(edition: CoverEdition, url: string, value: CoverCrop | undefined,
  phone: boolean, demo: boolean, sample: boolean): Portrait {
  if (edition === "ORANGERIE" && (demo || sample)) return { url, fit:"cover", position:"50% 32%", zoom:1 };
  if (edition === "MEADOW" && demo && !phone) return { url, fit:"cover", position:"50% 19%", zoom:1 };
  const crop = value ?? centeredCrop;
  let position = cropPosition(crop);
  if (demo || sample) {
    if (edition === "VOLGA") position = phone ? "90% 50%" : "50% 36%";
    if (edition === "LILAC") position = "50% 12%";
    if (edition === "OPERA") position = "50% 36%";
    if (edition === "AMALFI") position = "50% 8%";
  }
  return { url, fit:cropFit(crop), zoom:cropZoom(crop), position };
}
