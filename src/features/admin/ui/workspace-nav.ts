import { Activity, Aperture, BookOpen, Boxes, CircleDollarSign, ClipboardList, House, Mail, Plug, Users } from "lucide-react";

export const workspaceGroups = [
  { label: "Рабочий стол", sections: [
    { id: "overview", label: "Обзор", icon: House },
    { id: "projects", label: "Приглашения", icon: BookOpen },
    { id: "users", label: "Клиенты", icon: Users },
    { id: "analytics", label: "Аналитика", icon: Activity },
  ] },
  { label: "Наполнение", sections: [
    { id: "catalog", label: "Каталог", icon: Boxes },
    { id: "product", label: "Продукт", icon: Aperture },
    { id: "monetization", label: "Тарифы и промокоды", icon: CircleDollarSign },
    { id: "email", label: "Письма", icon: Mail },
  ] },
  { label: "Платформа", sections: [
    { id: "settings", label: "Интеграции", icon: Plug },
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
