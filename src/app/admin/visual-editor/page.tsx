import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import styles from "@/features/admin/ui/workspace.module.css";
import { notFound, redirect } from "next/navigation";

import {
  contentBlockCodes,
  optionalModules,
  tieredDesignPolicy,
  type BuilderModule,
  type CardStyleCode,
  type ContentBlockCode,
  type FontCode,
} from "@/entities/wedding/model";
import { VisualEditorClient } from "@/features/admin/ui/visual-editor-client";
import { designName } from "@/features/admin/lib/design-name";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { DirectoryReturn } from "@/features/admin/ui/directory-tools";
import { parseSiteExtras } from "@/features/constructor/lib/site-extras";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактор приглашений Пара зовёт", robots: { index: false, follow: false } };

type VisualEditorPageProps = {
  searchParams: Promise<{ siteId?: string | string[] }>;
};

export default async function VisualEditorPage({ searchParams }: VisualEditorPageProps) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "ADMIN") redirect("/admin");

  const { siteId } = await searchParams;
  if (siteId !== undefined && (typeof siteId !== "string" || !siteId.trim())) notFound();

  // The list is only a picker. An explicit link must resolve by primary key,
  // even when that project is no longer one of the most recently edited.
  const summary = {
    id: true, slug: true,
    user: { select: { email: true, name: true } },
    data: { select: { partnerOneName: true, partnerTwoName: true } },
  } as const;
  const sites = await prisma.weddingSite.findMany({
    where: { data: { isNot: null } },
    orderBy: { updatedAt: "desc" },
    select: summary,
    take: 100,
  });
  const targetId = siteId ?? sites[0]?.id;
  const selectedSite = targetId ? await prisma.$transaction(tx => tx.weddingSite.findUnique({
    where: { id: targetId },
    select: {
      ...summary, status: true, theme: true, designThemeId: true,
      modules: { select: { type: true, isEnabled: true } },
      data: { select: {
        ...summary.data.select, updatedAt: true, customContent: true,
        weddingDate: true, ceremonyTime: true, venueName: true, venueAddress: true,
        coordinatorName: true, coordinatorRole: true, coordinatorPhone: true,
      } },
    },
  }), { isolationLevel: "RepeatableRead" }) : null;

  if (!selectedSite?.data) {
    if (targetId) notFound();
    return (
      <AdminWorkspace active="editor">
        <WorkspaceHeading index="Приглашения / Редактор" title="Редактор приглашений"
          description="Редактируй черновик и смотри, как его увидят гости." />
        <section className={styles.paper}>
          <header><h2>Пока нет сайтов для редактирования</h2></header>
          <p className={styles.empty}>Когда появится первый проект, его можно будет выбрать здесь.</p>
          <Link className={styles.returnLink} href="/admin/dashboard?section=projects">К приглашениям</Link>
        </section>
      </AdminWorkspace>
    );
  }

  if (!sites.some(site => site.id === selectedSite.id)) sites.unshift(selectedSite);
  const extras = parseSiteExtras(selectedSite.data.customContent);
  const edition = selectedSite.theme === "EDITORIAL" ? extras.photoComposer?.edition : undefined;
  const appearance = extras.designPolicy === tieredDesignPolicy
    ? {
      kind: "template" as const,
      name: (edition && designName(edition)) || (editorialThemes.find(theme => theme.code === selectedSite.theme)?.name ?? "Шаблон приглашения"),
      customizable: selectedSite.theme === "EDITORIAL" && !edition,
    }
    : {
      kind: "legacy" as const,
      designThemes: await prisma.designTheme.findMany({
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true },
      }),
    };
  const published = selectedSite.status === "PUBLISHED";
  const enabledModules = new Set(
    selectedSite.modules
      .filter((module) => module.isEnabled)
      .map((module) => module.type),
  );

  return (
    <AdminWorkspace active="editor">
      <DirectoryReturn section="projects" target={selectedSite.id}/>
      <WorkspaceHeading index="Приглашения / Редактор" title="Редактор приглашений"
        description="Правки здесь не меняют приглашение, которое уже видят гости.">
        <a className={styles.editorLink} href={`/wedding/${encodeURIComponent(selectedSite.slug)}${published ? "" : "?preview=1"}`}
          target="_blank" rel="noreferrer">
          {published ? "Открыть версию для гостей" : "Открыть черновик отдельно"} <ArrowUpRight size={16} aria-hidden="true"/>
        </a>
      </WorkspaceHeading>

      <VisualEditorClient
        key={selectedSite.id}
        sites={sites.map((site) => ({
          id: site.id,
          slug: site.slug,
          label: `${site.data?.partnerOneName ?? "Пара"} & ${site.data?.partnerTwoName ?? "Пара зовёт"}`,
          owner: site.user.email ?? site.user.name ?? "без контакта",
        }))}
        selectedSite={{
          id: selectedSite.id,
          draftVersion: selectedSite.data.updatedAt.toISOString(),
          slug: selectedSite.slug,
          owner: selectedSite.user.email ?? selectedSite.user.name ?? "без контакта",
          partnerOneName: selectedSite.data.partnerOneName,
          partnerTwoName: selectedSite.data.partnerTwoName,
          weddingDate: selectedSite.data.weddingDate.toISOString().slice(0, 10),
          ceremonyTime: selectedSite.data.ceremonyTime ?? "17:00",
          venueName: selectedSite.data.venueName ?? "",
          venueAddress: selectedSite.data.venueAddress ?? "",
          invitationText: extras.invitationText,
          countdownTitle: extras.countdownTitle,
          transferDescription: extras.transferDescription,
          transferTime: extras.transferTime,
          transferMeetingPoint: extras.transferMeetingPoint,
          wishlistText: extras.wishlistText,
          noFlowersEnabled: extras.noFlowersEnabled,
          noFlowersText: extras.noFlowersText,
          postWeddingThankYouText: extras.postWeddingThankYouText,
          postWeddingPhotoUrl: extras.postWeddingPhotoUrl,
          coordinatorName: selectedSite.data.coordinatorName ?? "",
          coordinatorRole: selectedSite.data.coordinatorRole ?? "",
          coordinatorPhone: selectedSite.data.coordinatorPhone ?? "",
          fontCode: extras.fontCode as FontCode,
          cardStyle: extras.cardStyle as CardStyleCode,
          designThemeId: selectedSite.designThemeId,
          blockOrder: extras.blockOrder as ContentBlockCode[],
          moduleVisibility: Object.fromEntries(
            optionalModules.map((module) => [module, enabledModules.has(module)]),
          ) as Record<BuilderModule, boolean>,
        }}
        appearance={appearance}
        allBlocks={[...contentBlockCodes]}
      />
    </AdminWorkspace>
  );
}
