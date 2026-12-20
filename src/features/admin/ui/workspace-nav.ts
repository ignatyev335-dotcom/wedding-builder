import { BookOpen, Boxes, ChartNoAxesCombined, ClipboardList, FileText, House, Send, Users } from "lucide-react";

export const workspaceGroups = [
  { label: "Рабочий стол", sections: [
    { id: "overview", label: "Обзор", icon: House },
    { id: "insights", label: "Аналитика", icon: ChartNoAxesCombined },
    { id: "projects", label: "Приглашения", icon: BookOpen },
    { id: "users", label: "Клиенты", icon: Users },
  ] },
  { label: "Материалы", sections: [
    { id: "catalog", label: "Каталог приглашений", icon: Boxes },
    { id: "product", label: "Тексты сайта", icon: FileText },
  ] },
  { label: "Сервис", sections: [
    { id: "telegram", label: "Уведомления", icon: Send },
    { id: "logs", label: "Журнал действий", icon: ClipboardList },
  ] },
] as const;

export const workspaceSections = workspaceGroups.flatMap(group => [...group.sections]);
export type WorkspaceSection = (typeof workspaceSections)[number]["id"];
export function workspaceHref(id: WorkspaceSection) {
  return id === "overview" ? "/admin/dashboard" : `/admin/dashboard?section=${id}`;
}

export function demoHref(area: WorkspaceSection | "editor") {
  return area === "overview" ? "/admin/demo" : `/admin/demo?section=${area}`;
}
