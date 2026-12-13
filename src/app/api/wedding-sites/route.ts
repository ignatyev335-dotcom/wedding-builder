import { randomInt } from "node:crypto";

import { ModuleType, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import { quizSchema } from "@/features/onboarding/model/quiz-schema";
import { sendWeddingWelcomeEmail } from "@/features/notifications/server/send-wedding-welcome-email";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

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
    const user = await getCurrentUser();
    if (!user || user.provider === "ANONYMOUS") {
      return NextResponse.json({ error: "Войдите, чтобы создать приглашение." }, { status: 401 });
    }
    const parsed = quizSchema.safeParse(await request.json().catch(() => null));

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные данные." },
        { status: 400 },
      );
    }

    const data = parsed.data;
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
      "Мы хотим разделить этот день с самыми близкими. Будем рады видеть вас на нашей свадьбе!";
    const site = await prisma.weddingSite.create({
      data: {
        userId: user.id,
        slug,
        theme: data.theme,
        templateStyle: data.templateStyle,
        musicTrackId: data.musicTrackId || null,
        designThemeId: data.designThemeId || null,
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
              { id: "arrival", time: "16:00", title: "Сбор гостей" },
              { id: "ceremony", time: data.ceremonyTime, title: "Церемония" },
              { id: "dinner", time: "18:00", title: "Ужин и танцы" },
            ]),
            transfer: data.needsTransfer
              ? JSON.stringify({
                  description: "Мы подготовим информацию о трансфере чуть позже.",
                  time: "",
                  meetingPoint: "",
                })
              : null,
            colorPalette: JSON.stringify([
              "#E9E1D4",
              "#CDBBA7",
              "#9D8F7D",
              "#62675C",
              "#F7F3EA",
            ]),
            customContent: JSON.stringify({
              invitationText: welcomeText,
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
      select: { id: true, slug: true },
    });

    if (user.email) {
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
    return NextResponse.json(site, { status: 201 });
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
