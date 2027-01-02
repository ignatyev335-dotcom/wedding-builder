import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { afterWedding } from "@/features/constructor/ui/theme/invitation-time";
import { isCatalogueEdition } from "@/invitations/registry";
import { supportsGuestLetters } from "@/invitations/presets";
import { readPersonalLetter } from "@/features/guests/server/personal-letter";
import { cardMetadata, weddingCard } from "@/features/wedding/server/og/card";
import {
  hasValidWeddingAccess, weddingAccessCookieName,
} from "@/features/wedding/server/private-access";
import {
  readPreviewInvitation, readPublishedInvitation,
} from "@/features/wedding/server/publication";
import { publicationMode } from "@/features/wedding/server/publication-policy";
import { PrivateWeddingGate } from "@/features/wedding/ui/private-wedding-gate";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const privacy: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false, noarchive: true },
};

type Query = { guest?: string | string[]; preview?: string | string[] };
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };

// React shares these reads only within the current page render, never between guests.
const readSite = cache(async (slug: string) => prisma.weddingSite.findUnique({
  where: { slug },
  select: {
    id: true, slug: true, userId: true, status: true, pinCode: true, theme: true,
    createdAt: true, publishedAt: true, publishedSnapshot: true,
  },
}));
const readLive = cache(readPublishedInvitation);
const readGuest = cache(async (siteId: string, token: Query["guest"], withLetter: boolean) => {
  // null is the common link; undefined rejects a supplied but invalid token.
  if (token === undefined) return null;
  if (typeof token !== "string" || !token.trim()) return undefined;
  return await prisma.guest.findFirst({
    where: { magicToken: token, siteId },
    select: {
      id: true, name: true, status: true, isCouple: true, partnerName: true, salutation: true,
      magicToken: true, message: withLetter,
    },
  }) ?? undefined;
});

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  if (query.preview !== undefined) return privacy;
  const site = await readSite((await params).slug);
  if (!site || site.status !== "PUBLISHED" || site.pinCode !== null || !site.publishedSnapshot) return privacy;
  const invitation = await readLive(site);
  if (!invitation || await readGuest(site.id, query.guest, false) === undefined) return privacy;
  const card = weddingCard(site, invitation);
  return card ? { ...privacy, ...cardMetadata(card) } : privacy;
}

async function canPreview(ownerId: string) {
  if (await getCurrentAdmin()) return true;
  const user = await getCurrentUser();
  return user?.role === "ADMIN" || user?.id === ownerId;
}

export default async function WeddingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const preview = query.preview === "1";
  const site = await readSite(slug);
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

  const invitation = await readLive(site);
  if (!invitation) notFound();

  // Only request the letter for an unlocked supported welcome, using the published
  // chapter flags and the same transition as the invitation itself.
  const switched = invitation.postWeddingAutoEnabled && afterWedding(invitation.weddingDate);
  const catalogue = invitation.currentTheme === "EDITORIAL" && isCatalogueEdition(invitation.photoComposer?.edition);
  const withLetter = invitation.currentTheme === "EDITORIAL" && supportsGuestLetters(invitation.photoComposer?.edition)
    && invitation.platformContent.greetingEnabled && !invitation.hiddenBlocks?.includes("WELCOME")
    && !invitation.postWeddingMode && !switched;
  const guest = await readGuest(site.id, query.guest, withLetter);
  if (guest === undefined) notFound();

  // Personal URLs and RSVP fields must not be sent to a third-party session recorder.
  return (
    <PublicInvitation
      key={[slug, site.publishedAt?.getTime(), guest?.id].join(":")}
      walletAvailable={invitation.currentTheme === "VILLA_TOSCANA" && Boolean(process.env.APPLE_WALLET_SIGNER_URL)}
      initialData={{
        ...invitation, slug, language: "RU",
        ...(invitation.currentTheme === "VILLA_TOSCANA" && invitation.postWeddingAutoEnabled
          ? {postWeddingMode: switched} : {}),
        ...(catalogue && switched ? {postWeddingMode: true} : {}),
      }}
      personalizedGuest={guest ? {
        id: guest.id, name: guest.name, status: guest.status, salutation: guest.salutation,
        ...(withLetter && { personalLetter: readPersonalLetter(guest.message) }),
        isCouple: guest.isCouple, partnerName: guest.partnerName ?? "", magicToken: guest.magicToken,
      } : null}
    />
  );
}
