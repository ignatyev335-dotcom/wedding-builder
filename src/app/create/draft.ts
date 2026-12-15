import { z } from "zod";

import { fontCodes } from "@/entities/wedding/model";
import { photoPaletteCodes } from "@/features/constructor/lib/photo-composer";
import { editorialThemes, getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { quizSchema } from "@/features/onboarding/model/quiz-schema";

export function normalizeTheme(value: unknown) {
  const slug = typeof value === "string" ? value.replace(/^vowly-/, "") : "";
  return getEditorialTheme(slug)?.slug ?? selectableEditorialThemes[0].slug;
}

const defaultCeremonyTime = "17:00";

const draftSchema = z.object({
  theme: z.enum(editorialThemes.map((theme) => theme.slug)),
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
  const theme = getEditorialTheme(draft.theme);
  const { photoPalette, coverFont, ...content } = draft;
  const studio = theme?.code === "EDITORIAL";
  return quizSchema.safeParse({
    ...content, theme: theme?.code, templateStyle: studio ? "photo-studio" : theme?.code,
    ...(studio ? { photoPalette, coverFont } : {}),
    modules: ["RSVP", "DRESS_CODE", "TIMELINE", "MAP", "COUNTDOWN", ...(draft.needsTransfer ? ["TRANSFER"] : [])],
  });
}

const key = "vowly:create-handoff:v1";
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
    if (!data || now < data.submittedAt || now - data.submittedAt > 30 * 60 * 1000) return null;
    // The time is now edited in the builder. Don't strand an older draft on a hidden field.
    if (!quizSchema.shape.ceremonyTime.safeParse(data.draft.ceremonyTime).success) {
      return { draft: { ...data.draft, ceremonyTime: defaultCeremonyTime }, submit: false };
    }
    return { draft: data.draft, submit: data.submit && projectPayload(data.draft).success };
  } catch {
    return null;
  }
}
