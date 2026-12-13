import { NextResponse } from "next/server";
import { z } from "zod";

import {
  createWeddingAccessToken,
  weddingAccessLifetimeSeconds,
  weddingAccessCookieName,
} from "@/features/wedding/server/private-access";
import { prisma } from "@/lib/prisma";

const pinSchema = z.object({
  pin: z.string().regex(/^(?:\d{4}|\d{6})$/),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const parsed = pinSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Введите PIN из приглашения." }, { status: 400 });
  }

  const site = await prisma.weddingSite.findUnique({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, pinCode: true },
  });

  if (!site?.pinCode || site.pinCode !== parsed.data.pin) {
    return NextResponse.json({ error: "Неверный PIN-код." }, { status: 401 });
  }

  const response = NextResponse.json({ unlocked: true }, { headers: { "Cache-Control": "private, no-store" } });
  response.cookies.set(
    weddingAccessCookieName(site.id),
    createWeddingAccessToken(site.id, site.pinCode),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: weddingAccessLifetimeSeconds,
      path: "/",
    },
  );

  return response;
}
