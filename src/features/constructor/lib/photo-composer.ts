import type { CanvasSlug } from "@/invitations/registry";
import { z } from "zod";

export const photoPalettes = {
  LAKE: { label: "Глубокое озеро", accent: "#21464a", surface: "#f5f3ed", ink: "#162c30", gradient: "#081a20" },
  IVORY: { label: "Слоновая кость", accent: "#795443", surface: "#faf3e9", ink: "#3d2c26", gradient: "#3b2219" },
  OLIVE: { label: "Олива", accent: "#526146", surface: "#f0f2e7", ink: "#263126", gradient: "#283524" },
  ROSE: { label: "Пыльная роза", accent: "#884665", surface: "#faf0f3", ink: "#422638", gradient: "#512539" },
  INK: { label: "Чернила", accent: "#555565", surface: "#efeff4", ink: "#262635", gradient: "#232333" },
  AMBER: { label: "Янтарь", accent: "#915831", surface: "#fbefd9", ink: "#402c1f", gradient: "#52301b" },
  BLUE: { label: "Сумерки", accent: "#416182", surface: "#eef3f8", ink: "#25354a", gradient: "#263c5a" },
  CLAY: { label: "Терракота", accent: "#933d31", surface: "#fcf0e9", ink: "#47251f", gradient: "#51251d" },
  EUCALYPTUS: { label: "Эвкалипт", accent: "#36675d", surface: "#eaf4ef", ink: "#1d332d", gradient: "#1f3b35" },
  LILAC: { label: "Сирень", accent: "#695182", surface: "#f5eef9", ink: "#352640", gradient: "#3d2952" },
  WINE: { label: "Винный бархат", accent: "#782943", surface: "#faebee", ink: "#401a28", gradient: "#48182a" },
  PORCELAIN: { label: "Фарфор", accent: "#55585c", surface: "#f8f7f5", ink: "#28292b", gradient: "#212225" },
  LINEN: { label: "Лён", accent: "#776452", surface: "#f7f3ed", ink: "#342d28", gradient: "#332821" },
  BLUSH: { label: "Чайная роза", accent: "#885f60", surface: "#faf4f3", ink: "#402f31", gradient: "#392329" },
  FOG: { label: "Туман", accent: "#556978", surface: "#f2f5f6", ink: "#2d3940", gradient: "#192934" },
  MAUVE: { label: "Мальва", accent: "#6e5967", surface: "#f5f1f3", ink: "#342a32", gradient: "#32232f" },
  MERLOT: { label: "Мерло", accent: "#6a3942", surface: "#f8f1ee", ink: "#361e24", gradient: "#34161d" },
} as const;

// Keep the full set readable for saved invitations; offer the studio edit to new work.
export const studioPaletteCodes = ["LAKE", "LINEN", "OLIVE", "BLUSH", "FOG", "PORCELAIN", "MAUVE", "MERLOT"] as const;
export const photoPaletteCodes = ["LAKE", "IVORY", "OLIVE", "ROSE", "INK", "AMBER", "BLUE", "CLAY", "EUCALYPTUS", "LILAC", "WINE", "PORCELAIN", "LINEN", "BLUSH", "FOG", "MAUVE", "MERLOT"] as const;
export const photoOverlayCodes = ["NONE", "SOFT", "BALANCED", "DEEP"] as const;
export const photoCaptionCodes = ["PLAIN", "GLASS", "PAPER"] as const;
export const photoTextModes = ["DETAILS", "NAMES", "CUSTOM", "HIDDEN"] as const;
export const photoComposerTextLimit = 200;
export const photoKickerLimit = 80;
export const photoChapterIconCodes = ["NONE", "INK", "CUTOUT", "RELIEF", "PORCELAIN", "ETCHING"] as const;
export const photoChapterFinishCodes = ["JOURNAL", "LINE", "PAPER", "RELIEF", "LACE", "BOTANIC"] as const;
export type PhotoChapterFinish = typeof photoChapterFinishCodes[number];
export const defaultPhotoChapterFinish: PhotoChapterFinish = "LINE";
export const photoLetteringCodes = [
  "CLASSIC", "SIGNATURE", "VOGUE", "AIR", "VOWS",
  "INK", "LACE", "DUET", "SUNDAY", "MONOGRAM",
  "SERENADE", "ALBUM", "RIBBON", "NOCTURNE", "SONNET",
  "CAMEO", "POSTCARD", "LETTERPRESS", "BOUQUET", "SOLSTICE", "VERSE",
  "AXIS", "PORTICO", "MUSE", "GALLERY", "OPERA", "FILM", "FOLIO", "MOON", "PROMISE",
  "JOURNAL",
] as const;
export type PhotoLettering = typeof photoLetteringCodes[number];

