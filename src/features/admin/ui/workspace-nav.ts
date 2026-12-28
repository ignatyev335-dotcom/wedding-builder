import { BookOpen, ChartNoAxesCombined, ClipboardList, House, Mail, Send, Users } from "lucide-react";

export const workspaceGroups = [
  { label: "Работа", sections: [
    { id: "overview", label: "Обзор", icon: House },
    { id: "projects", label: "Приглашения", icon: BookOpen },
    { id: "users", label: "Клиенты", icon: Users },
    { id: "insights", label: "Аналитика", icon: ChartNoAxesCombined },
  ] },
  { label: "Сервис", sections: [
    { id: "postbox", label: "Почта", icon: Mail },
    { id: "telegram", label: "Telegram", icon: Send },
    { id: "logs", label: "Журнал действий", icon: ClipboardList },
  ] },
] as const;

// Retain the protected catalog URL for existing bookmarks, outside everyday navigation.
export const workspaceSections = [
  ...workspaceGroups.flatMap(group => [...group.sections]),
  { id: "catalog", label: "Материалы" } as const,
];
export type WorkspaceSection = (typeof workspaceSections)[number]["id"];
export function workspaceHref(id: WorkspaceSection) {
  return id === "overview" ? "/admin/dashboard" : `/admin/dashboard?section=${id}`;
}

export function demoHref(area: WorkspaceSection) {
  return area === "overview" ? "/admin/demo" : `/admin/demo?section=${area}`;
}
