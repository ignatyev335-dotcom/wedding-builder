import { randomBytes } from "node:crypto";

import { privateJson } from "@/app/api/guests/_lib/access";
import { z } from "zod";

import { guestTagCodes, languageCodes, personalLetterLimit } from "@/entities/wedding/model";
import { savePersonalLetter } from "@/features/guests/server/personal-letter";
import {
  getRequestOrigin,
  toGuestResponse,
} from "@/features/guests/server/guest-response";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";

async function siteManager(siteId: string) {
  const user = await getCurrentUser();
  return user && await isSiteOwnerOrAdmin(user, siteId) ? user : null;
}

const salutation = z.string().trim().min(1).max(120).nullish();
const personalLetter = z.string().trim().max(personalLetterLimit).transform(text => text || null).nullish();
const letterError = `Письмо должно быть текстом до ${personalLetterLimit} знаков.`;
const ownerOnly = "Письма гостям доступны только владельцу приглашения.";
const createGuestSchema = z.object({
  salutation,
  personalLetter,
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30).or(z.literal("")).nullish(),
  inviteLanguage: z.enum(["RU", "EN", "ZH"]).nullish(),
  isCouple: z.boolean().default(false),
  partnerName: z.string().trim().max(120).nullish(),
  tags: z.array(z.enum(guestTagCodes)).max(3).default([]),
}).superRefine((data, context) => {
  if (data.isCouple && !data.partnerName) {
    context.addIssue({
      code: "custom",
      path: ["partnerName"],
      message: "Укажите имя второго гостя.",
    });
  }
});

const importSchema = z.object({ guests: z.array(createGuestSchema).min(1).max(100) });

const updateGuestSchema = z.object({
  salutation,
  personalLetter,
  guestId: z.string().min(1),
  tags: z.array(z.enum(guestTagCodes)).max(3).optional(),
  inviteLanguage: z.enum(languageCodes).optional(),
}).refine(data => Object.keys(data).some(key => key !== "guestId"));

export async function GET(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await siteManager(siteId);
  if (!user) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    select: {
      slug: true, userId: true,
      guests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!site) {
    return privateJson({ error: "Сайт не найден." }, 404);
  }

  const origin = getRequestOrigin(request);
  const canManageLetters = site.userId === user.id;
  return privateJson({
    canManageLetters,
    guests: site.guests.map((guest) => toGuestResponse(guest, site.slug, origin, { includeLetter: canManageLetters })),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await siteManager(siteId);
  if (!user) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const raw: unknown = await request.json().catch(() => null);
  const batch = typeof raw === "object" && raw !== null && "guests" in raw;
  const parsed = batch ? importSchema.safeParse(raw) : createGuestSchema.safeParse(raw);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path;
    const message = field?.at(-1) === "personalLetter" ? letterError : field?.at(-1) === "partnerName"
      ? "Укажите имя второго гостя." : "Проверьте имя и номер телефона (если указан).";
    return privateJson({ error: batch && typeof field?.[1] === "number"
      ? "Строка " + (field[1] + 1) + ": " + message : message }, 400);
  }

  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    select: { id: true, slug: true, userId: true },
  });

  if (!site) {
    return privateJson({ error: "Сайт не найден." }, 404);
  }

  const includeLetter = site.userId === user.id;
  const items = "guests" in parsed.data ? parsed.data.guests : [parsed.data];
  if (!includeLetter && items.some(item => item.personalLetter)) {
    return privateJson({ error: ownerOnly }, 403);
  }
  const toData = (item: z.infer<typeof createGuestSchema>) => ({
    siteId: site.id, name: item.name, phone: item.phone ?? "",
    inviteLanguage: item.inviteLanguage ?? null, isCouple: item.isCouple,
    partnerName: item.isCouple ? item.partnerName : null,
    salutation: item.salutation ?? null,
    message: savePersonalLetter(null, item.personalLetter ?? null),
    tags: JSON.stringify(item.tags), magicToken: randomBytes(24).toString("base64url"),
  });
  const origin = getRequestOrigin(request);
  if ("guests" in parsed.data) {
    const saved = await prisma.guest.createManyAndReturn({ data: parsed.data.guests.map(toData) });
    return privateJson({
      guests: saved.map((guest) => toGuestResponse(guest, site.slug, origin, { includeLetter })),
    }, 201);
  }
  const guest = await prisma.guest.create({ data: toData(parsed.data) });
  return privateJson({
    guest: toGuestResponse(guest, site.slug, origin, { includeLetter }),
  }, 201);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await siteManager(siteId);
  if (!user) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const parsed = updateGuestSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    if (parsed.error.issues[0]?.path[0] === "personalLetter") return privateJson({ error: letterError }, 400);
    return privateJson({ error: "Проверьте обращение и настройки гостя." }, 400);
  }

  const existingGuest = await prisma.guest.findFirst({
    where: { id: parsed.data.guestId, siteId },
    select: { id: true, message: true, weddingSite: { select: { userId: true } } },
  });

  if (!existingGuest) {
    return privateJson({ error: "Гость не найден." }, 404);
  }

  const { tags, inviteLanguage, salutation, personalLetter } = parsed.data;
  const owner = existingGuest.weddingSite.userId === user.id;
  // An admin's shared form may send an empty letter alongside ordinary updates.
  // Such a request must never clear a letter the admin could not read.
  if (!owner && (personalLetter || (tags === undefined && inviteLanguage === undefined && salutation === undefined))) {
    return privateJson({ error: ownerOnly }, 403);
  }
  const editLetter = owner && personalLetter !== undefined;
  const guest = await prisma.guest.update({
    where: {
      id: existingGuest.id, siteId,
      ...(editLetter && { message: existingGuest.message, weddingSite: { userId: user.id } }),
    },
    data: {
      ...(tags !== undefined ? { tags: JSON.stringify(tags) } : {}),
      salutation,
      ...(editLetter && { message: savePersonalLetter(existingGuest.message, personalLetter) }),
      ...(inviteLanguage !== undefined ? { inviteLanguage } : {}),
    },
    include: { weddingSite: { select: { slug: true, userId: true } } },
  }).catch(error => {
    if (error?.code === "P2025") return null;
    throw error;
  });
  if (!guest) return privateJson({ error: "Карточка гостя изменилась. Обновите список гостей." }, 409);

  return privateJson({
    guest: toGuestResponse(guest, guest.weddingSite.slug, getRequestOrigin(request), {
      includeLetter: guest.weddingSite.userId === user.id,
    }),
  });
}