// The lettering is a single composition, not a cursor position. Switching
// type must never move a caption over a face or change a couple's wording.
export const photoLetterings = {
  JOURNAL:   { label: "Журнал",    font: "CORMORANT",  flow: "stack", join: "union" },
  CLASSIC:   { label: "Классика",  font: "CORMORANT",  flow: "auto",  join: "amp" },
  SIGNATURE: { label: "Автограф",  font: "CAVEAT",     flow: "stack", join: "heart" },
  VOGUE:     { label: "Модный дом",font: "PLAYFAIR",   flow: "stack", join: "slash" },
  AIR:       { label: "Воздух",    font: "MONTSERRAT", flow: "row",   join: "plus" },
  VOWS:      { label: "Клятва",    font: "ORANIENBAUM",flow: "stack", join: "rings" },
  INK:       { label: "Чернила",   font: "BAD_SCRIPT", flow: "stack", join: "and" },
  LACE:      { label: "Кружево",   font: "CORMORANT",  flow: "stack", join: "floret" },
  DUET:      { label: "Дуэт",      font: "CAVEAT",     flow: "row",   join: "heart" },
  SUNDAY:    { label: "Воскресенье",font: "PLAYFAIR",  flow: "row",   join: "amp" },
  MONOGRAM:  { label: "Вензель",   font: "CORMORANT",  flow: "row",   join: "and" },
  SERENADE:  { label: "Серенада",  font: "MARCK",      flow: "stack", join: "sprig" },
  ALBUM:     { label: "Альбом",    font: "ORANIENBAUM",flow: "auto",  join: "cross" },
  RIBBON:    { label: "Лента",     font: "PLAYFAIR",   flow: "stack", join: "bow" },
  NOCTURNE:  { label: "Ноктюрн",   font: "MONTSERRAT", flow: "stack", join: "stars" },
  SONNET:    { label: "Сонет",     font: "CORMORANT",  flow: "auto",  join: "and" },
  CAMEO:     { label: "Камея",     font: "CORMORANT",  flow: "stack", join: "cameo" },
  POSTCARD:  { label: "Открытка",  font: "MONTSERRAT", flow: "row",   join: "postmark" },
  LETTERPRESS: { label: "Тиснение",font: "ORANIENBAUM",flow: "auto",  join: "rosette" },
  BOUQUET:   { label: "Букет",     font: "BAD_SCRIPT", flow: "stack", join: "bouquet" },
  SOLSTICE:  { label: "Солнцестояние",font: "PLAYFAIR",flow: "stack", join: "dawn" },
  VERSE:     { label: "Стихи",     font: "CAVEAT",     flow: "row",   join: "quill" },
  AXIS:      { label: "Ось",       font: "MONTSERRAT", flow: "stack", join: "slash" },
  PORTICO:   { label: "Арка",      font: "ORANIENBAUM",flow: "stack", join: "amp" },
  MUSE:      { label: "Муза",      font: "CORMORANT",  flow: "stack", join: "and" },
  GALLERY:   { label: "Галерея",   font: "PLAYFAIR",   flow: "row",   join: "cross" },
  OPERA:     { label: "Опера",     font: "PLAYFAIR",   flow: "stack", join: "amp" },
  FILM:      { label: "Кино",      font: "MONTSERRAT", flow: "row",   join: "slash" },
  FOLIO:     { label: "Фолиант",   font: "ORANIENBAUM",flow: "row",   join: "and" },
  MOON:      { label: "Лунный свет",font:"CORMORANT",  flow: "stack", join: "stars" },
  PROMISE:   { label: "Обещание",  font: "BAD_SCRIPT", flow: "stack", join: "amp" },
} as const satisfies Record<PhotoLettering, { label: string; font: string; flow: "auto" | "stack" | "row"; join: string }>;

