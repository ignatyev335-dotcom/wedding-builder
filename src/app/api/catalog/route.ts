import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

const legacyIds = [
  "vowly-original-letter", "vowly-original-film", "vowly-original-garden",
  "vowly-folk-honey", "vowly-folk-silver", "vowly-folk-thread",
];

function activeTracks(scope: "music" | "legacy" | "catalog") {
  return prisma.audioTrack.findMany({
    where: {
      isActive: true,
      ...(scope === "music" && { id: { notIn: legacyIds } }),
      ...(scope === "catalog" && { NOT: { id: { startsWith: "vowly-suite-" } } }),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, title: true, artist: true, fileUrl: true },
  });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.get("scope") === "music") {
    const tracks = await activeTracks(params.get("legacy") === "1" ? "legacy" : "music");
    return NextResponse.json({ tracks });
  }

  // Keep the original catalog for older clients without adding the new suite to every response.
  const [tracks, templates, designThemes, customFonts] = await Promise.all([
    activeTracks("catalog"),
    prisma.invitationTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        category: true,
        content: true,
      },
    }),
    prisma.designTheme.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        backgroundColor: true,
        primaryColor: true,
        textColor: true,
        gradientCss: true,
        fontFamily: true,
        customFont: {
          select: {
            id: true,
            name: true,
            family: true,
            fileUrl: true,
            format: true,
          },
        },
      },
    }),
    prisma.customFont.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        family: true,
        fileUrl: true,
        format: true,
      },
    }),
  ]);

  return NextResponse.json({ tracks, templates, designThemes, customFonts });
}
