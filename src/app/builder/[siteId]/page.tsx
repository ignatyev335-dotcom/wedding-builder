import { installMetadata } from "@/features/studio/install";
import { InstallTip } from "@/features/studio/install-tip";
import { notFound, redirect } from "next/navigation";

import { getWeddingBuilderData } from "@/features/constructor/server/get-wedding-builder-data";
import { studioDesignSection, studioDestination, studioGuestSection, studioTab, type TabParam } from "@/features/studio/sections";
import { getProductVisualConfig } from "@/features/platform-visual/config";
import { studioCopy } from "@/features/studio/studio-copy";
import { StudioCollection } from "@/features/studio/collection-context";
import { isCanvas } from "@/invitations/registry";
import { collectionCovers } from "@/features/onboarding/lib/demo-content";
import { publishedCatalogue } from "@/features/admin/server/template-layout";
import { WeddingStudio } from "@/features/studio/wedding-studio";
import { getCurrentUser, isSiteOwnerOrAdmin } from "@/lib/auth/session";
import { activeBot } from "@/features/notifications/server/telegram-bot";
import { readPublicationState } from "@/features/wedding/server/publication";

export const viewport = { viewportFit: "cover" };
export const metadata = {
  ...installMetadata,
  title: "Редактор приглашения · Пара зовёт",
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
  const page = studioTab(tab);
  if (page === "crew") redirect(studioDestination(siteId, page));

  // Keep the API loader as the single source of truth for draft revisions and
  // check ownership before reading private RSVP or team data.
  // Give the publication panel its first complete view on slow connections.
  // Read only the owner-scoped summary, never the underlying guest snapshot.
  const [data, visual, publication, telegramBot, catalogue] = await Promise.all([
    getWeddingBuilderData(siteId),
    getProductVisualConfig().catch(() => null),
    readPublicationState(siteId, user).catch(() => null),
    activeBot().catch(() => null),
    publishedCatalogue().catch(()=>({})),
  ]);
  if (!data) notFound();
  // Older drafts can try newly released canvases; pin one only when it is selected.
  for(const [key,item] of Object.entries(catalogue)) {
    if(isCanvas(key) && item.layout && !data.templateLayouts?.[key])
      data.templateLayouts={...data.templateLayouts,[key]:item.layout};
  }

  return <>
    <InstallTip anonymous={user.provider === "ANONYMOUS"} />
    <StudioCollection covers={collectionCovers(catalogue)}>
    <WeddingStudio key={siteId} anonymous={user.provider === "ANONYMOUS"} initialData={data} initialTab={page}
      initialDesign={studioDesignSection(section,page)}
      initialGuestSection={page === "guests" ? studioGuestSection(section) : undefined}
      initialGallery={page === "media" && section === "gallery"}
      copy={studioCopy(visual?.constructor)} initialPublication={publication} telegramBot={telegramBot ?? ""} />
    </StudioCollection>
  </>;
}
