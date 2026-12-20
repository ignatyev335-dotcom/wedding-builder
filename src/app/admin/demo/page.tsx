import { notFound, redirect } from "next/navigation";
import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import { getAdminOverviewPeriod, getRetiredAdminSectionHref } from "@/features/admin/lib/overview-navigation";
import { workspaceSections } from "@/features/admin/ui/workspace-nav";
import { DemoContent, DemoNotice } from "@/features/admin/demo/content";

export const dynamic = "force-dynamic";
export const metadata = { title: "Тестовая админка Пара зовёт", robots: { index: false, follow: false } };

const descriptions = {
  overview: "Рабочий стол с вымышленными данными. Цифры меняются вместе с действиями в демо.",
  projects: "Найдите приглашение, отредактируйте черновик или измените статус проекта.",
  users: "Выберите клиента, чтобы открыть его приглашения.",
  product: "Выберите экран и проверьте изменения в предпросмотре.",
  logs: "Здесь видны изменения, сделанные в тестовой админке в этом браузере.",
  editor: "Измените черновик и проверьте, что увидят гости.",
} as const;

export default async function AdminDemoPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[]; project?: string | string[]; period?: string | string[]; owner?: string | string[] }>;
}) {
  const { section, project, period, owner } = await searchParams;
  const retired = getRetiredAdminSectionHref("demo", section);
  if (retired) redirect(retired);
  const ownerId = typeof owner === "string" && /^[a-z0-9-]{1,48}$/.test(owner) ? owner : undefined;
  const entry = workspaceSections.find(item => item.id === section);
  const active = section === "editor" ? "editor" : entry?.id ?? "overview";
  if (active === "telegram") notFound();
  if (active === "projects" && owner !== undefined && !ownerId) notFound();
  const projectId = project === undefined ? undefined
    : typeof project === "string" && /^[a-z0-9-]{1,48}$/.test(project) ? project : "";
  return (
    <AdminWorkspace active={active} demo>
      {active !== "overview" && active !== "insights" && active !== "catalog" && <WorkspaceHeading index="Пара зовёт / Демо" title={active === "editor" ? "Редактор приглашений" : active === "projects" && ownerId ? "Приглашения клиента" : entry?.label ?? "Обзор Пара зовёт"}
        description={active === "projects" && ownerId ? "Приглашения выбранного тестового профиля." : descriptions[active]} />}
      <DemoNotice />
      <DemoContent key={active + (active === "editor" && projectId !== undefined ? ":" + projectId : "")}
        active={active} projectId={projectId} ownerId={ownerId} period={getAdminOverviewPeriod(period)} sampleAsOf={new Date().toISOString()} />
    </AdminWorkspace>
  );
}
