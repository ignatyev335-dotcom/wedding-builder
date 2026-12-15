import { createHash } from "node:crypto";
import { z } from "zod";

import {
  alcoholPreferenceCodes,
  coupleAttendanceCodes,
  transportPreferenceCodes,
  type PersonalizedGuest,
  type WeddingBuilderData,
} from "@/entities/wedding/model";
import { asksAllergies, mealLabelLimit, mealOptions, visibleRsvpQuestions } from "@/entities/wedding/questionnaire";
import { type AnswerSnapshot, saveAnswerHistory } from "@/features/guests/server/answer-history";

const meal = z.string().trim().max(mealLabelLimit).nullish();
const text = z.string().trim().max(500).nullish();
export const replySchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED"]),
  foodPreference: meal,
  partnerFoodPreference: meal,
  dietaryRestrictions: text,
  allergies: text,
  partnerAllergies: text,
  alcoholPreferences: z.array(z.enum(alcoholPreferenceCodes)).max(4).default([]),
  transportPreference: z.enum(transportPreferenceCodes).nullish(),
  hasPlusOne: z.boolean().default(false),
  plusOneName: z.string().trim().max(160).nullish(),
  musicRequest: z.string().trim().max(300).nullish(),
  attendanceChoice: z.enum(coupleAttendanceCodes).nullish(),
  customAnswers: z.record(z.string().max(100), z.string().trim().max(500))
    .refine((value) => Object.keys(value).length <= 5).default({}),
  questionTitles: z.record(z.string().max(100), z.string().max(240))
    .refine((value) => Object.keys(value).length <= 5).optional(),
  revision: z.string().datetime().optional(),
});

export const newReplySchema = replySchema.extend({
  requestId: z.uuidv4(),
  name: z.string().trim().min(1).max(120),
  language: z.enum(["RU", "EN", "ZH"]).optional(),
});

export function responseKey(siteId: string, requestId: string) {
  // Idempotency is scoped to one wedding and one form submission, never to a person's name.
  return "rsvp_" + createHash("sha256").update(siteId + ":" + requestId).digest("hex");
}

export function rsvpEnabled(invitation: WeddingBuilderData) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(new Date());
  return Boolean(invitation.moduleVisibility.RSVP && invitation.platformContent.rsvpEnabled &&
    !invitation.postWeddingMode && !(invitation.postWeddingAutoEnabled && invitation.weddingDate < today));
}

export class ReplyError extends Error {}

export function normaliseReply(
  input: z.infer<typeof replySchema>,
  isCouple: boolean,
  invitation: Pick<WeddingBuilderData, "customQuestions" | "rsvpQuestionSettings">,
  previousAnswers?: string,
) {
  const settings = invitation.rsvpQuestionSettings;
  if (isCouple && !input.attendanceChoice) throw new ReplyError("Укажите, кто из пары сможет прийти.");
  const attendanceChoice = isCouple ? input.attendanceChoice ?? null : null;
  const accepted = isCouple ? attendanceChoice !== "NONE" : input.status === "ACCEPTED";
  const primaryAttending = accepted && attendanceChoice !== "PARTNER";
  const hasPlusOne = accepted && !isCouple && settings.plusOne && input.hasPlusOne;
  const partnerAttending = accepted && (isCouple ? attendanceChoice !== "PRIMARY" : hasPlusOne);
  const primaryMenu = primaryAttending && settings.food;
  const partnerMenu = partnerAttending && settings.food;
  const choices = mealOptions(settings);
  const selectedMeal = (shown: boolean, value?: string | null) => {
    if (!shown || !value) return null;
    if (!choices.includes(value)) throw new ReplyError("Меню изменилось. Обновите приглашение и выберите блюдо снова.");
    return value;
  };
  if (hasPlusOne && !input.plusOneName) throw new ReplyError("Укажите имя спутника или спутницы.");
  const transportPreference = accepted && settings.transport ? input.transportPreference ?? null : null;
  const allergyQuestion = asksAllergies(settings);
  const allergies = allergyQuestion && primaryAttending ? input.allergies || input.dietaryRestrictions || null : null;
  const drinks = accepted && settings.alcohol ? [...new Set(input.alcoholPreferences)] : [];

  const answers: AnswerSnapshot[] = [];
  const questions = visibleRsvpQuestions(invitation.customQuestions);
  if (accepted) {
    // Older clients omit the guard. Titles are always captured from the verified
    // publication, never from the browser's copy or the owner's current draft.
    const expected = input.questionTitles;
    if (expected && (Object.keys(expected).length !== questions.length ||
        questions.some(q => !Object.hasOwn(expected, q.id) || expected[q.id] !== q.title))) {
      throw new ReplyError("Анкета изменилась. Обновите приглашение и проверьте ответы.");
    }
    for (const [id, value] of Object.entries(input.customAnswers)) {
      if (!value) continue;
      const question = questions.find((item) => item.id === id);
      if (!question || (question.type === "OPTIONS" && !question.options.includes(value))) {
        throw new ReplyError("Вопросы изменились. Обновите приглашение и проверьте ответы.");
      }
      answers.push({ id, title: question.title, value });
    }
    const missing = questions.find(question => question.required && !answers.some(answer => answer.id === question.id));
    if (missing) throw new ReplyError("Ответьте на обязательный вопрос: «" + missing.title + "».");
  }

  return {
    status: accepted ? "ACCEPTED" as const : "DECLINED" as const,
    attendanceChoice,
    hasPlusOne,
    plusOneName: hasPlusOne ? input.plusOneName || null : null,
    dietaryRestrictions: allergies,
    allergies,
    partnerAllergies: allergyQuestion && partnerAttending ? input.partnerAllergies || null : null,
    foodPreference: selectedMeal(primaryMenu, input.foodPreference),
    partnerFoodPreference: selectedMeal(partnerMenu, input.partnerFoodPreference),
    alcoholPreferences: JSON.stringify(drinks.includes("NONE") ? ["NONE"] : drinks),
    transportPreference,
    needsTransport: transportPreference === "TRANSFER",
    musicRequest: accepted && settings.music ? input.musicRequest || null : null,
    customAnswers: accepted ? saveAnswerHistory(previousAnswers, questions, answers) : "{}",
  };
}

type ReceiptInput = Omit<PersonalizedGuest, "partnerName"> & { partnerName: string | null };
export function personalReceipt(guest: ReceiptInput): PersonalizedGuest {
  return {
    id: guest.id, name: guest.name, partnerName: guest.partnerName ?? "",
    isCouple: guest.isCouple, status: guest.status, magicToken: guest.magicToken,
  };
}

export function isSameAnswer(
  guest: Record<string, unknown>, data: ReturnType<typeof normaliseReply>,
) {
  return Object.entries(data).every(([key, value]) => guest[key] === value);
}
