import { BookOpen, ChartNoAxesCombined, ClipboardList, House, Mail, Send, Users, ChartSpline,
  PanelsTopLeft, Wrench, Activity, TriangleAlert, Settings2, CalendarDays, Newspaper, MessagesSquare } from "lucide-react";

export const workspaceGroups = [
  { label: "Работа", sections: [
    { id:"overview", label:"Обзор", icon:House },
    { id:"projects", label:"Приглашения", icon:BookOpen },
    { id:"users", label:"Клиенты", icon:Users },
    { id:"templates", label:"Шаблоны", icon:PanelsTopLeft },
  ] },
  { label: "Аналитика", sections: [
    { id:"insights", label:"Сценарии и этапы", icon:ChartNoAxesCombined },
    { id:"traffic", label:"Яндекс Метрика", icon:ChartSpline },
    { id:"weddings", label:"Свадьбы и гости", icon:CalendarDays },
    { id:"tools", label:"Инструменты", icon:Wrench },
    { id:"articles", label:"Статьи и поиск", icon:Newspaper },
  ] },
  { label: "Сервис", sections: [
    { id:"postbox", label:"Почта", icon:Mail },
    { id:"telegram", label:"Telegram", icon:Send },
    { id:"support", label:"Поддержка", icon:MessagesSquare },
  ] },
  { label: "Система", sections: [
    { id:"health", label:"Состояние", icon:Activity },
    { id:"errors", label:"Ошибки", icon:TriangleAlert },
    { id:"logs", label:"Журнал действий", icon:ClipboardList },
    { id:"preferences", label:"Настройки", icon:Settings2 },
  ] },
] as const;
export type WorkspaceSection = (typeof workspaceGroups)[number]["sections"][number]["id"];
export const workspaceSections = workspaceGroups.flatMap(group => [...group.sections]);
export const shortcuts = workspaceSections.filter(item=>["overview","projects","users","insights"].includes(item.id));
export function workspaceHref(id: WorkspaceSection) {
  if (id === "traffic") return "/admin/dashboard?section=insights&report=traffic";
  return id === "overview" ? "/admin/dashboard" : "/admin/dashboard?section=" + id;
}
export function demoHref(area: WorkspaceSection) {
  return area === "overview" ? "/admin/demo" : "/admin/demo?section=" + area;
}