export const letteringGroups = {
  "Лаконично": ["JOURNAL", "AXIS", "GALLERY", "FILM", "AIR", "NOCTURNE", "CLASSIC"],
  "Романтика": ["MUSE", "PROMISE", "SIGNATURE", "SERENADE", "BOUQUET", "VOWS"],
  "Классика": ["PORTICO", "OPERA", "FOLIO", "SUNDAY", "MONOGRAM", "SONNET"],
  "Альбом": ["INK", "DUET", "VERSE", "ALBUM", "RIBBON", "POSTCARD"],
  "Детали": ["MOON", "SOLSTICE", "VOGUE", "CAMEO", "LACE", "LETTERPRESS"],
} as const satisfies Record<string, readonly PhotoLettering[]>;

export const photoComposerPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
export type Point = z.infer<typeof photoComposerPointSchema>;

export function photoTextAlignment(position: Point | null) {
  const x = position?.x ?? .5;
  return x < .35 ? "left" : x > .65 ? "right" : "center";
}

// Do not add defaults to the schema: old drafts must round-trip without
// acquiring new fields, and caption positions must stay plain points.
export const coverCropSchema = photoComposerPointSchema.extend({
  onPhoto: z.boolean().optional(),
  fit: z.enum(["CONTAIN", "COVER"]).optional(),
  zoom: z.number().min(1).max(3).optional(),
});
export type CoverCrop = z.infer<typeof coverCropSchema>;

export const coverFrameRatio = { mobile: "390 / 844", desktop: "1440 / 900" } as const;
export const centeredCrop: CoverCrop = { x: .5, y: .5 };
export const wholePhotoCrop: CoverCrop = { ...centeredCrop, fit: "CONTAIN", zoom: 1 };
export function cropPosition(point: Point) {
  return `${point.x * 100}% ${point.y * 100}%`;
}

export function cropFit(value?: CoverCrop | null) {
  return value?.fit === "CONTAIN" ? "contain" : "cover";
}

export function cropZoom(value?: CoverCrop | null) {
  return value?.zoom ?? 1;
}

// With object-position and transform-origin at the same fraction p, the
// image starts at p * (frame - fittedSize * zoom) after the transform.
// Only positive overflow can be panned; ignore sub-pixel rounding noise.
export function cropOverflow(
  frameWidth: number, frameHeight: number, imageWidth: number, imageHeight: number,
  value?: CoverCrop | null,
): Point {
  if (![frameWidth, frameHeight, imageWidth, imageHeight].every(n => Number.isFinite(n) && n > 0)) {
    return { x: 0, y: 0 };
  }
  const fit = cropFit(value) === "contain" ? Math.min : Math.max;
  const scale = fit(frameWidth / imageWidth, frameHeight / imageHeight);
  const zoom = cropZoom(value);
  function overflow(frame: number, image: number) {
    const excess = image * scale * zoom - frame;
    return excess > 1e-8 ? excess : 0;
  }
  return { x: overflow(frameWidth, imageWidth), y: overflow(frameHeight, imageHeight) };
}

