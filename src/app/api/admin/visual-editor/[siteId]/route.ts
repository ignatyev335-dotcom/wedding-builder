import { NextResponse } from "next/server";
import { z } from "zod";

import {
  cardStyleCodes,
  contentBlockCodes,
  completeBlockOrder,
  savedBlockOrder,
  fontCodes,
  optionalModules,
} from "@/entities/wedding/model";
import { updateModuleVisibility } from "@/features/constructor/server/update-module-visibility";
import { retimeCeremony } from "@/features/studio/sections";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { preserveLegacyPublication } from "@/features/wedding/server/publication";

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const name = z.string().trim().min(1).max(60);
const visualEditorSchema = z.object({
  draftVersion: z.iso.datetime(),
  partnerOneName: name,
  partnerTwoName: name,
  ceremonyTime: time,
  venueName: z.string().trim().max(160),
  venueAddress: z.string().trim().max(300),
  invitationText: z.string().trim().max(1000),
  countdownTitle: z.string().trim().min(1).max(160),
  transferDescription: z.string().trim().max(700),
  transferTime: time.or(z.literal("")),
  transferMeetingPoint: z.string().trim().max(300),
  wishlistText: z.string().trim().max(500),
  noFlowersEnabled: z.boolean(),
  noFlowersText: z.string().trim().max(700),
  postWeddingThankYouText: z.string().trim().max(1200),
  postWeddingPhotoUrl: z.string().trim().max(1000),
  coordinatorName: z.string().trim().max(160),
  coordinatorRole: z.string().trim().max(160),
  coordinatorPhone: z.string().trim().max(80),
  fontCode: z.enum(fontCodes),
  cardStyle: z.enum(cardStyleCodes),
  designThemeId: z.string().trim().max(100).nullable(),
  blockOrder: z.array(z.enum(contentBlockCodes)).refine(completeBlockOrder),
  moduleVisibility: z.record(z.enum(optionalModules), z.boolean()),
});

type VisualEditorRouteProps = {
  params: Promise<{ siteId: string }>;
};

export async function PATCH(request: Request, { params }: VisualEditorRouteProps) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }

  const { siteId } = await params;
  const parsed = visualEditorSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Проверьте поля редактора: часть данных заполнена некорректно." },
      { status: 400 },
    );
  }

  const {
    draftVersion, partnerOneName, partnerTwoName, ceremonyTime, venueName, venueAddress,
    coordinatorName, coordinatorRole, coordinatorPhone, designThemeId, moduleVisibility, ...extras
  } = parsed.data;

  await preserveLegacyPublication(siteId);
  const result = await prisma.$transaction(async tx => {
    const prior = await tx.weddingData.findUnique({
      where: { weddingSiteId: siteId },
      select: { updatedAt: true, customContent: true, venueAddress: true, ceremonyTime: true, timeline: true },
    });
    if (!prior) return "missing";
    if (prior.updatedAt.toISOString() !== draftVersion) return "conflict";

    // Merge into the persisted document, not the renderer's normalized subset.
    // Unknown keys and optional media belong to the owner, not this form.
    let existing: unknown;
    let timeline: string | undefined;
    try {
      existing = prior.customContent ? JSON.parse(prior.customContent) : {};
      if (!existing || typeof existing !== "object" || Array.isArray(existing)) return "invalid";
      const previousTime = prior.ceremonyTime ?? "17:00";
      if (prior.timeline && previousTime !== ceremonyTime) {
        const events = JSON.parse(prior.timeline);
        if (!Array.isArray(events)) return "invalid";
        const retimed = retimeCeremony(events, previousTime, ceremonyTime);
        if (retimed !== events) timeline = JSON.stringify(retimed);
      }
    } catch {
      return "invalid";
    }

    // Use the very same compare-and-swap revision as the couple's editor.
    // No theme or module changes may occur before this conditional write wins.
    const updatedAt = new Date(Math.max(Date.now(), prior.updatedAt.getTime() + 1));
    const write = await tx.weddingData.updateMany({
      where: { weddingSiteId: siteId, updatedAt: prior.updatedAt },
      data: {
        updatedAt, partnerOneName, partnerTwoName, ceremonyTime, timeline, venueName, venueAddress,
        ...((prior.venueAddress ?? "") !== venueAddress ? { mapLatitude: null, mapLongitude: null } : {}),
        coordinatorName, coordinatorRole, coordinatorPhone,
        customContent: JSON.stringify({ ...existing, ...extras, blockOrder: savedBlockOrder(extras.blockOrder, existing) }),
      },
    });
    if (!write.count) return "conflict";
    const site = await tx.weddingSite.update({
      where: { id: siteId },
      data: { designThemeId: designThemeId || null },
      select: { modules: { select: { type: true, isEnabled: true, sortOrder: true } } },
    });
    await updateModuleVisibility(tx, siteId, site.modules, moduleVisibility);
    return updatedAt;
  });

  if (result === "missing") return NextResponse.json({ error: "Сайт не найден." }, { status: 404 });
  if (result === "conflict") return NextResponse.json({
    error: "Черновик уже изменён. Скопируйте нужные правки и откройте актуальную версию.",
  }, { status: 412 });
  if (result === "invalid") return NextResponse.json({
    error: "Не удалось прочитать данные проекта. Правки не сохранены.",
  }, { status: 422 });
  await writeAdminAuditLog({actor:admin, action:"site.edit", targetType:"WeddingSite", targetId:siteId, description:"Изменён черновик приглашения"});
  return NextResponse.json({ ok: true, draftVersion: result.toISOString() });
}
