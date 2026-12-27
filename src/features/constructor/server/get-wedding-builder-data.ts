import type {
  BuilderModule,
  LanguageCode,
  PhotoMaskCode,
  WeddingBuilderData,
} from "@/entities/wedding/model";
import {
  parseFaqItems,
  parseCustomQuestions,
  parseImageList,
  parseSiteExtras,
} from "@/features/constructor/lib/site-extras";
import { prisma } from "@/lib/prisma";
import { studioDefaults } from "@/invitations/presets";
import { recordingUrl } from "@/features/constructor/lib/wedding-tracks";
import { defaultPlatformContent } from "@/features/constructor/lib/platform-content";
import { toGuestResponse } from "@/features/guests/server/guest-response";

const builderModules: BuilderModule[] = [
  "RSVP",
  "DRESS_CODE",
  "TIMELINE",
  "TRANSFER",
  "MAP",
  "COUNTDOWN",
];

const fallbackTimeline = [
  { id: "arrival", time: "17:00", title: "Сбор гостей" },
  { id: "ceremony", time: "17:30", title: "Церемония" },
  { id: "dinner", time: "18:00", title: "Ужин и танцы" },
];

const fallbackPalette = [
  "#E9E1D4",
  "#CDBBA7",
  "#9D8F7D",
  "#62675C",
  "#F7F3EA",
];

export async function getWeddingBuilderData(
  siteId: string,
): Promise<WeddingBuilderData | null> {
  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    include: {
      data: true,
      modules: true,
      user: { select: { telegramChatId: true } },
      guests: { orderBy: { createdAt: "desc" } },
      musicTrack: true,
      designTheme: {
        include: {
          customFont: true,
        },
      },
      decorativeAsset: true,
      crewTimings: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!site?.data) {
    return null;
  }
  const platformContent =
    (await prisma.platformContent.findUnique({ where: { id: "global" } })) ??
    defaultPlatformContent;

  const enabledModules = new Set(
    site.modules.filter((module) => module.isEnabled).map((module) => module.type),
  );

  const extras = parseSiteExtras(site.data.customContent);
  const moduleVisibility = Object.fromEntries(
    builderModules.map((module) => [module, enabledModules.has(module)]),
  ) as Record<BuilderModule, boolean>;

  return {
    siteId: site.id,
    status: site.status,
    draftVersion: site.data.updatedAt.toISOString(),
    slug: site.slug,
    isPremium: site.isPremium,
    removeBranding: site.removeBranding,
    partnerOneName: site.data.partnerOneName,
    partnerTwoName: site.data.partnerTwoName,
    weddingDate: site.data.weddingDate.toISOString().slice(0, 10),
    ceremonyTime: site.data.ceremonyTime ?? "17:00",
    venueName: site.data.venueName ?? "Место проведения",
    venueAddress: site.data.venueAddress ?? "",
    mapLatitude: site.data.mapLatitude,
    mapLongitude: site.data.mapLongitude,
    currentTheme: site.theme,
    designTheme: site.designTheme,
    decorativeAsset: site.decorativeAsset,
    platformContent,
    moduleVisibility,
    musicTrack: site.musicTrackId,
    musicTrackUrl: recordingUrl(site.musicTrack, extras.musicEdition),
    musicTrackTitle: site.musicTrack?.title ?? null,
    timelineEvents: site.data.timeline
      ? JSON.parse(site.data.timeline)
      : fallbackTimeline,
    colorPalette: site.data.colorPalette
      ? JSON.parse(site.data.colorPalette)
      : fallbackPalette,
    premiumFeatures: {
      PREMIUM_STYLE: site.removeBranding,
      RSVP_AUTOMATION: site.rsvpEnabled && site.telegramAlerts,
      PERSONALIZATION: site.personalLinks,
      PREMIUM_MEDIA: site.premiumMusic && site.galleryEnabled,
    },
    selectedPackage:
      site.personalLinks || site.premiumMusic || site.telegramAlerts
        ? "PREMIUM"
        : site.rsvpEnabled || site.removeBranding
          ? "INTERACTIVE"
          : "BASIC",
    telegramProfile:
      site.telegramAlerts && site.user.telegramChatId
        ? {
            telegramId: "",
            chatId: "",
            name: "Уведомления Telegram",
          }
        : null,
    guests: site.guests.map((guest) => toGuestResponse(guest, site.slug)),
    ...extras,
    ...studioDefaults({...extras, currentTheme: site.theme, moduleVisibility}),
    heroImageDesktop: site.heroImageDesktop ?? extras.coverPhoto,
    heroImageMobile: site.heroImageMobile ?? extras.coverPhoto,
    dressMoodboard: parseImageList(site.data.dressMoodboard, 4),
    faqItems: parseFaqItems(site.data.faqItems),
    customQuestions: parseCustomQuestions(site.data.customQuestions),
    giftPaymentLink: site.giftPaymentLink ?? "",
    giftQrCode: site.giftQrCode,
    coordinatorName: site.data.coordinatorName ?? "",
    coordinatorRole: site.data.coordinatorRole ?? "Координатор свадьбы",
    coordinatorPhoto: site.data.coordinatorPhoto,
    coordinatorTelegram: site.data.coordinatorTelegram ?? "",
    coordinatorWhatsapp: site.data.coordinatorWhatsapp ?? "",
    coordinatorPhone: site.data.coordinatorPhone ?? "",
    coordinatorMapLink: site.data.coordinatorMapLink ?? "",
    photoMask: (site.data.photoMask as PhotoMaskCode | null) ?? "RECTANGLE",
    pinCode: site.pinCode ?? "",
    isPrivate: Boolean(site.pinCode),
    language: (site.defaultLanguage as LanguageCode) ?? "RU",
    crewTimings: site.crewTimings.map((item) => ({
      id: item.id,
      time: item.time,
      description: item.description,
      contactPerson: item.contactPerson,
    })),
  };
}