// Points are pixel coordinates inside the frame. Track the image point under
// the fingers, not the image centre, when the pinch changes scale and position.
export function moveCoverCrop(
  value: CoverCrop,
  frame: { width: number; height: number; naturalWidth: number; naturalHeight: number },
  from: Point, to: Point, scale = 1,
): CoverCrop {
  const { width, height, naturalWidth, naturalHeight } = frame;
  if (![width, height, naturalWidth, naturalHeight].every(n => Number.isFinite(n) && n > 0) ||
      ![scale, from.x, from.y, to.x, to.y].every(Number.isFinite)) return value;
  const start = cropZoom(value);
  const zoom = scale === 1 ? start : Math.min(3, Math.max(1, Math.round(start * scale * 100) / 100));
  if (zoom === start && from.x === to.x && from.y === to.y) return value;
  const next = zoom === start ? value : { ...value, zoom };
  const before = cropOverflow(width, height, naturalWidth, naturalHeight, value);
  const after = cropOverflow(width, height, naturalWidth, naturalHeight, next);
  function axis(key: keyof Point, size: number) {
    if (!after[key]) return zoom === start ? value[key] : .5;
    if (zoom === start && from[key] === to[key]) return value[key];
    const anchor = from[key] - size / 2 + (value[key] - .5) * before[key];
    const offset = anchor * (zoom / start) - (to[key] - size / 2);
    return Math.max(0, Math.min(1, .5 + offset / after[key]));
  }
  return { ...next, x: axis("x", width), y: axis("y", height) };
}

export const vowLineLimit = 80;
export const photoComposerSchema = z.object({
  edition: z.enum(["LUNA","BLOOM","LAKE","KISS","WINDOWS","TABLE","VOW","SCARF","TEREM","EMBOSS","PARTY","LILAC","HYDRANGEA","BLUE","RIVIERA","SWEET","RECORD","VOLGA","VINYL","KADR","SVET","WIND","MINIMAL","DUET","FIELDS","MEADOW","AMALFI","LIMONAIA","OPERA","UZOR","UZOR7","GARDEN","SEA","IRIS","ORANGERIE","FLASH","ZEMLYANIKA","PAPER"]).or(z.string().regex(/^canvas-[0-9a-f]{12}$/).transform(s=>s as CanvasSlug)).optional(),
  soundtrack: z.boolean().optional(),
  flashEdition: z.literal("LAB").optional(),
  seaEdition: z.literal("PIER").optional(),
  colorPhotos: z.boolean().optional(),
  palette: z.enum(photoPaletteCodes),
  overlay: z.enum(photoOverlayCodes),
  caption: z.enum(photoCaptionCodes),
  textMode: z.enum(photoTextModes),
  customText: z.string().max(photoComposerTextLimit),
  desktop: photoComposerPointSchema.nullable(),
  mobile: photoComposerPointSchema.nullable(),
  cropMobile: coverCropSchema.optional(),
  // Same saved preference on designs supporting personal letters.
  vowStoryIntro: z.boolean().optional(),
  vowLines: z.tuple([z.string().max(vowLineLimit), z.string().max(vowLineLimit)]).optional(),
  stripCrops: z.array(coverCropSchema).max(3).optional(),
  cropDesktop: coverCropSchema.optional(),
  chapterIcons: z.enum(photoChapterIconCodes).optional(),
  chapterFinish: z.enum(photoChapterFinishCodes).optional(),
  lettering: z.enum(photoLetteringCodes).optional(),
  // Missing: translated default. An explicit empty string removes this line.
  kicker: z.string().max(photoKickerLimit).optional(),
  scaleMobile: z.number().min(.65).max(1.45).optional(),
  scaleDesktop: z.number().min(.65).max(1.45).optional(),
});
export type PhotoComposer = z.infer<typeof photoComposerSchema>;

export const defaultPhotoComposer: PhotoComposer = {
  palette: "IVORY", overlay: "SOFT", caption: "PLAIN",
  textMode: "DETAILS", customText: "", desktop: null, mobile: null,
};
