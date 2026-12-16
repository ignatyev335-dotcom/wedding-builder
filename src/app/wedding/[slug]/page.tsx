import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { afterWedding } from "@/features/constructor/ui/theme/invitation-time";
import {
  hasValidWeddingAccess, weddingAccessCookieName,
} from "@/features/wedding/server/private-access";
import {
  readPreviewInvitation, readPublishedInvitation,
} from "@/features/wedding/server/publication";
import { guestLanguage, publicationMode } from "@/features/wedding/server/publication-policy";
import { PrivateWeddingGate } from "@/features/wedding/ui/private-wedding-gate";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false, noarchive: true },
};

type Query = { guest?: string | string[]; preview?: string | string[]; editorPreview?: string | string[] };

async function canPreview(ownerId: string) {
  if (await getCurrentAdmin()) return true;
  const user = await getCurrentUser();
  return user?.role === "ADMIN" || user?.id === ownerId;
}

export default async function WeddingPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const preview = query.preview === "1" || query.editorPreview !== undefined;
  const site = await prisma.weddingSite.findUnique({
    where: { slug },
    select: {
      id: true, userId: true, status: true, pinCode: true, theme: true,
      publishedAt: true, publishedSnapshot: true,
    },
  });
  if (!site) notFound();
  const mode = publicationMode(site.status, preview, preview && await canPreview(site.userId));
  if (mode === "deny") notFound();

  // A preview never resolves a guest identity and cannot write a real response.
  if (mode === "preview") {
    const draft = await readPreviewInvitation(site.id);
    if (!draft) notFound();
    return <PublicInvitation key={slug} initialData={draft} personalizedGuest={null} />;
  }

  if (site.pinCode) {
    const access = (await cookies()).get(weddingAccessCookieName(site.id))?.value;
    if (!hasValidWeddingAccess(site.id, site.pinCode, access)) {
      return <PrivateWeddingGate slug={slug} theme={site.theme} pinLength={site.pinCode.length === 6 ? 6 : 4} />;
    }
  }

  const invitation = await readPublishedInvitation(site);
  if (!invitation) notFound();

  const token = query.guest;
  if (token !== undefined && (typeof token !== "string" || !token.trim())) notFound();
  const guest = token
    ? await prisma.guest.findFirst({
        where: { magicToken: token, siteId: site.id },
        select: {
          id: true, name: true, status: true, isCouple: true, partnerName: true,
          magicToken: true, inviteLanguage: true,
        },
      })
    : null;
  if (token && !guest) notFound();

  // Personal URLs and RSVP fields must not be sent to a third-party session recorder.
  return (
    <PublicInvitation
      key={[slug, site.publishedAt?.getTime(), guest?.id].join(":")}
      walletAvailable={invitation.currentTheme === "VILLA_TOSCANA" && Boolean(process.env.APPLE_WALLET_SIGNER_URL)}
      initialData={{
        ...invitation, slug, language: guestLanguage(guest?.inviteLanguage, invitation.language),
        ...(invitation.currentTheme === "VILLA_TOSCANA" && invitation.postWeddingAutoEnabled
          ? {postWeddingMode: afterWedding(invitation.weddingDate)} : {}),
      }}
      personalizedGuest={guest ? {
        id: guest.id, name: guest.name, status: guest.status,
        isCouple: guest.isCouple, partnerName: guest.partnerName ?? "", magicToken: guest.magicToken,
      } : null}
    />
  );
}
