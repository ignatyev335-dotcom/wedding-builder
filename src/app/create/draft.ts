import { z } from "zod";

import { fontCodes } from "@/entities/wedding/model";
import { photoPaletteCodes } from "@/features/constructor/lib/photo-composer";
import { isCanvas, type CanvasSlug } from "@/invitations/registry";
import { canvasTheme, editorialThemes, getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { quizSchema } from "@/features/onboarding/model/quiz-schema";

function selectableTheme(value: unknown) {
  if(typeof value==="string" && isCanvas(value)) return canvasTheme(value,"Авторский шаблон");
  const theme = typeof value === "string" ? getEditorialTheme(value) : undefined;
  return theme && selectableEditorialThemes.includes(theme) ? theme : undefined;
}

export function normalizeTheme(value: unknown) {
  return selectableTheme(value)?.slug ?? selectableEditorialThemes[0].slug;
}

const defaultCeremonyTime = "17:00";

const draftSchema = z.object({
  theme: z.enum(editorialThemes.map((theme) => theme.slug)).or(z.string().refine(isCanvas).transform(value=>value as CanvasSlug)),
  photoPalette: z.enum(photoPaletteCodes).optional(),
  coverFont: z.enum(fontCodes).optional(),
  partnerOneName: z.string().max(60),
  partnerTwoName: z.string().max(60),
  weddingDate: z.string().max(10),
  ceremonyTime: z.string().max(5),
  acceptedTerms: z.boolean(),
  needsTransfer: z.boolean(),
  strictDressCode: z.boolean(),
  privateWedding: z.boolean(),
  multilingualInvitation: z.boolean(),
  postWeddingAutoEnabled: z.boolean(),
  personalLinks: z.boolean(),
});
export type CreationDraft = z.infer<typeof draftSchema>;

export function blankDraft(theme?: unknown): CreationDraft {
  return {
    theme: normalizeTheme(theme), partnerOneName: "", partnerTwoName: "",
    weddingDate: "", ceremonyTime: defaultCeremonyTime, acceptedTerms: false,
    needsTransfer: false, strictDressCode: false, privateWedding: false,
    multilingualInvitation: false, postWeddingAutoEnabled: false, personalLinks: false,
  };
}

export function projectPayload(draft: CreationDraft) {
  const theme = selectableTheme(draft.theme);
  if (!theme) {
    return { success: false, error: new z.ZodError([{ code: "custom", path: ["theme"], message: "Выберите шаблон из коллекции." }]) } as const;
  }
  const { photoPalette, coverFont, ...content } = draft;
  const studio = theme.code === "EDITORIAL";
  return quizSchema.safeParse({
    ...content, theme: theme.code, templateStyle: studio && theme.slug !== "in-frame" ? theme.slug : studio ? "photo-studio" : theme.code,
    ...(studio ? { photoPalette, coverFont } : {}),
    modules: ["RSVP", "DRESS_CODE", "TIMELINE", "MAP", "COUNTDOWN", ...(draft.needsTransfer ? ["TRANSFER"] : [])],
  });
}

const key = "vowly:create-handoff:v1";
const fittingKey = "vowly:demo-fitting:v1";
const maxAge = 30 * 60 * 1000;
const handoff = z.object({ draft: draftSchema, submittedAt: z.number(), submit: z.boolean() });
type Tab = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// This is scoped to the current tab. The URL never carries names or dates.
export function saveHandoff(storage: Tab, draft: CreationDraft, submit: boolean, now = Date.now()) {
  storage.setItem(key, JSON.stringify({ draft, submit, submittedAt: now }));
}

// Consume before starting a request, so refresh, Back or a remount cannot replay it.
export function readHandoff(storage: Tab, now = Date.now()) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    storage.removeItem(key);
    const { data } = handoff.safeParse(JSON.parse(raw));
    if (!data || now < data.submittedAt || now - data.submittedAt > maxAge) return null;
    const { draft } = data;
    const theme = normalizeTheme(draft.theme);
    // Keep the couple's details but require review after replacing a retired design.
    const validTime = quizSchema.shape.ceremonyTime.safeParse(draft.ceremonyTime).success;
    if (theme !== draft.theme || !validTime) {
      return { draft: { ...draft, theme, ceremonyTime: validTime ? draft.ceremonyTime : defaultCeremonyTime }, submit: false };
    }
    return { draft, submit: data.submit && projectPayload(draft).success };
  } catch {
    return null;
  }
}

// Trying a design is not a request to create it. Never carry consent or settings into a demo.
const fitting = z.object({
  theme: draftSchema.shape.theme, savedAt: z.number(),
  partnerOneName: draftSchema.shape.partnerOneName, partnerTwoName: draftSchema.shape.partnerTwoName,
  weddingDate: draftSchema.shape.weddingDate,
});

export function saveFitting(tab: Tab, theme: string, one: string, two: string, date: string, now = Date.now()) {
  tab.removeItem(fittingKey);
  if (!one.trim() && !two.trim() && !date) return;
  if (normalizeTheme(theme) !== theme) return;
  tab.setItem(fittingKey, JSON.stringify({
    theme, savedAt: now, partnerOneName: one.trim(), partnerTwoName: two.trim(), weddingDate: date,
  }));
}

export function takeFitting(tab: Tab, theme?: string, now = Date.now()): CreationDraft | null {
  const raw = tab.getItem(fittingKey);
  if (!raw) return null;
  try {
    const { data } = fitting.safeParse(JSON.parse(raw));
    if (data && now >= data.savedAt && now - data.savedAt <= maxAge && normalizeTheme(data.theme) === data.theme) {
      if (theme && data.theme !== theme) return null;
      tab.removeItem(fittingKey);
      const { partnerOneName, partnerTwoName, weddingDate } = data;
      return { ...blankDraft(data.theme), partnerOneName, partnerTwoName, weddingDate };
    }
  } catch { /* Discard an unreadable fitting. */ }
  tab.removeItem(fittingKey);
  return null;
}
