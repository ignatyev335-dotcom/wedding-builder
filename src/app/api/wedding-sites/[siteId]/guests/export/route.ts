import { NextResponse } from "next/server";

import { parseCustomQuestions } from "@/features/constructor/lib/site-extras";
import { csvRows } from "@/features/guests/guest-tools";
import { toGuestResponse } from "@/features/guests/server/guest-response";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;
  const user = await getCurrentUser();
  if (!user || !(await isSiteOwnerOrAdmin(user, siteId))) {
    return NextResponse.json({ error: "Недостаточно прав." }, { status: 403, headers: privateHeaders });
  }
  const site = await prisma.weddingSite.findUnique({
    where: { id: siteId },
    select: {
      slug: true,
      guests: { orderBy: { createdAt: "desc" } },
      data: { select: { customQuestions: true } },
    },
  });
  if (!site) {
    return NextResponse.json({ error: "Проект не найден." }, { status: 404, headers: privateHeaders });
  }

  const csv = csvRows(
    site.guests.map((guest) => toGuestResponse(guest, site.slug)),
    parseCustomQuestions(site.data?.customQuestions),
  );
  return new NextResponse("\uFEFF" + csv, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="vowly-' + site.slug + '-guests.csv"',
    },
  });
}
