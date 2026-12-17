import type { AdminMetricsDays } from "./product-metrics";

export type InvitationCounts = {
  sites: number;
  published: number;
  answered: number;
  drafts: number;
  archived: number;
};
export type TemplateDay = InvitationCounts & { date: string; theme: string };
export type InvitationSnapshot = { asOf: string; dates: string[]; rows: TemplateDay[] };

function empty(): InvitationCounts {
  return { sites: 0, published: 0, answered: 0, drafts: 0, archived: 0 };
}

function add(target: InvitationCounts, source: InvitationCounts) {
  target.sites += source.sites;
  target.published += source.published;
  target.answered += source.answered;
  target.drafts += source.drafts;
  target.archived += source.archived;
}

export function invitationReport(snapshot: InvitationSnapshot, days: AdminMetricsDays, nameFor: (theme: string) => string) {
  const { rows, dates } = snapshot;
  const start = dates[dates.length - days];
  const previousStart = dates[dates.length - days * 2];
  const end = dates[dates.length - 1];
  const current = empty();
  const previous = empty();
  const templates = new Map<string, { name: string; current: InvitationCounts; previous: InvitationCounts }>();
  for (const row of rows) {
    if (row.date < previousStart || row.date > end) continue;
    const name = nameFor(row.theme);
    const group = templates.get(name) ?? { name, current: empty(), previous: empty() };
    templates.set(name, group);
    const recent = row.date >= start;
    add(recent ? group.current : group.previous, row);
    add(recent ? current : previous, row);
  }
  return {
    current, previous, start, end, previousStart, previousEnd: dates[dates.length - days - 1],
    templates: [...templates.values()].sort((a, b) => b.current.sites - a.current.sites || a.name.localeCompare(b.name, "ru")),
  };
}

export function invitationCsv(report: ReturnType<typeof invitationReport>) {
  const lines = [["С", "По", "Шаблон", "Создано", "Черновики", "Архив", "Опубликовано", "Опубликовано с ответами"]];
  for (const row of report.templates) {
    for (const period of ["current", "previous"] as const) {
      const dates = period === "current" ? [report.start, report.end] : [report.previousStart, report.previousEnd];
      const { sites, drafts, archived, published, answered } = row[period];
      lines.push([...dates, row.name, ...[sites, drafts, archived, published, answered].map(String)]);
    }
  }
  return "\uFEFF" + lines.map(line => line.map(value => '"' + value.replaceAll('"', '""') + '"').join(";")).join("\r\n");
}
