import { BookOpen, Boxes, ChartNoAxesCombined, ClipboardList, House, Send, Users } from "lucide-react";

export const workspaceGroups = [
  { label: "Работа", sections: [
    { id: "overview", label: "Обзор", icon: House },
    { id: "projects", label: "Приглашения", icon: BookOpen },
    { id: "users", label: "Клиенты", icon: Users },
    { id: "insights", label: "Аналитика", icon: ChartNoAxesCombined },
  ] },
  { label: "Сервис", sections: [
    { id: "telegram", label: "Telegram", icon: Send },
    { id: "logs", label: "Журнал действий", icon: ClipboardList },
    { id: "catalog", label: "Материалы", icon: Boxes },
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
