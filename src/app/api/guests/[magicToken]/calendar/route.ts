import { NextResponse } from "next/server";

import {
  buildGoogleCalendarUrl,
  buildWeddingIcs,
} from "@/features/calendar/server/wedding-calendar";
import { readGuestAccess } from "@/app/api/guests/_lib/access";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ magicToken: string }> },
) {
  const { magicToken } = await params;
  const access = await readGuestAccess(magicToken);
  if (!access) {
    return NextResponse.json({ error: "Приглашение не найдено." }, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const { site, invitation: data } = access;

  const origin = new URL(request.url).origin;
  const invitationUrl = `${origin}/wedding/${encodeURIComponent(site.slug)}`;
  const event = {
    siteId: site.id,
    title: `Свадьба ${data.partnerOneName} и ${data.partnerTwoName}`,
    date: new Date(`${data.weddingDate}T00:00:00Z`),
    time: data.ceremonyTime || "17:00",
    address: [data.venueName, data.venueAddress].filter(Boolean).join(", "),
    url: invitationUrl,
  };

  if (new URL(request.url).searchParams.get("provider") === "google") {
    return NextResponse.redirect(buildGoogleCalendarUrl(event), { headers: { "Cache-Control": "private, no-store" } });
  }

  return new NextResponse(buildWeddingIcs(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wedding.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
