import type { WeddingBuilderData } from "@/entities/wedding/model";
import { demoPortraits } from "@/features/onboarding/lib/demo-portraits";
import { editorialThemes, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";

type CoverFields = Pick<WeddingBuilderData, "heroImageDesktop" | "heroImageMobile" | "coverPhoto">;

function imagePath(value: string) {
  try {
    return decodeURIComponent(new URL(value, "https://vowly.invalid").pathname);
  } catch {
    return "";
  }
}

// Catalog images are preview art, never a couple's upload. Match the path
// even when a client sends an absolute version with a cache-busting query.
const samples = new Set([
  "/vowly/editorial-couple.webp", "/vowly/landing/cover-2027.webp", "/images/landing-wedding-couple.webp",
  ...editorialThemes.flatMap((theme) =>
    "demoPhoto" in theme && typeof theme.demoPhoto === "string" ? [imagePath(theme.demoPhoto)] : []),
]);

export function isDemoCover(value: string) {
  if (value.startsWith("data:")) return false;
  const path = imagePath(value);
  return Boolean(path) && (path.startsWith("/uploads/admin/image-") || /^\/invitations\/(?:vow|table|windows|kiss|lake|bloom|luna)\//.test(path) || samples.has(path) || /^\/vowly\/(?:demo-|collection\/|whisper\/)/i.test(path));
}


const catalogPortraitPaths = new Set<string>(Object.values(demoPortraits));

/** Supplied design-pack photos are comparison material, never guest-facing media. */
export function isVillaSamplePhoto(value: string) {
  if (value.startsWith("data:")) return false; // The local editor saves real uploaded bytes.
  const path = imagePath(value);
  return isDemoCover(value) || catalogPortraitPaths.has(path) ||
    /^\/vowly\/folk(?:-bloom|-frost|-linen)?\/demo\//i.test(path) ||
    /\/demo-(?:couple|venue|horizontal)\.jpe?g$/i.test(path);
}

export function isCoverPhoto(value: string | null | undefined): value is string {
  if (!value) return false;
  if (value.startsWith("data:")) {
    // All current canvas uploads are JPEG. Preserve PNG/WebP photographs
    // from earlier clients; do not treat gradients, SVG presets or blank
    // data URIs as a photograph.
    return value.length > 50 && /^data:image\/(?:jpe?g;base64,\/9j\/|png;base64,iVBORw0KGgo|webp;base64,UklGR[A-Za-z0-9+/]{6}XRUJQ)/.test(value);
  }
  if (!/^(?:https?:\/\/|\/(?!\/))/i.test(value) || isDemoCover(value)) return false;
  return /\.(?:jpe?g|png|webp)$/i.test(imagePath(value));
}

export function isFooterPhoto(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("data:image/") ||
    /^\/api\/invitation-media\/[\w-]+\/[a-f0-9]{64}\.(?:jpg|png|webp)$/.test(value)) && isCoverPhoto(value);
}

export function hasCoverPhoto(fields: CoverFields) {
  return [fields.heroImageDesktop, fields.heroImageMobile, fields.coverPhoto].some(isCoverPhoto);
}

export function needsCoverPhoto(state: CoverFields & Pick<WeddingBuilderData, "currentTheme" | "photoComposer">) {
  return requiresCoverPhoto(state.currentTheme, state.photoComposer?.edition) && !hasCoverPhoto(state);
}
