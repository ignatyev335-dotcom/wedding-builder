import { coordinatorTextLimit } from "@/entities/wedding/coordinator";
import { eventIconCodes, storyLimit } from "@/entities/wedding/model";
import { NextResponse } from "next/server";
import { z } from "zod";

import { isCoverPhoto, isDemoCover, isFooterPhoto } from "@/features/constructor/lib/cover-photo";
import { coverCropSchema, photoComposerSchema } from "@/features/constructor/lib/photo-composer";
import { readWorkshop } from "@/features/admin/server/template-layout";
import { isCanvas, archivedDesign, canSelectTemplate, fixedSlug } from "@/invitations/registry";
import { maxMusicUrlLength, musicLimitMB, musicPrefix } from "@/features/constructor/lib/music-upload";
import { updateModuleVisibility } from "@/features/constructor/server/update-module-visibility";
import { crewTimingDelta } from "@/features/crew/crew-timing-delta";
import { preserveLegacyPublication, savedGuestView, syncLiveInvitation } from "@/features/wedding/server/publication";
import { prisma } from "@/lib/prisma";
import { InvalidMedia, musicPath, storeMedia } from "@/features/wedding/server/media";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";
import {
  contentBlockCodes,
  headingCodes, headingLimit, closingLineLimit, cleanHeadings,
  dressColorLimit,
  completeBlockOrder,
  savedBlockOrder,
  calendarStyleCodes,
  coverLayoutCodes,
  cleanCoverFocus,
  extraBlockCodes,
  optionalModules,
  themeCodes,
  tieredDesignPolicy,
  countdownStyleCodes,
  cardStyleCodes,
  fontCodes,
  photoMaskCodes,
  languageCodes,
  rsvpLabelKeys,
} from "@/entities/wedding/model";

import { mealLabelLimit, mealOptionLimit, rsvpLabelLimit, sanitizeRsvpLabels } from "@/entities/wedding/questionnaire";

class CrewTimingIdConflict extends Error {}

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const name = z.string().trim().min(1).max(60);
const unique = (values: string[]) => new Set(values).size === values.length;

const cover = z.string().max(4_000_000).refine((value) => !isDemoCover(value), {
  message: "Загрузите свой снимок вместо фотографии из примера.",
}).nullable().optional();

const focus = z.object({
  x: z.number(), y: z.number(), width: z.number(), height: z.number(),
}).refine(value => cleanCoverFocus(value) !== null).nullable().optional();

