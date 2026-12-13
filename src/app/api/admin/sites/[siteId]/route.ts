import { NextResponse } from "next/server";
import { z } from "zod";

import { changePublication } from "@/features/wedding/server/publication";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({ active: z.boolean() });

async function requireAdmin() {
  return getCurrentAdmin();
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный статус." }, { status: 400 });
  }
  const { siteId } = await params;
  const result = await changePublication(siteId, admin, parsed.data.active ? "DRAFT" : "ARCHIVED");
  if (!result.site) return NextResponse.json({ error: "Проект не найден." }, { status: 404 });
  return NextResponse.json({ id: result.site.id, status: result.site.status });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403 });
  }
  const { siteId } = await params;
  await prisma.weddingSite.delete({ where: { id: siteId } });
  return NextResponse.json({ ok: true });
}
