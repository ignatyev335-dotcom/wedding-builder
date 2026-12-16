export type AdminOverviewPeriod = 7 | 30 | 90;
type Mode = "demo" | "live";

export function getAdminOverviewPeriod(value: string | string[] | undefined): AdminOverviewPeriod {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}

const actions = [
  ["projects", "Приглашения", "Поиск проектов и смена статуса"],
  ["users", "Клиенты", "Аккаунты и тарифы"],
  ["analytics", "Аналитика", "Посещаемость и сводка по платформе"],
  ["editor", "Редактор приглашений", "Правки черновика и предпросмотр"],
  ["catalog", "Каталог", "Тексты, шаблоны, музыка и медиа"],
  ["product", "Настройки продукта", "Витрина и экраны конструктора"],
  ["monetization", "Тарифы и промокоды", "Матрица доступа и скидки"],
  ["settings", "Интеграции", "Внешние сервисы и настройки"],
  ["logs", "Журнал действий", "История операций в панели"],
] as const;

export function getAdminOverviewLinks(mode: Mode) {
  const base = mode === "demo" ? "/admin/demo" : "/admin/dashboard";
  return {
    periodHref: { 7: `${base}?period=7`, 30: `${base}?period=30`, 90: `${base}?period=90` },
    quickLinks: actions.map(([section, title, detail]) => ({
      title, detail,
      href: mode === "live" && section === "editor" ? "/admin/visual-editor" : `${base}?section=${section}`,
    })),
  };
}
