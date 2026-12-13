import { z } from "zod";

import { editorialThemes, getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { quizSchema } from "@/features/onboarding/model/quiz-schema";

export function normalizeTheme(value: unknown) {
  const slug = typeof value === "string" ? value.replace(/^vowly-/, "") : "";
  return getEditorialTheme(slug)?.slug ?? editorialThemes[0].slug;
}

export const preferences = [
  ["needsTransfer", "Добавить информацию о трансфере"],
  ["strictDressCode", "Добавить пожелания по дресс-коду"],
  ["privateWedding", "Защитить приглашение PIN-кодом"],
  ["multilingualInvitation", "Подготовить версии на разных языках"],
  ["postWeddingAutoEnabled", "После свадьбы показать благодарность"],
  ["personalLinks", "Использовать персональные ссылки"],
] as const;

const draftSchema = z.object({
  theme: z.enum(editorialThemes.map((theme) => theme.slug)),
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
    weddingDate: "", ceremonyTime: "17:00", acceptedTerms: false,
    needsTransfer: false, strictDressCode: false, privateWedding: false,
    multilingualInvitation: false, postWeddingAutoEnabled: false, personalLinks: false,
  };
}

export function projectPayload(draft: CreationDraft) {
  const theme = getEditorialTheme(draft.theme);
  return quizSchema.safeParse({
    ...draft, theme: theme?.code, templateStyle: theme?.code,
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
    return { draft: data.draft, submit: data.submit && projectPayload(data.draft).success };
  } catch {
    return null;
  }
}
