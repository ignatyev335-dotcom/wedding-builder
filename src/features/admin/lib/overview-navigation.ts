export type AdminOverviewPeriod = 7 | 30 | 90;
type Mode = "demo" | "live";

export function getAdminOverviewPeriod(value: string | string[] | undefined): AdminOverviewPeriod {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}

const actions = [
  ["insights", "Аналитика", "Какие шаблоны публикуют и где гости уже ответили"],
  ["projects", "Приглашения", "Поиск проектов и смена статуса"],
  ["users", "Клиенты", "Поиск клиентов и их приглашений"],
  ["editor", "Редактор приглашений", "Правки черновика и предпросмотр"],
  ["catalog", "Каталог", "Готовые тексты и актуальные дизайны"],
  ["product", "Тексты сервиса", "Главная, создание приглашения и конструктор"],
  ["logs", "Журнал действий", "История операций в панели"],
] as const;

const adminBase = (mode: Mode) => mode === "demo" ? "/admin/demo" : "/admin/dashboard";

export function getRetiredAdminSectionHref(mode: Mode, section: string | string[] | undefined) {
  if (section === "analytics") return adminBase(mode) + "#admin-dynamics";
  return section === "monetization" || section === "settings" || section === "email" ? adminBase(mode) : null;
}

export function getAdminOverviewLinks(mode: Mode) {
  const base = adminBase(mode);
  return {
    periodHref: { 7: `${base}?period=7`, 30: `${base}?period=30`, 90: `${base}?period=90` },
    quickLinks: actions.map(([section, title, detail]) => ({
      title, detail,
      href: mode === "live" && section === "editor" ? "/admin/visual-editor" : `${base}?section=${section}`,
    })),
  };
}
