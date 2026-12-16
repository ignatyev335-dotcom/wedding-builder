import { AdminWorkspace, WorkspaceHeading } from "@/features/admin/ui/admin-workspace";
import { getAdminOverviewPeriod } from "@/features/admin/lib/overview-navigation";
import { workspaceSections } from "@/features/admin/ui/workspace-nav";
import { DemoContent, DemoNotice } from "@/features/admin/demo/content";

export const dynamic = "force-dynamic";
export const metadata = { title: "Тестовая админка Vowly", robots: { index: false, follow: false } };

const descriptions = {
  overview: "Рабочий стол с вымышленными данными. Цифры меняются вместе с действиями в демо.",
  projects: "Найди приглашение, поправь черновик или смени статус тестового проекта.",
  users: "Попробуй назначить тариф вымышленному клиенту.",
  analytics: "Публикации, клиенты и записи гостей на основе текущих тестовых данных.",
  catalog: "Добавляй и редактируй тестовые материалы конструктора.",
  product: "Проверь, как правки меняют текст выбранного экрана в предпросмотре.",
  monetization: "Настраивай тестовые тарифы и промокоды. Платежи не проводятся.",
  email: "Измени письмо и посмотри, как оно будет выглядеть. Отправки нет.",
  settings: "Проверь сценарии настройки на примерах, без реальных ключей.",
  logs: "Здесь видны изменения, сделанные в тестовой админке в этом браузере.",
  editor: "Меняй черновик и проверь, что увидят гости в тестовом предпросмотре.",
} as const;

export default async function AdminDemoPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[]; project?: string | string[]; period?: string | string[] }>;
}) {
  const { section, project, period } = await searchParams;
  const entry = workspaceSections.find(item => item.id === section);
  const active = section === "editor" ? "editor" : entry?.id ?? "overview";
  const projectId = project === undefined ? undefined
    : typeof project === "string" && /^[a-z0-9-]{1,48}$/.test(project) ? project : "";
  return (
    <AdminWorkspace active={active} demo>
      {active !== "overview" && active !== "analytics" && <WorkspaceHeading index="Vowly / Демо" title={active === "editor" ? "Редактор приглашений" : entry?.label ?? "Обзор Vowly"}
        description={descriptions[active]} />}
      <DemoNotice />
      <DemoContent key={active + (active === "editor" && projectId !== undefined ? ":" + projectId : "")}
        active={active} projectId={projectId} period={getAdminOverviewPeriod(period)} sampleAsOf={new Date().toISOString()} />
    </AdminWorkspace>
  );
}
