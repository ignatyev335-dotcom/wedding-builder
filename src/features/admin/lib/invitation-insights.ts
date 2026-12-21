export const venuePlaceholder = "Место проведения";
export const creationStages = [
  ["sites", "Создали проект"],
  ["withPhoto", "Добавили фото обложки"],
  ["withVenue", "Заполнили площадку"],
  ["withGuests", "Добавили гостей"],
  ["withAccount", "Привязали аккаунт"],
  ["published", "Опубликовали"],
  ["answered", "Получили ответ"],
] as const;

const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 1 });
export function invitationShare(count: number, sites: number) {
  return sites ? percent.format(count / sites) : "";
}

export type InvitationCounts = {
  sites: number;
  withPhoto: number;
  withVenue: number;
  withGuests: number;
  withAccount: number;
  draftsMissingPhoto: number;
  published: number;
  answered: number;
  drafts: number;
  archived: number;
};
export type TemplateDay = InvitationCounts & { date: string; theme: string };
export type InvitationSnapshot = { asOf: string; dates: string[]; rows: TemplateDay[] };

function empty(): InvitationCounts {
  return {
    sites: 0, withPhoto: 0, withVenue: 0, withGuests: 0, withAccount: 0,
    published: 0, answered: 0, drafts: 0, draftsMissingPhoto: 0, archived: 0,
  };
}

function add(target: InvitationCounts, source: InvitationCounts) {
  for (const [key] of creationStages) target[key] += source[key];
  target.drafts += source.drafts;
  target.draftsMissingPhoto += source.draftsMissingPhoto;
  target.archived += source.archived;
}

export function invitationReport(snapshot: InvitationSnapshot, days: number, nameFor: (theme: string) => string,
  through = snapshot.dates.at(-1), template = "") {
  const { rows } = snapshot;
  const dates = snapshot.dates.slice(0, through ? snapshot.dates.indexOf(through) + 1 : 0);
  if (!Number.isInteger(days) || days < 1 || dates.length < 2 * days) throw new RangeError("Invalid report period");
  const start = dates[dates.length - days];
  const previousStart = dates[dates.length - days * 2];
  const end = dates[dates.length - 1];
  const current = empty();
  const previous = empty();
  const templates = new Map<string, { name: string; current: InvitationCounts; previous: InvitationCounts }>();
  for (const row of rows) {
    if (row.date < previousStart || row.date > end) continue;
    const name = nameFor(row.theme);
    if (template && template !== name) continue;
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
  const lines = [[
    "С", "По", "Шаблон", "Создано", "Черновики", "Архив", "Опубликовано", "Опубликовано с ответами",
    "С фото обложки", "С площадкой", "С гостями", "С аккаунтом", "Черновики без обязательного фото",
    ...creationStages.map(([, title]) => title + " (% от созданных)"),
  ]];
  for (const row of report.templates) {
    for (const period of ["current", "previous"] as const) {
      const dates = period === "current" ? [report.start, report.end] : [report.previousStart, report.previousEnd];
      const counts = row[period];
      const { sites, drafts, archived, published, answered, withPhoto, withVenue, withGuests, withAccount, draftsMissingPhoto } = counts;
      lines.push([
        ...dates, row.name,
        ...[sites, drafts, archived, published, answered, withPhoto, withVenue, withGuests, withAccount, draftsMissingPhoto].map(String),
        ...creationStages.map(([key]) => invitationShare(counts[key], sites).replace(/\s+%/, "%")),
      ]);
    }
  }
  return "\uFEFF" + lines.map(line => line.map(value => '"' + value.replaceAll('"', '""') + '"').join(";")).join("\r\n");
}
