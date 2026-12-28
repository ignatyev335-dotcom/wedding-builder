import type { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";

import type { CustomQuestion } from "@/entities/wedding/model";
import { personalCustomAnswers } from "@/features/guests/server/answer-history";
import { sendAdminAlert } from "@/features/notifications/server/admin-telegram";
import { sendRsvpTelegramNotification } from "@/features/notifications/server/send-rsvp-telegram";
import { hasValidWeddingAccess, weddingAccessCookieName } from "@/features/wedding/server/private-access";
import { readPublishedInvitation } from "@/features/wedding/server/publication";
import { prisma } from "@/lib/prisma";
import { ReplyError } from "@/app/api/guests/_lib/reply";

const siteFields = {
  id: true, slug: true, status: true, publishedSnapshot: true, pinCode: true,
  telegramAlerts: true, user: { select: { telegramChatId: true } },
} as const;

// Only RSVP fields. In particular, never select the host's internal tags, contact list or phone.
export const responseFields = {
  id: true, siteId: true, magicToken: true, name: true, partnerName: true, isCouple: true,
  status: true, attendanceChoice: true, foodPreference: true, partnerFoodPreference: true,
  hasPlusOne: true,
  plusOneName: true, alcoholPreferences: true, needsTransport: true, transportPreference: true,
  musicRequest: true, customAnswers: true, updatedAt: true,
} as const;

type Site = Prisma.WeddingSiteGetPayload<{ select: typeof siteFields }>;
type Guest = Prisma.GuestGetPayload<{ select: typeof responseFields }>;

async function authorisedInvitation(site: Site) {
  if (site.status !== "PUBLISHED") return null;
  if (site.pinCode) {
    const value = (await cookies()).get(weddingAccessCookieName(site.id))?.value;
    if (!hasValidWeddingAccess(site.id, site.pinCode, value)) return null;
  }
  return readPublishedInvitation(site);
}

export async function readPublicAccess(slug: string) {
  const site = await prisma.weddingSite.findUnique({ where: { slug }, select: siteFields });
  if (!site) return null;
  const invitation = await authorisedInvitation(site);
  return invitation ? { site, invitation } : null;
}

export async function readGuestAccess(magicToken: string) {
  if (!magicToken || magicToken.length > 200) return null;
  const record = await prisma.guest.findUnique({
    where: { magicToken },
    select: { ...responseFields, weddingSite: { select: siteFields } },
  });
  if (!record) return null;
  const { weddingSite: site, ...guest } = record;
  const invitation = await authorisedInvitation(site);
  return invitation ? { guest, site, invitation } : null;
}

export async function notifyHost(site: Site, guest: Guest) {
  if (!site.telegramAlerts || !site.user.telegramChatId) return;
  // A slow bot must not block a saved reply. Store only the last transport outcome.
  after(async () => {
    try {
      const value = await sendRsvpTelegramNotification(site, guest);
      if (!value) return;
      const key = "TELEGRAM_RSVP_RESULT";
      await prisma.systemSetting.upsert({
        where: {key}, update: {value},
        create: {key, value, label:"Последняя отправка RSVP", category:"TELEGRAM", isSecret:false},
      });
      if (value === "error") await sendAdminAlert("failure");
    } catch {
      console.warn("RSVP сохранён, но отправку уведомления не удалось подтвердить.");
    }
  });
}

export function privateJson(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function parseRequest(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.toLowerCase().startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 32768) return null;
  const body = await request.text();
  if (body.length > 32768) return null;
  try { return JSON.parse(body) as unknown; } catch { return null; }
}

export function replyFailure(error: unknown) {
  return error instanceof ReplyError
    ? privateJson({ error: error.message }, 400)
    : privateJson({ error: "Не удалось подтвердить сохранение. Попробуйте ещё раз." }, 503);
}

export function guestAnswers(guest: Guest, questions: readonly CustomQuestion[]) {
  // Avoid returning raw JSON or internal guest metadata from the owner response mapper.
  const safeJson = (value: string) => {
    try { return JSON.parse(value) as unknown; } catch { return null; }
  };
  const alcohol = safeJson(guest.alcoholPreferences);
  return {
    revision: guest.updatedAt.toISOString(),
    status: guest.status,
    attendanceChoice: guest.attendanceChoice,
    foodPreference: guest.foodPreference,
    partnerFoodPreference: guest.partnerFoodPreference,
    hasPlusOne: guest.hasPlusOne,
    plusOneName: guest.plusOneName,
    alcoholPreferences: Array.isArray(alcohol) ? alcohol : [],
    transportPreference: guest.transportPreference,
    musicRequest: guest.musicRequest,
    customAnswers: personalCustomAnswers(guest.customAnswers, questions),
  };
}
