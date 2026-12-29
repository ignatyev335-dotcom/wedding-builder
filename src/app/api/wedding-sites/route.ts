import { publishedCatalogue } from "@/features/admin/server/template-layout";
import { isCanvas, editionForSlug } from "@/invitations/registry";
import { randomInt } from "node:crypto";

import { ModuleType, Prisma } from "@prisma/client";
import { after, NextResponse } from "next/server";
import { sendAdminAlert } from "@/features/notifications/server/admin-telegram";

import { defaultCoordinatorText } from "@/entities/wedding/coordinator";
import { initialOrder } from "@/invitations/presets";
import { tieredDesignPolicy } from "@/entities/wedding/model";
import { journalDate, newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { quizSchema } from "@/features/onboarding/model/quiz-schema";
import { sendWeddingWelcomeEmail } from "@/features/notifications/server/send-wedding-welcome-email";
import { defaultInvitationText } from "@/entities/wedding/invitation-defaults";
import { getCurrentUser, setSessionCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

import { creationRetryAfter } from "./creation-limit";

const baseModules: ModuleType[] = [
  ModuleType.HERO,
  ModuleType.RSVP,
  ModuleType.DRESS_CODE,
  ModuleType.TIMELINE,
  ModuleType.MAP,
  ModuleType.COUNTDOWN,
];

function slugPart(value: string) {
  const transliteration: Record<string, string> = {
    "а": "a", "б": "b", "в": "v", "г": "g",
    "д": "d", "е": "e", "ё": "e", "ж": "zh",
    "з": "z", "и": "i", "й": "y", "к": "k",
    "л": "l", "м": "m", "н": "n", "о": "o",
    "п": "p", "р": "r", "с": "s", "т": "t",
    "у": "u", "ф": "f", "х": "h", "ц": "c",
    "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "",
    "ы": "y", "ь": "", "э": "e", "ю": "yu",
    "я": "ya",
  };

  return value
    .toLowerCase()
    .split("")
    .map((character) => transliteration[character] ?? character)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site"
      || !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Неверный формат запроса." }, { status: 400 });
    }
    const parsed = quizSchema.safeParse(await request.json().catch(() => null));

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные данные." },
        { status: 400 },
      );
    }

    if (!selectableEditorialThemes.some(({ code }) => code === parsed.data.theme)
      || (editionForSlug(parsed.data.templateStyle) !== "DUET" && !isCanvas(parsed.data.templateStyle) &&
        !selectableEditorialThemes.some(theme => theme.slug === parsed.data.templateStyle && theme.code === parsed.data.theme))) {
      return NextResponse.json({ error: "Выберите дизайн из текущего каталога." }, { status: 400 });
    }

    const user = await getCurrentUser();
    const guest = !user || user.provider === "ANONYMOUS";
    if (guest) {
      if (process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET) {
        return NextResponse.json({ error: "Не удалось открыть защищённый сеанс." }, { status: 503 });
      }
      const retryAfter = creationRetryAfter(request, user?.id);
      if (retryAfter) {
        return NextResponse.json({ error: "Слишком много новых приглашений. Подождите минуту и попробуйте ещё раз." }, {
          status: 429, headers: { "Retry-After": String(retryAfter) },
        });
      }
    }
    const data = parsed.data;
    const photoStudio = data.theme === "EDITORIAL";
    const edition = editionForSlug(data.templateStyle);
    const nameSlug = `${slugPart(data.partnerOneName)}-${slugPart(data.partnerTwoName)}`
      .replace(/^-+|-+$/g, "");
    const baseSlug = nameSlug || "wedding";
    const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
    const selectedModules = Array.from(
      new Set([
        ...baseModules,
        ...data.modules,
        ...(data.needsTransfer ? [ModuleType.TRANSFER] : []),
      ]),
    ) as ModuleType[];
    const selectedTemplate = data.invitationTemplateId
      ? await prisma.invitationTemplate.findFirst({
          where: { id: data.invitationTemplateId, isActive: true },
          select: { content: true },
        })
      : null;
    const welcomeText =
      selectedTemplate?.content
        ?.replaceAll("{names}", `${data.partnerOneName} и ${data.partnerTwoName}`)
        .replaceAll("{partnerOne}", data.partnerOneName)
        .replaceAll("{partnerTwo}", data.partnerTwoName) ??
      defaultInvitationText;
    // Pin at creation, including projects that later switch to this design in the studio.
    const catalogue = photoStudio ? await publishedCatalogue() : {};
    if(isCanvas(edition) && !catalogue[edition]?.layout) return NextResponse.json({error:"Дизайн не опубликован."},{status:400});
    const templateLayout = catalogue["eshche-kadr"]?.layout;
    const templateLayouts = Object.fromEntries(Object.entries(catalogue)
      .filter(([slug,entry])=>slug!=="eshche-kadr" && entry.layout && (isCanvas(slug) || Object.keys(entry.layout).length))
      .map(([slug,entry])=>[editionForSlug(slug),entry.layout]));
    const site = await prisma.weddingSite.create({
      data: {
        // One nested write: a failed project creation cannot leave an orphan guest.
        user: user ? { connect: { id: user.id } } : { create: { provider: "ANONYMOUS" } },
        slug,
        theme: data.theme,
        templateStyle: data.templateStyle,
        musicTrack: data.musicTrackId ? { connect: { id: data.musicTrackId } } : undefined,
        designTheme: data.designThemeId ? { connect: { id: data.designThemeId } } : undefined,
        audioUrl: data.audioUrl || null,
        pinCode: data.privateWedding ? String(randomInt(1000, 10000)) : null,
        rsvpEnabled: true,
        personalLinks: data.personalLinks,
        defaultLanguage: "RU",
        data: {
          create: {
            partnerOneName: data.partnerOneName.trim(),
            partnerTwoName: data.partnerTwoName.trim(),
            weddingDate: new Date(`${data.weddingDate}T12:00:00.000Z`),
            ceremonyTime: data.ceremonyTime,
            welcomeText,
            dressCodeText: data.strictDressCode
              ? "Мы будем рады, если вы поддержите стиль свадьбы в спокойных и элегантных оттенках. Палитру можно уточнить в конструкторе."
              : null,
            timeline: JSON.stringify([
              { id: "ceremony", time: data.ceremonyTime, title: "Церемония" },
            ]),
            colorPalette: JSON.stringify([
              "#E9E1D4",
              "#CDBBA7",
              "#9D8F7D",
              "#62675C",
              "#F7F3EA",
            ]),
            customContent: JSON.stringify({
              templateLayout, ...(Object.keys(templateLayouts).length && {templateLayouts}),
              designPolicy: tieredDesignPolicy,
              russianEdition: "BOOK",
              minimalEdition: "ALBUM",
              photoComposer: photoStudio ? {
                ...newPhotoStudioComposer,
                edition: edition === "DUET" ? "MINIMAL" : edition,
                ...(edition === "FLASH" && { flashEdition: "LAB" }),
                ...(edition === "SEA" && { seaEdition: "PIER" }),
              } : undefined,
              invitationText: welcomeText,
              ...(photoStudio && { blockOrder: initialOrder(edition) }),
              hiddenBlocks: ["COORDINATOR"],
              coordinatorText: defaultCoordinatorText,
              transferDescription: "",
              transferTime: "",
              transferMeetingPoint: "",
              ...(photoStudio ? journalDate : { timerStyle: "AUTO" as const }),
              quizFeatures: {
                privateWedding: data.privateWedding,
                multilingualInvitation: data.multilingualInvitation,
                postWeddingAutoEnabled: data.postWeddingAutoEnabled,
                personalLinks: data.personalLinks,
              },
              postWeddingAutoEnabled: data.postWeddingAutoEnabled,
            }),
          },
        },
        modules: {
          create: selectedModules.map((type, index) => ({
            type,
            sortOrder: index,
            isEnabled: true,
          })),
        },
      },
      select: { id: true, slug: true, userId: true },
    });

    after(async () => { await sendAdminAlert("draft").catch(() => undefined); });

    if (user?.email && !guest) {
      // Only a verified address gets notifications; signup never treats a typed address as verified.
      const owner = await prisma.user.findUnique({
        where: { id: user.id }, select: { emailVerified: true },
      }).catch(() => null);
      if (owner?.emailVerified) {
        const origin = new URL(process.env.AUTH_URL ?? request.url).origin;
        await sendWeddingWelcomeEmail({
          email: user.email,
          partnerOneName: data.partnerOneName,
          partnerTwoName: data.partnerTwoName,
          siteUrl: `${origin}/builder/${site.id}`,
          accountUrl: `${origin}/dashboard`,
        }).catch((error) => console.error("Failed to send welcome email", error));
      }
    }
    const response = NextResponse.json({ id: site.id, slug: site.slug }, {
      status: 201, headers: { "Cache-Control": "private, no-store" },
    });
    if (guest) setSessionCookie(response, site.userId);
    return response;
  } catch (error) {
    console.error("Failed to create wedding site", error);

    const message = (() => {
      if (error instanceof Prisma.PrismaClientInitializationError) {
        return "База PostgreSQL временно недоступна. Проверьте переменные подключения.";
      }

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        return "Не удалось сохранить проект в базе данных.";
      }

      return "Сервис временно недоступен.";
    })();

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
