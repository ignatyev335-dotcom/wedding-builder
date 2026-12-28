import { eventIconCodes } from "@/entities/wedding/model";
import { randomBytes } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import {
  optionalModules,
  photoMaskCodes,
  type WeddingBuilderData,
} from "@/entities/wedding/model";
import { isUniversalDesign } from "@/features/constructor/lib/design-editions";
import { recordingUrl } from "@/features/constructor/lib/wedding-tracks";
import { withPublishedPhotoChapters } from "@/features/constructor/lib/photo-chapters";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { isPhotoTheme, requiresCoverPhoto } from "@/features/onboarding/lib/editorial-themes";
import { releaseFor } from "@/invitations/registry";
import { defaultPlatformContent } from "@/features/constructor/lib/platform-content";
import {
  parseCustomQuestions, parseFaqItems, parseImageList, parseSiteExtras,
} from "@/features/constructor/lib/site-extras";
import { guestLanguage, guestView, publishedView } from "@/features/wedding/server/publication-policy";
import { prisma } from "@/lib/prisma";

type Database = Prisma.TransactionClient;
type PublicSite = {
  id: string;
  status: string;
  publishedSnapshot: Prisma.JsonValue | null;
};

const timelineSchema = z.array(z.object({ icon: z.enum(eventIconCodes).optional().catch(undefined), id: z.string(), time: z.string(), title: z.string() }));
const paletteSchema = z.array(z.string());
function parseField<T>(raw: string | null, schema: z.ZodType<T>, fallback: T): T {
  if (!raw) return fallback;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

// Never use getWeddingBuilderData here: the editor also loads the organizer,
// list of guests, their answers and the PIN. This projection needs none of them.
async function draftProjection(db: Database, id: string, publicOnly = false) {
  const site = await db.weddingSite.findUnique({
    where: {
      id,
      ...(publicOnly ? {
        status: "PUBLISHED" as const, publishedSnapshot: { equals: Prisma.DbNull },
      } : {}),
    },
    select: {
      slug: true, theme: true, removeBranding: true, defaultLanguage: true,
      heroImageDesktop: true, heroImageMobile: true, giftPaymentLink: true, giftQrCode: true,
      modules: { select: { type: true, isEnabled: true } },
      musicTrack: { select: { id: true, fileUrl: true, title: true } },
      designTheme: {
        select: {
          id: true, name: true, backgroundColor: true, primaryColor: true, textColor: true,
          gradientCss: true, fontFamily: true,
          customFont: { select: { id: true, name: true, family: true, fileUrl: true, format: true } },
        },
      },
      decorativeAsset: { select: { id: true, name: true, type: true, url: true } },
      data: {
        select: {
          updatedAt: true, partnerOneName: true, partnerTwoName: true, weddingDate: true,
          ceremonyTime: true, venueName: true, venueAddress: true, mapLatitude: true, mapLongitude: true,
          customContent: true, timeline: true, colorPalette: true, dressMoodboard: true,
          faqItems: true, customQuestions: true, coordinatorName: true, coordinatorRole: true,
          coordinatorPhoto: true, coordinatorPhone: true, photoMask: true,
        },
      },
    },
  });
  if (!site?.data) return null;
  const data = site.data;
  const platformContent = (await db.platformContent.findUnique({
    where: { id: "global" },
    select: {
      greetingEnabled: true, timelineEnabled: true, dressCodeEnabled: true,
      mapEnabled: true, rsvpEnabled: true, primaryButtonText: true, footerText: true, errorText: true,
    },
  })) ?? defaultPlatformContent;
  const enabled = new Set(site.modules.filter((m) => m.isEnabled).map((m) => m.type));
  const extras = parseSiteExtras(data.customContent);
  const portrait = isPhotoTheme(site.theme);
  const invitation = guestView({
    ...extras,
    slug: site.slug,
    removeBranding: site.removeBranding,
    partnerOneName: data.partnerOneName,
    partnerTwoName: data.partnerTwoName,
    weddingDate: data.weddingDate.toISOString().slice(0, 10),
    ceremonyTime: data.ceremonyTime ?? "17:00",
    venueName: data.venueName ?? "Место проведения",
    venueAddress: data.venueAddress ?? "",
    mapLatitude: data.mapLatitude,
    mapLongitude: data.mapLongitude,
    currentTheme: site.theme,
    designTheme: site.designTheme,
    decorativeAsset: site.decorativeAsset,
    platformContent,
    moduleVisibility: Object.fromEntries(
      optionalModules.map((key) => [key, enabled.has(key)]),
    ) as WeddingBuilderData["moduleVisibility"],
    musicTrack: site.musicTrack?.id ?? null,
    musicTrackUrl: recordingUrl(site.musicTrack, extras.musicEdition),
    musicTrackTitle: site.musicTrack?.title ?? null,
    timelineEvents: parseField(data.timeline, timelineSchema, [
      { id: "arrival", time: "17:00", title: "Сбор гостей" },
      { id: "ceremony", time: "17:30", title: "Церемония" },
      { id: "dinner", time: "18:00", title: "Ужин и танцы" },
    ]),
    colorPalette: parseField(data.colorPalette, paletteSchema, [
      "#E9E1D4", "#CDBBA7", "#9D8F7D", "#62675C", "#F7F3EA",
    ]),
    heroImageDesktop: portrait ? site.heroImageDesktop ?? extras.coverPhoto : null,
    heroImageMobile: portrait ? site.heroImageMobile ?? extras.coverPhoto : null,
    coverPhoto: portrait && (!site.heroImageDesktop || !site.heroImageMobile) ? extras.coverPhoto : null,
    coverFocusDesktop: portrait ? extras.coverFocusDesktop : null,
    coverFocusMobile: portrait ? extras.coverFocusMobile : null,
    dressMoodboard: parseImageList(data.dressMoodboard, 4),
    faqItems: parseFaqItems(data.faqItems),
    customQuestions: parseCustomQuestions(data.customQuestions),
    giftPaymentLink: site.giftPaymentLink ?? "",
    giftQrCode: site.giftQrCode,
    coordinatorName: data.coordinatorName ?? "",
    coordinatorRole: data.coordinatorRole ?? "Координатор свадьбы",
    coordinatorPhoto: data.coordinatorPhoto,
    coordinatorPhone: data.coordinatorPhone ?? "",
    photoMask: z.enum(photoMaskCodes).safeParse(data.photoMask).data ?? "RECTANGLE",
    language: guestLanguage(site.defaultLanguage, "RU"),
  });
  return {
    invitation, draftVersion: data.updatedAt.toISOString(),
    teamVenue: { name: data.venueName ?? "", address: data.venueAddress ?? "" },
  };
}

export async function readPreviewInvitation(siteId: string) {
  const projection = await draftProjection(prisma, siteId);
  return projection ? { ...projection.invitation, siteId: "quiz-draft" } : null;
}

export async function readPublishedInvitation(site: PublicSite) {
  if (site.status !== "PUBLISHED") return null;
  if (site.publishedSnapshot !== null) return publishedView(site.publishedSnapshot);
  // Only sites published before the migration can have no snapshot. Read-only
  // fallback until the first draft save, which freezes this legacy publication.
  return (await draftProjection(prisma, site.id, true))?.invitation ?? null;
}

function coverDetails(invitation: WeddingBuilderData) {
  return { theme: invitation.currentTheme, edition: invitation.photoComposer?.edition, hasPhoto: hasCoverPhoto(invitation) };
}
type Cover = ReturnType<typeof coverDetails>;

function withPublishedPhotoStudio(invitation: WeddingBuilderData) {
  const composed = withPublishedPhotoChapters(invitation);
  const { currentTheme, designPolicy, photoComposer } = composed;
  if (!isUniversalDesign(currentTheme, designPolicy) || !photoComposer || photoComposer.caption === "PLAIN") {
    return composed;
  }
  // Old snapshots are immutable. Drop the plate only in the proposed new
  // publication, while keeping the legacy value dormant in the owner's draft.
  return { ...composed, photoComposer: { ...photoComposer, caption: "PLAIN" as const } };
}

async function makeSnapshot(db: Database, siteId: string, operation: "publish" | "preserve" = "preserve") {
  const data = await draftProjection(db, siteId);
  if (!data) return null;
  // Never send the containing document to the guest: the team view is a separate
  // audience, and it has a separate revocable URL.
  const crew = await db.crewTiming.findMany({
    where: { weddingSiteId: siteId }, orderBy: { sortOrder: "asc" },
    select: { id: true, time: true, description: true, contactPerson: true },
  });
  const invitation = operation === "publish" ? withPublishedPhotoStudio(data.invitation) : data.invitation;
  const doc = { version: 1, invitation, crew, teamVenue: data.teamVenue };
  return {
    draftVersion: data.draftVersion,
    ...coverDetails(data.invitation),
    snapshot: JSON.parse(JSON.stringify(doc)) as Prisma.InputJsonValue,
  };
}

export async function preserveLegacyPublication(siteId: string) {
  const legacy = { id: siteId, status: "PUBLISHED" as const, publishedSnapshot: { equals: Prisma.DbNull } };
  const existing = await prisma.weddingSite.findFirst({ where: legacy, select: { id: true } });
  if (!existing) return;
  await prisma.$transaction(async (tx) => {
    const frozen = await makeSnapshot(tx, siteId);
    if (!frozen) throw new Error("Не удалось сохранить опубликованную версию.");
    // Explicit publication always wins over a concurrent legacy backfill.
    await tx.weddingSite.updateMany({ where: legacy, data: { publishedSnapshot: frozen.snapshot } });
  });
}

// Archiving should not retain an entire copy of private media, but it must
// preserve the last *published* design. An unpublished draft never earns the
// legacy exemption by being marked ARCHIVED or DRAFT.
function previousDesign(current: Pick<PublicSite, "status" | "publishedSnapshot">, last: Cover | null) {
  const snapshot = current.publishedSnapshot;
  if (current.status !== "PUBLISHED" && snapshot && typeof snapshot === "object" && !Array.isArray(snapshot)
    && snapshot.version === 1 && typeof snapshot.previousPublishedTheme === "string") {
    return { theme: snapshot.previousPublishedTheme, photoFreeLegacy: snapshot.previousPhotoFreeLegacy === true };
  }
  return last ? {
    theme: last.theme,
    photoFreeLegacy: requiresCoverPhoto(last.theme,last.edition) && !last.hasPhoto,
  } : null;
}

// Keep existing links editable. Never accept access flags from a draft or a client.
async function premiumLocked(tx: Database, siteId: string, candidate: Cover, previous: ReturnType<typeof previousDesign>) {
  if (process.env.VOWLY_PREMIUM_MODE !== "preview" || candidate.theme === "EDITORIAL" ||
      previous?.theme === candidate.theme || !releaseFor(candidate.theme)?.premium) return false;
  const paid = await tx.order.findFirst({
    where: {
      weddingSiteId: siteId, status: "PAID", paidAt: { not: null }, amountKopecks: { gt: 0 },
      providerPaymentId: { not: null }, features: '["PREMIUM_INVITATION_V1"]',
    },
    select: { id: true },
  });
  return !paid;
}

function needsCover(candidate: Cover, previous: ReturnType<typeof previousDesign>) {
  const grandfathered = previous?.photoFreeLegacy && previous.theme === candidate.theme;
  return requiresCoverPhoto(candidate.theme,candidate.edition) && !candidate.hasPhoto && !grandfathered;
}

// Compare the allowlisted guest fields *before and after* a content write,
// never the PATCH payload: a PIN or crew edit sends most of the form too.
export async function savedGuestView(tx: Database, siteId: string) {
  const draft = await draftProjection(tx, siteId);
  if (!draft) throw new Error("Не удалось подготовить приглашение для гостей.");
  return withPublishedPhotoStudio(draft.invitation);
}

// Run only in the owner's content transaction, after its version check, site
// row lock and module writes. A concurrent unpublish must never be undone.
export async function syncLiveInvitation(tx: Database, site: PublicSite, before: WeddingBuilderData | null) {
  const snapshot = site.publishedSnapshot;
  if (site.status !== "PUBLISHED" || !snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return;
  const live = publishedView(snapshot);
  if (!live) return; // A corrupt/future publication requires explicit recovery.

  const invitation = await savedGuestView(tx, site.id);
  // A pre-existing, unsent version must not go live on private-only saves.
  if (isDeepStrictEqual(before, invitation) || isDeepStrictEqual(live, invitation)) return;
  // Keep the last complete page while a required cover is being replaced.
  // The next complete save automatically includes any intervening edits.
  const candidate = coverDetails(invitation);
  const previous = previousDesign(site, coverDetails(live));
  if (needsCover(candidate, previous) || await premiumLocked(tx, site.id, candidate, previous)) return;

  // Only replace the guest projection. Do not copy new private team notes
  // to old crew links or change the publication date, slug, PIN or team key.
  await tx.weddingSite.update({
    where: { id: site.id, status: "PUBLISHED" },
    data: { publishedSnapshot: JSON.parse(JSON.stringify({ ...snapshot, invitation })) as Prisma.InputJsonValue },
    select: { id: true },
  });
}

// The status, guest projection and version must all describe the same revision,
// even if autosave or another tab publishes while this read is in progress.
export async function readPublicationState(siteId: string, actor: { id: string; role: string }) {
  return prisma.$transaction(async tx => {
    const current = await tx.weddingSite.findUnique({
      where: { id: siteId, ...(actor.role === "ADMIN" ? {} : { userId: actor.id }) },
      select: { status: true, slug: true, publishedAt: true, publishedSnapshot: true },
    });
    if (!current) return null;
    const published = current.status === "PUBLISHED";
    const legacy = published && current.publishedSnapshot === null;
    // The guest route only uses the current draft for pre-snapshot SQL NULL rows.
    // Never call preserveLegacyPublication or makeSnapshot from this read endpoint.
    const draft = await draftProjection(tx, siteId, legacy);
    if (!draft) return null;
    const live = legacy ? draft.invitation : publishedView(current.publishedSnapshot);
    // An older live invitation stays clean until the couple actually changes it.
    // Once upgraded, an implicit draft default and a published default are equivalent.
    const candidate = live?.photoComposer?.chapterIcons ? withPublishedPhotoStudio(draft.invitation) : draft.invitation;
    const previous = previousDesign(current, live && coverDetails(live));
    const { slug } = current;
    return {
      status: current.status,
      // The public route uses the current slug immediately. JSONB can reorder
      // object keys, so compare the projections structurally, not as strings.
      hasUnpublishedChanges: published && (!live || !isDeepStrictEqual({ ...live, slug }, candidate)),
      publishedAt: published ? current.publishedAt?.toISOString() ?? null : null,
      draftVersion: draft.draftVersion,
      publicPath: published && live ? `/wedding/${encodeURIComponent(slug)}` : null,
      coverRequired: needsCover(coverDetails(draft.invitation), previous),
      ...(await premiumLocked(tx, siteId, coverDetails(draft.invitation), previous) ? { premiumLocked: true } : {}),
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

export async function changePublication(
  siteId: string,
  actor: { id: string; role: string },
  status: "PUBLISHED" | "ARCHIVED" | "DRAFT",
  expectedVersion?: string,
) {
  const where = { id: siteId, ...(actor.role === "ADMIN" ? {} : { userId: actor.id }) };
  return prisma.$transaction(async (tx) => {
    const current = await tx.weddingSite.findUnique({
      where, select: { status: true, crewShareKey: true, publishedSnapshot: true },
    });
    if (!current) return { error: "NOT_FOUND" } as const;

    const publishing = status === "PUBLISHED";
    const frozen = publishing ? await makeSnapshot(tx, siteId, "publish") : null;
    if (publishing && !frozen) return { error: "NOT_FOUND" } as const;
    if (frozen && expectedVersion && expectedVersion !== frozen.draftVersion) {
      return { error: "CONFLICT" } as const;
    }
    // A pre-snapshot live row is itself the published version. Draft writes
    // freeze it before editing; capture its photo status even on direct archive.
    const legacy = current.status === "PUBLISHED" && current.publishedSnapshot === null
      ? frozen ?? await makeSnapshot(tx, siteId) : null;
    const last = publishedView(current.publishedSnapshot);
    const previous = previousDesign(current, legacy ?? (last && coverDetails(last)));
    if (frozen && await premiumLocked(tx, siteId, frozen, previous)) {
      return { error: "PREMIUM_REQUIRED" } as const;
    }
    if (frozen && needsCover(frozen, previous)) {
      return { error: "PHOTO_REQUIRED" } as const;
    }
    const site = await tx.weddingSite.update({
      where,
      data: {
        status, publishedAt: publishing ? new Date() : null,
        publishedSnapshot: frozen?.snapshot ?? (previous ? {
          version: 1,
          previousPublishedTheme: previous.theme,
          previousPhotoFreeLegacy: previous.photoFreeLegacy,
        } : Prisma.DbNull),
        crewShareKey: publishing
          ? (current.status === "PUBLISHED" && current.crewShareKey) || randomBytes(32).toString("base64url")
          : null,
      },
      select: { id: true, slug: true, status: true, publishedAt: true },
    });
    return { site, opened: publishing && current.status !== "PUBLISHED" } as const;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
