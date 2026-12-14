import { notFound, redirect } from "next/navigation";

import { getWeddingBuilderData } from "@/features/constructor/server/get-wedding-builder-data";
import { studioDestination, studioTab, type TabParam } from "@/features/studio/sections";
import { getProductVisualConfig } from "@/features/platform-visual/config";
import { studioCopy } from "@/features/studio/studio-copy";
import { WeddingStudio } from "@/features/studio/wedding-studio";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";

export const metadata = {
  title: "Редактор приглашения · Vowly",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ tab?: TabParam; section?: TabParam }>;
};

export default async function BuilderPage({ params, searchParams }: Props) {
  const [{ siteId }, { tab, section }, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  if (!user) redirect("/login?next=" + encodeURIComponent(studioDestination(siteId, tab, section)));
  if (!(await isSiteOwnerOrAdmin(user, siteId))) notFound();

  // Keep the API loader as the single source of truth for draft revisions and
  // check ownership before reading private RSVP or team data.
  const [data, visual] = await Promise.all([getWeddingBuilderData(siteId), getProductVisualConfig().catch(() => null)]);
  if (!data) notFound();

  return <WeddingStudio key={siteId} initialData={data} initialTab={studioTab(tab)} initialRsvp={studioTab(tab) === "guests" && section === "rsvp"} copy={studioCopy(visual?.constructor)} />;
}
