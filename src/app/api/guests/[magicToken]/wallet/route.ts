import { NextResponse } from "next/server";

import { readGuestAccess } from "@/app/api/guests/_lib/access";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ magicToken: string }> },
) {
  const signerUrl = process.env.APPLE_WALLET_SIGNER_URL;
  if (!signerUrl) {
    return NextResponse.json(
      {
        error:
          "Apple Wallet станет доступен после подключения Pass Type ID и сертификата подписи.",
      },
      { status: 503 },
    );
  }

  const { magicToken } = await params;
  const access = await readGuestAccess(magicToken);
  if (!access) {
    return NextResponse.json({ error: "Приглашение не найдено." }, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const { guest, site, invitation: data } = access;

  const origin = new URL(request.url).origin;
  const invitationUrl = `${origin}/wedding/${encodeURIComponent(site.slug)}`;
  const signerResponse = await fetch(signerUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.APPLE_WALLET_SIGNER_TOKEN
        ? { Authorization: `Bearer ${process.env.APPLE_WALLET_SIGNER_TOKEN}` }
        : {}),
    },
    body: JSON.stringify({
      serialNumber: guest.id,
      description: "Приглашение на свадьбу",
      guestName: guest.name,
      coupleNames: `${data.partnerOneName} и ${data.partnerTwoName}`,
      weddingDate: new Date(`${data.weddingDate}T00:00:00Z`).toISOString(),
      ceremonyTime: data.ceremonyTime || "17:00",
      venue: [data.venueName, data.venueAddress].filter(Boolean).join(", "),
      dressCode: data.colorPalette.join(", "),
      qrCode: invitationUrl,
    }),
    cache: "no-store",
  });

  if (!signerResponse.ok) {
    return NextResponse.json(
      { error: "Не удалось подписать билет Apple Wallet." },
      { status: 502 },
    );
  }

  return new NextResponse(await signerResponse.arrayBuffer(), {
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": 'attachment; filename="wedding-invitation.pkpass"',
      "Cache-Control": "private, no-store",
    },
  });
}
