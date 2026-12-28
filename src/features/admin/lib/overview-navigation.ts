export type AdminOverviewPeriod = 7 | 30 | 90;
type Mode = "demo" | "live";

export function getAdminOverviewPeriod(value: string | string[] | undefined): AdminOverviewPeriod {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}

export function directoryFilter(section: "projects" | "users", value?: string | string[]) {
  const valid = section === "projects" ? ["DRAFT", "PUBLISHED", "ARCHIVED", "paused", "upcoming", "past", "answered", "empty", "telegram", "unanswered", "noPhoto", "recent"] : ["anonymous", "accounts", "published", "draft", "none", "tools", "recent"];
  return typeof value === "string" && valid.includes(value) ? value : "";
}

const adminBase = (mode: Mode) => mode === "demo" ? "/admin/demo" : "/admin/dashboard";

export function getRetiredAdminSectionHref(mode: Mode, section: string | string[] | undefined) {
  if (section === "analytics") return adminBase(mode) + "#admin-dynamics";
  return section === "catalog" || section === "product" || section === "monetization" || section === "settings" || section === "email" ? adminBase(mode) : null;
}

export function getAdminOverviewLinks(mode: Mode) {
  const base = adminBase(mode);
  return {
    periodHref: { 7: `${base}?period=7`, 30: `${base}?period=30`, 90: `${base}?period=90` },
    insightsHref: `${base}?section=insights`,
  };
}