const contentSchema = z.object({
  draftVersion: z.iso.datetime(),
  partnerOneName: name,
  partnerTwoName: name,
  weddingDate: z.iso.date(),
  currentTheme: z.enum(themeCodes),
  // Only an explicit opt-in can change a legacy draft. Omission retains
  // the existing marker when a tab running an older editor sends a save.
  designPolicy: z.literal(tieredDesignPolicy).optional(),
  russianEdition: z.enum(["SUMMER", "BOOK"]).nullish(),
  minimalEdition: z.literal("ALBUM").nullish(),
  moduleVisibility: z.record(z.enum(optionalModules), z.boolean()),
  hiddenBlocks: z.array(z.enum(extraBlockCodes)).max(extraBlockCodes.length).refine(unique).optional(),
  timelineEvents: z.array(z.object({
    icon: z.enum(eventIconCodes).optional(),
    id: z.string().min(1).max(100),
    time,
    title: z.string().max(240),
  })).max(100).refine((events) => unique(events.map(({ id }) => id))),
  coverPhoto: cover,
  heroImageDesktop: cover,
  heroImageMobile: cover,
  venuePhoto: cover.refine(photo => photo == null || isCoverPhoto(photo)),
  footerPhoto: cover.refine(photo => photo == null || isFooterPhoto(photo)),
  stripPhotos: z.array(z.string().max(3_000_000).refine(v => isCoverPhoto(v) && !isDemoCover(v))).max(2).optional(),
  galleryPhotos: z.array(z.string().max(4_000_000)).max(30).optional(),
  galleryFocus: z.array(z.object({
    x: z.number().min(0).max(100), y: z.number().min(0).max(100),
  })).max(30).optional(),
  storyText: z.string().max(storyLimit).optional(),
  dressMoodboard: z.array(z.string().max(4_000_000)).max(4).optional(),
  faqItems: z
    .array(
      z.object({
        id: z.string().max(100),
        question: z.string().max(240),
        answer: z.string().max(1000),
      }),
    )
    .max(12),
  invitationText: z.string().max(1000),
  wishlistText: z.string().max(500),
  wishlistItems: z
    .array(
      z.object({
        id: z.string().max(100),
        title: z.string().max(100),
        url: z.string().max(500),
        type: z.enum(["ITEM", "EXPERIENCE"]),
      }),
    )
    .max(8),
  noFlowersEnabled: z.boolean(),
  noFlowersText: z.string().max(700),
  transferDescription: z.string().max(700),
  transferTime: time.or(z.literal("")),
  transferMeetingPoint: z.string().max(300),
  postWeddingAutoEnabled: z.boolean(),
  postWeddingHeroImage: z.string().max(4_000_000).nullable().optional(),
  postWeddingPhotoUrl: z.string().trim().max(1000),
  postWeddingThankYouText: z.string().trim().max(1200),
  customQuestions: z
    .array(
      z.object({
        id: z.string().max(100),
        title: z.string().trim().max(240),
        type: z.enum(["TEXT", "OPTIONS"]),
        required: z.boolean().optional(),
        options: z.array(z.string().trim().min(1).max(120)).max(6),
      }),
    )
    .max(5),
  rsvpQuestionSettings: z.object({
    plusOne: z.boolean(),
    food: z.boolean(),
    mealOptions: z.array(z.string().trim().min(1).max(mealLabelLimit)).min(1).max(mealOptionLimit).refine(unique).nullable().optional(),
    labels: z.partialRecord(z.enum(rsvpLabelKeys),
      z.string().refine(value => Array.from(value).length <= rsvpLabelLimit * 2))
      .transform(sanitizeRsvpLabels).optional(),
    alcohol: z.boolean(),
    transport: z.boolean(),
    music: z.boolean(),
  }),
  fontCode: z.enum(fontCodes),
  coverFont: z.enum(fontCodes).nullable().optional(),
  coverLayout: z.enum(coverLayoutCodes).optional(),
  photoComposer: photoComposerSchema.nullish(),
  casketCrop: coverCropSchema.nullish(),
  casketMobileCrop: coverCropSchema.nullish(),
  coverFocusDesktop: focus,
  coverFocusMobile: focus,
  calendarStyle: z.enum(calendarStyleCodes).optional(),
  timerStyle: z.enum(countdownStyleCodes).optional(),
  customFont: z
    .object({
      id: z.string().max(100),
      name: z.string().max(100),
      family: z.string().max(100),
      fileUrl: z.string().max(2000),
      format: z.string().max(40),
    })
    .nullable()
    .optional(),
  blockOrder: z.array(z.enum(contentBlockCodes)).refine(completeBlockOrder),
  blockHeadings: z.partialRecord(z.enum(headingCodes), z.string().max(headingLimit))
    .refine(fields => (fields.FOOTER?.length ?? 0) <= closingLineLimit)
    .transform(cleanHeadings).optional(),
  ceremonyTime: time,
  venueName: z.string().trim().max(160),
  venueAddress: z.string().trim().max(300),
  mapLatitude: z.number().min(-90).max(90).nullable(),
  mapLongitude: z.number().min(-180).max(180).nullable(),
  customMusicDataUrl: z
    .string()
    .max(maxMusicUrlLength)
    .refine(value => musicPath.test(value) || (value.startsWith(musicPrefix) && value.length > musicPrefix.length))
    .nullable().optional(),
  customMusicName: z.string().max(200).nullable(),
  musicTrack: z.string().max(500).nullable(),
  musicEdition: z.enum(["romance", "sunrise", "encore"]).nullish(),
  designThemeId: z.string().max(100).nullable(),
  decorativeAssetId: z.string().max(100).nullable(),
  countdownTitle: z.string().trim().min(1).max(160),
  countdownStyle: z.enum(countdownStyleCodes),
  colorPalette: z
    .array(z.string().regex(/^#[0-9A-Fa-f]{6}$/))
    .min(3)
    .max(dressColorLimit),
  giftPaymentLink: z.string().trim().max(1000),
  giftQrCode: z.string().max(4_000_000).nullable().optional(),
  coordinatorName: z.string().trim().max(160),
  coordinatorRole: z.string().trim().max(160),
  coordinatorText: z.string().max(coordinatorTextLimit).optional(),
  coordinatorPhoto: z.string().max(4_000_000).nullable().optional(),
  coordinatorTelegram: z.string().trim().max(500),
  coordinatorWhatsapp: z.string().trim().max(500),
  coordinatorPhone: z.string().trim().max(80),
  coordinatorMapLink: z.string().trim().max(1000),
  photoMask: z.enum(photoMaskCodes),
  cardStyle: z.enum(cardStyleCodes),
  isPrivate: z.boolean(),
  pinCode: z.string().regex(/^(?:\d{4}|\d{6})$/).or(z.literal("")),
  language: z.enum(languageCodes),
  crewTimings: z
    .array(
      z.object({
        id: z.string().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/),
        time: time,
        description: z.string().max(500),
        contactPerson: z.string().max(200),
      }),
    )
    .max(60).refine(rows => unique(rows.map(row => row.id))).optional(),
}).superRefine((data, context) => {
  if (data.isPrivate && !/^(?:\d{4}|\d{6})$/.test(data.pinCode)) {
    context.addIssue({
      code: "custom",
      path: ["pinCode"],
      message: "Для приватного сайта проверьте PIN-код.",
    });
  }
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await getCurrentUser();
  if (!user || !(await isSiteOwnerOrAdmin(user, siteId))) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const parsed = contentSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? "");
    const messages: Record<string, string> = {
      draftVersion: "Обновите редактор: версия проекта устарела.",
      partnerOneName: "Укажите первое имя (до 60 символов).",
      partnerTwoName: "Укажите второе имя (до 60 символов).",
      weddingDate: "Проверьте дату свадьбы.",
      timelineEvents: "Проверьте время и названия событий программы.",
      ceremonyTime: "Укажите время церемонии.",
      pinCode: "Для приватного сайта проверьте PIN-код.",
      transferTime: "Проверьте время трансфера.",
      crewTimings: "Проверьте расписание команды.",
      colorPalette: "Выберите от трёх до восьми цветов.",
      photoComposer: "Проверьте оформление и расположение текста на обложке.",
      customQuestions: "Проверьте вопросы и варианты ответов анкеты.",
      venuePhoto: "Для площадки выберите собственное фото размером до 3 МБ после обработки.",
      footerPhoto: "Для финала выберите собственное фото размером до 3 МБ после обработки.",
      coverPhoto: "Для обложки выберите собственное фото размером до 3 МБ после обработки.",
      heroImageDesktop: "Для обложки выберите собственное фото размером до 3 МБ после обработки.",
      heroImageMobile: "Для мобильной обложки выберите собственное фото размером до 3 МБ после обработки.",
      galleryPhotos: "Фотография слишком большая или в галерее больше 30 снимков.",
      customMusicDataUrl: "Выберите MP3 до " + musicLimitMB + " МБ.",
    };
    return NextResponse.json({ field, error: messages[field] ?? "Проверьте заполнение полей проекта." }, { status: 400 });
  }

  if (process.env.WEDDING_MEDIA_DIR) {
    const target = await prisma.weddingSite.findUnique({
      where: { id: siteId }, select: { id: true, slug: true, theme: true, data: { select: { updatedAt: true } } },
    });
    if (!target || target.data?.updatedAt.toISOString() !== parsed.data.draftVersion) {
      return NextResponse.json({ error: "Сохранена другая версия проекта." }, { status: 412 });
    }
    if (!canSelectTemplate(parsed.data.currentTheme, target.theme)) {
      return NextResponse.json({error:"Это оформление доступно только в ранее созданных приглашениях."}, {status:400});
    }
    try {
      await storeMedia(parsed.data, target);
    } catch (error) {
      if (error instanceof InvalidMedia) {
        return NextResponse.json({ error: "Проверьте формат фотографий и музыки." }, { status: 400 });
      }
      throw error;
    }
  }
  const {
    draftVersion,
    partnerOneName,
    partnerTwoName,
    weddingDate,
    currentTheme,
    moduleVisibility,
    timelineEvents,
    ceremonyTime,
    venueName,
    venueAddress,
    mapLatitude,
    mapLongitude,
    colorPalette,
    heroImageDesktop,
    heroImageMobile,
    dressMoodboard,
    faqItems,
    customQuestions,
    giftPaymentLink,
    giftQrCode,
    coordinatorName,
    coordinatorRole,
    coordinatorPhoto,
    coordinatorTelegram,
    coordinatorWhatsapp,
    coordinatorPhone,
    coordinatorMapLink,
    photoMask,
    isPrivate,
    pinCode,
    language,
    musicTrack,
    designThemeId,
    decorativeAssetId,
    crewTimings,
    ...customContent
  } = parsed.data;

  // Capture the last live version of pre-snapshot projects before editing.
  await preserveLegacyPublication(siteId);
  const updatedAt = await prisma.$transaction(async (tx) => {
    const prior = await tx.weddingData.findUnique({
      where: { weddingSiteId: siteId },
      select: { updatedAt: true, customContent: true, weddingSite: { select: { status: true, theme: true } } },
    });
    if (!prior || prior.updatedAt.toISOString() !== draftVersion) return null;
    if (!canSelectTemplate(currentTheme, prior.weddingSite.theme)) return "RETIRED";
    const before = prior.weddingSite?.status === "PUBLISHED" ? await savedGuestView(tx, siteId) : null;

    // Retain original quiz settings and omitted media (already stored in the
    // site's document); null or [] in the patch is an explicit removal.
    let existing: Record<string, unknown> = {};
    if (prior.customContent) {
      try {
        const value = JSON.parse(prior.customContent);
        if (value && typeof value === "object" && !Array.isArray(value)) existing = value;
      } catch {
        // A malformed legacy document must not prevent editing a project.
      }
    }
    const requestedEdition = customContent.photoComposer?.edition;
    const savedEdition = (existing.photoComposer as { edition?: unknown } | null)?.edition;
    if (archivedDesign(fixedSlug(requestedEdition)) && requestedEdition !== savedEdition) return "RETIRED";
    const mergedContent = { ...existing, ...customContent, blockOrder: savedBlockOrder(customContent.blockOrder, existing) };
    if(isCanvas(requestedEdition)) {
      const layouts=existing.templateLayouts as Record<string,unknown>|undefined;
      if(!layouts?.[requestedEdition]) {
        const {state}=await readWorkshop(requestedEdition);
        if(!state.name || !state.releases.length) return "RETIRED";
        Object.assign(mergedContent,{templateLayouts:{...layouts,[requestedEdition]:state.releases[0].layout}});
      }
    }
    if (customContent.photoComposer === null) delete mergedContent.photoComposer;
    const nextVersion = new Date(Math.max(Date.now(), prior.updatedAt.getTime() + 1));
    const { count } = await tx.weddingData.updateMany({
      where: { weddingSiteId: siteId, updatedAt: prior.updatedAt },
      data: {
        updatedAt: nextVersion,
        partnerOneName,
        partnerTwoName,
        weddingDate: new Date(weddingDate + "T12:00:00.000Z"),
        timeline: JSON.stringify(timelineEvents),
        ceremonyTime,
        venueName,
        venueAddress,
        mapLatitude,
        mapLongitude,
        colorPalette: JSON.stringify(colorPalette),
        dressMoodboard: dressMoodboard ? JSON.stringify(dressMoodboard) : undefined,
        faqItems: JSON.stringify(faqItems),
        customQuestions: JSON.stringify(customQuestions),
        coordinatorName,
        coordinatorRole,
        coordinatorPhoto,
        coordinatorTelegram,
        coordinatorWhatsapp,
        coordinatorPhone,
        coordinatorMapLink,
        photoMask,
        customContent: JSON.stringify(mergedContent),
      },
    });
    // Another tab may have committed between reading and writing the row.
    if (!count) return null;

    if (crewTimings) {
      const currentTimings = await tx.crewTiming.findMany({
        where: { weddingSiteId: siteId },
        select: { id: true, time: true, description: true, contactPerson: true, sortOrder: true },
      });
      const contents = crewTimings.map((row, sortOrder) => ({ ...row, sortOrder }));
      const edits = crewTimingDelta(currentTimings, contents);
      if (edits.insert.length || edits.update.length || edits.remove.length) {
        // Both editors acquire the WeddingData row first, then the workspace.
        // Lock and bump the team revision before touching the shared timing rows.
        const workspace = await tx.crewWorkspace.upsert({
          where: { weddingSiteId: siteId },
          create: { weddingSiteId: siteId, revision: 1 },
          update: { revision: { increment: 1 } },
          select: { progress: true },
        });
        // Deleting then undoing/recreating a row must not resurrect its old
        // assignee, completion or conversation under the same ID.
        const removedMetadata = new Set([...edits.remove, ...edits.insert.map(row => row.id)]);
        if (workspace.progress && typeof workspace.progress === "object" && !Array.isArray(workspace.progress)) {
          const entries = Object.entries(workspace.progress);
          const retained = entries.filter(([id]) => !removedMetadata.has(id));
          if (retained.length !== entries.length) {
            await tx.crewWorkspace.update({
              where: { weddingSiteId: siteId }, data: { progress: Object.fromEntries(retained) },
            });
          }
        }
        if (edits.remove.length) {
          await tx.crewTiming.deleteMany({ where: { weddingSiteId: siteId, id: { in: edits.remove } } });
        }
        for (const { id, ...values } of edits.update) {
          await tx.crewTiming.updateMany({ where: { id, weddingSiteId: siteId }, data: values });
        }
        if (edits.insert.length) {
          const inserted = await tx.crewTiming.createMany({
            data: edits.insert.map(row => ({ ...row, weddingSiteId: siteId })),
            skipDuplicates: true,
          });
          if (inserted.count !== edits.insert.length) throw new CrewTimingIdConflict();
        }
      }
    }

    const site = await tx.weddingSite.update({
      // A signed-in account may have claimed this browser's anonymous project
      // between the initial authorization and the save. Roll back in that case.
      where: { id: siteId, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
      data: {
        theme: currentTheme,
        heroImageDesktop,
        heroImageMobile,
        giftPaymentLink,
        giftQrCode,
        pinCode: isPrivate ? pinCode : null,
        defaultLanguage: language,
        musicTrackId: musicTrack,
        designThemeId,
        decorativeAssetId,
      },
      select: {
        id: true, status: true, publishedSnapshot: true,
        modules: { select: { type: true, isEnabled: true, sortOrder: true } },
      },
    });

    await updateModuleVisibility(tx, siteId, site.modules, moduleVisibility);
    await syncLiveInvitation(tx, site, before);
    return nextVersion;
  }).catch((error: unknown) => {
    if (error instanceof CrewTimingIdConflict ||
        (error && typeof error === "object" && "code" in error &&
          (error.code === "P2025" || error.code === "P2034"))) return null;
    throw error;
  });

  if (updatedAt === "RETIRED") {
    return NextResponse.json({error:"Это оформление доступно только в ранее созданных приглашениях."}, {status:400});
  }
  if (!updatedAt) {
    return NextResponse.json({ error: "Сохранена другая версия проекта." }, { status: 412 });
  }
  return NextResponse.json({ id: siteId, draftVersion: updatedAt.toISOString() });
}
