import { randomBytes } from "node:crypto";

import { privateJson } from "@/app/api/guests/_lib/access";
import { z } from "zod";

import { guestTagCodes, languageCodes } from "@/entities/wedding/model";
import {
  getRequestOrigin,
  toGuestResponse,
} from "@/features/guests/server/guest-response";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";

async function canManageSite(siteId: string) {
  const user = await getCurrentUser();
  return user ? isSiteOwnerOrAdmin(user, siteId) : false;
}

const salutation = z.string().trim().min(1).max(120).nullish();
const createGuestSchema = z.object({
  salutation,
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
  guestId: z.string().min(1),
  tags: z.array(z.enum(guestTagCodes)).max(3).optional(),
  inviteLanguage: z.enum(languageCodes).optional(),
}).refine(data => data.tags !== undefined || data.inviteLanguage !== undefined || data.salutation !== undefined);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  if (!(await canManageSite(siteId))) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    select: {
      slug: true,
      guests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!site) {
    return privateJson({ error: "Сайт не найден." }, 404);
  }

  const origin = getRequestOrigin(request);
  return privateJson({
    guests: site.guests.map((guest) => toGuestResponse(guest, site.slug, origin)),
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  if (!(await canManageSite(siteId))) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const raw: unknown = await request.json().catch(() => null);
  const batch = typeof raw === "object" && raw !== null && "guests" in raw;
  const parsed = batch ? importSchema.safeParse(raw) : createGuestSchema.safeParse(raw);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path;
    const message = field?.at(-1) === "partnerName"
      ? "Укажите имя второго гостя." : "Проверьте имя и номер телефона (если указан).";
    return privateJson({ error: batch && typeof field?.[1] === "number"
      ? "Строка " + (field[1] + 1) + ": " + message : message }, 400);
  }

  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    select: { id: true, slug: true },
  });

  if (!site) {
    return privateJson({ error: "Сайт не найден." }, 404);
  }

  const toData = (item: z.infer<typeof createGuestSchema>) => ({
    siteId: site.id, name: item.name, phone: item.phone ?? "",
    inviteLanguage: item.inviteLanguage ?? null, isCouple: item.isCouple,
    partnerName: item.isCouple ? item.partnerName : null,
    salutation: item.salutation ?? null,
    tags: JSON.stringify(item.tags), magicToken: randomBytes(24).toString("base64url"),
  });
  const origin = getRequestOrigin(request);
  if ("guests" in parsed.data) {
    const saved = await prisma.guest.createManyAndReturn({ data: parsed.data.guests.map(toData) });
    return privateJson({
      guests: saved.map((guest) => toGuestResponse(guest, site.slug, origin)),
    }, 201);
  }
  const guest = await prisma.guest.create({ data: toData(parsed.data) });
  return privateJson({
    guest: toGuestResponse(guest, site.slug, origin),
  }, 201);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  if (!(await canManageSite(siteId))) {
    return privateJson({ error: "Недостаточно прав." }, 403);
  }
  const parsed = updateGuestSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return privateJson({ error: "Проверьте обращение и настройки гостя." }, 400);
  }

  const existingGuest = await prisma.guest.findFirst({
    where: { id: parsed.data.guestId, siteId },
    select: { id: true },
  });

  if (!existingGuest) {
    return privateJson({ error: "Гость не найден." }, 404);
  }

  const { tags, inviteLanguage } = parsed.data;
  const guest = await prisma.guest.update({
    where: { id: existingGuest.id, siteId },
    data: {
      ...(tags !== undefined ? { tags: JSON.stringify(tags) } : {}),
      salutation: parsed.data.salutation,
      ...(inviteLanguage !== undefined ? { inviteLanguage } : {}),
    },
    include: { weddingSite: { select: { slug: true } } },
  });

  return privateJson({
    guest: toGuestResponse(guest, guest.weddingSite.slug, getRequestOrigin(request)),
  });
}
