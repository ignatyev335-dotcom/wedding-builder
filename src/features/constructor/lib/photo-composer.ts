import { z } from "zod";

export const photoPalettes = {
  IVORY: { label: "Слоновая кость", accent: "#795443", surface: "#faf3e9", ink: "#3d2c26", gradient: "#3b2219" },
  OLIVE: { label: "Олива", accent: "#526146", surface: "#f0f2e7", ink: "#263126", gradient: "#283524" },
  ROSE: { label: "Пыльная роза", accent: "#884665", surface: "#faf0f3", ink: "#422638", gradient: "#512539" },
  INK: { label: "Чернила", accent: "#555565", surface: "#efeff4", ink: "#262635", gradient: "#232333" },
  AMBER: { label: "Янтарь", accent: "#915831", surface: "#fbefd9", ink: "#402c1f", gradient: "#52301b" },
  BLUE: { label: "Сумерки", accent: "#416182", surface: "#eef3f8", ink: "#25354a", gradient: "#263c5a" },
} as const;

export const photoPaletteCodes = ["IVORY", "OLIVE", "ROSE", "INK", "AMBER", "BLUE"] as const;
export const photoOverlayCodes = ["SOFT", "BALANCED", "DEEP"] as const;
export const photoCaptionCodes = ["PLAIN", "GLASS", "PAPER"] as const;
export const photoTextModes = ["DETAILS", "NAMES", "CUSTOM", "HIDDEN"] as const;
export const photoComposerTextLimit = 200;

export const photoComposerPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
export type Point = z.infer<typeof photoComposerPointSchema>;

export const coverFrameRatio = { mobile: "390 / 844", desktop: "1440 / 900" } as const;
export const centeredCrop: Point = { x: .5, y: .5 };
export function cropPosition(point: Point) {
  return `${point.x * 100}% ${point.y * 100}%`;
}

export const photoComposerSchema = z.object({
  palette: z.enum(photoPaletteCodes),
  overlay: z.enum(photoOverlayCodes),
  caption: z.enum(photoCaptionCodes),
  textMode: z.enum(photoTextModes),
  customText: z.string().max(photoComposerTextLimit),
  desktop: photoComposerPointSchema.nullable(),
  mobile: photoComposerPointSchema.nullable(),
  cropMobile: photoComposerPointSchema.optional(),
  cropDesktop: photoComposerPointSchema.optional(),
});
export type PhotoComposer = z.infer<typeof photoComposerSchema>;

export const defaultPhotoComposer: PhotoComposer = {
  palette: "IVORY", overlay: "SOFT", caption: "PLAIN",
  textMode: "DETAILS", customText: "", desktop: null, mobile: null,
};
