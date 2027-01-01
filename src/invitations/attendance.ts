import type { CoupleAttendanceCode, LanguageCode, RsvpLabelKey, WeddingBuilderData } from "@/entities/wedding/model";
import { archivedDesign, editionForSlug, fixedSlug, isCanvas } from "@/invitations/registry";

export const weddingQuestion = "Придёте на свадьбу?";

export const coupleInstructions = {
  VOW: "Выберите имена тех, кто будет с нами.",
  TABLE: "Выберите места для тех, кто придёт",
  WINDOWS: "Зажгите свет в окне каждого, кто придёт",
  KISS: "Отметьте всех, кто придёт",
  LAKE: "Выберите ответ для каждого",
  BLOOM: "",
  LUNA: "",
};

// A blank instruction is intentional when the four choices already say who is coming.
export function attendanceDefaults(edition?: string) {
  const slug = fixedSlug(edition);
  if (!edition || !slug || archivedDesign(slug) || isCanvas(slug) || editionForSlug(slug) !== edition) return undefined;
  const couple = Object.hasOwn(coupleInstructions, edition)
    ? coupleInstructions[edition as keyof typeof coupleInstructions] : "";
  return { attendance: weddingQuestion, couple };
}

export const coupleCopy = {
  RU: { group: "Ответ за двоих", both: "Будем вдвоём", one: "Придёт ", neither: "В этот раз не сможем" },
  EN: { group: "Who's coming?", both: "Both of us", one: "Only ", neither: "Neither of us" },
  ZH: { group: "谁会来？", both: "两人都来", one: "只有", neither: "都不来" },
};

export function coupleOptions(names: [string, string], language: LanguageCode): [CoupleAttendanceCode, string][] {
  const t = coupleCopy[language];
  return [
    ["BOTH", t.both], ["PRIMARY", t.one + names[0]], ["PARTNER", t.one + names[1]], ["NONE", t.neither],
  ];
}

type Prompts = Pick<WeddingBuilderData, "currentTheme" | "photoComposer" | "blockHeadings" | "rsvpQuestionSettings">;

export function attendanceHeading(data: Pick<Prompts, "blockHeadings" | "rsvpQuestionSettings">) {
  return data.blockHeadings?.RSVP || data.rsvpQuestionSettings.labels?.attendance;
}

// Keep the previous section title until the owner actually edits or resets it.
export function updateRsvpLabels(data: Prompts, changes: Partial<Record<RsvpLabelKey, string | undefined>>) {
  const labels = { ...data.rsvpQuestionSettings.labels, ...changes };
  for (const key of Object.keys(changes) as RsvpLabelKey[]) {
    if (changes[key] === undefined) delete labels[key];
  }
  const questions = { rsvpQuestionSettings: { ...data.rsvpQuestionSettings, labels } };
  if (!Object.hasOwn(changes, "attendance") || !data.blockHeadings?.RSVP ||
      data.currentTheme !== "EDITORIAL" || !attendanceDefaults(data.photoComposer?.edition)) return questions;
  const blockHeadings = { ...data.blockHeadings };
  delete blockHeadings.RSVP;
  return { ...questions, blockHeadings };
}
