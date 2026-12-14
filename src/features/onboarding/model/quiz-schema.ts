import { z } from "zod";

import { fontCodes, optionalModules, themeCodes } from "@/entities/wedding/model";
import { photoPaletteCodes } from "@/features/constructor/lib/photo-composer";
import { cleanSeedDate } from "@/features/onboarding/lib/editorial-themes";

export const quizSchema = z.object({
  partnerOneName: z.string().trim().min(2, "Введите имя жениха").max(60),
  partnerTwoName: z.string().trim().min(2, "Введите имя невесты").max(60),
  weddingDate: z
    .string()
    .min(1, "Выберите дату свадьбы")
    .refine(
      (value) => Boolean(cleanSeedDate(value)),
      "Некорректная дата",
    ),
  ceremonyTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Укажите точное время начала"),
  theme: z.enum(themeCodes),
  templateStyle: z.string().trim().min(1).max(100),
  photoPalette: z.enum(photoPaletteCodes).optional(),
  coverFont: z.enum(fontCodes).optional(),
  designThemeId: z.string().trim().max(100).default(""),
  musicTrackId: z.string().trim().max(100).default(""),
  invitationTemplateId: z.string().trim().max(100).default(""),
  audioUrl: z.string().trim().max(2000).default(""),
  modules: z.array(z.enum(optionalModules)).max(optionalModules.length),
  needsTransfer: z.boolean().default(false),
  strictDressCode: z.boolean().default(false),
  privateWedding: z.boolean().default(false),
  multilingualInvitation: z.boolean().default(false),
  postWeddingAutoEnabled: z.boolean().default(false),
  personalLinks: z.boolean().default(false),
  acceptedTerms: z.literal(true, {
    error: "Необходимо принять условия обработки персональных данных",
  }),
});

export type QuizPayload = z.infer<typeof quizSchema>;
