import { z } from "zod";
import { guestToolKeys } from "@/features/planning/guest-plan";

const input = z.strictObject({
  project: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/).optional(),
  owner: z.string().min(1).max(128),
  tool: z.enum(["budget", "drinks", "checklist", "palette", "venues", "payments", "seating", "menu", "cake", "transfer", "timeline", "photos"]),
  revision: z.number().int().min(0).max(2_147_483_646),
  values: z.unknown(),
});
type Tool = z.infer<typeof input>["tool"];

// The built-in checklist uses the labels themselves as persisted IDs.
const tasks = new Set([
  "Согласовать бюджет", "Выбрать дату", "Составить список гостей", "Забронировать площадку",
  "Выбрать фотографа и ведущего", "Продумать программу дня", "Определиться с дресс-кодом",
  "Отправить приглашения", "Проверить ответы гостей", "Подтвердить меню и рассадку",
  "Отправить маршрут и время трансфера", "Собрать документы и кольца",
  "Передать контакты координатору", "Договориться, кто заберёт вещи",
]);
const date = z.iso.date();
const validDate = (value: string) => value === "" || (!value.startsWith("0000") && date.safeParse(value).success);
const row = "(?:[0-9]|[12][0-9])";
const rowField = (field: string) => new RegExp("^" + field + ":" + row + "$");
const rowName = rowField("name");
const drinkLimits = [10000, 100, 10000, 10000, 999999];
const amount = (value: string, max = 99999999) => /^\d{0,12}$/.test(value) && Number(value) <= max;
const flag = (value: string) => value === "" || value === "yes";
const label = (value: string, max: number) => value.length <= max && !/[\p{Cc}\p{Cs}]/u.test(value);

function validField(tool: Tool, key: string, value: string): boolean {
  switch (tool) {
    case "budget":
      if (key === "service" || key === "reserve") return amount(value, 100);
      if (key === "1") return amount(value, 10000);
      if (/^expense:\d{1,13}$/.test(key)) return label(value, 60);
      return /^(?:\d|paid|cost:\d{1,13})$/.test(key) && amount(value);
    case "drinks":
      if (key === "softOnly") return flag(value);
      if (key === "reserve") return amount(value, 100);
      return /^[0-4]:[0-4]$/.test(key) && amount(value, drinkLimits[Number(key[2])]);
    case "checklist":
      if (key === "wedding" || (key.startsWith("date:") && tasks.has(key.slice(5))) || /^date:item:\d{1,13}$/.test(key)) {
        return validDate(value);
      }
      if (/^item:\d{1,13}$/.test(key)) return label(value, 140);
      return key.startsWith("done:") && (tasks.has(key.slice(5)) || /^done:item:\d{1,13}$/.test(key)) && flag(value);
    case "venues":
      if (key === "guests" || /^seats:[0-2]$/.test(key)) return amount(value, 10000);
      if (/^name:[0-2]$/.test(key)) return label(value, 60);
      if (/^service:[0-2]$/.test(key)) return amount(value, 100);
      return /^(menu|rent|minimum):[0-2]$/.test(key) && amount(value);
    case "payments":
      if (key === "rows") return amount(value, 30) && value !== "0";
      if (rowName.test(key)) return label(value, 60);
      if (rowField("date").test(key)) return validDate(value);
      return rowField("(?:paid|cost)").test(key) && amount(value);
    case "seating":
      if (rowField("table").test(key)) return amount(value, 100);
      if (key === "rows") return amount(value, 30);
      if (rowName.test(key)) return label(value, 60);
      if (key === "guests") return amount(value, 10000);
      return (key === "seats" || rowField("size").test(key)) && amount(value, 100);
    case "timeline":
      if (key === "rows") return amount(value, 30) && value !== "0";
      if (key === "start") return value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
      if (rowName.test(key)) return label(value, 60);
      return rowField("(?:minutes|gap)").test(key) && amount(value, 1440);
    case "transfer":
      if (key === "rate") return amount(value);
      return ["guests", "back", "seats"].includes(key) && amount(value, 10000);
    case "menu":
      if (/^dishName:[0-4]$/.test(key)) return label(value, 60);
      if (key === "reserve") return amount(value, 100);
      return (key === "guests" || /^(portion|dish):[0-4]$/.test(key)) && amount(value, 10000);
    case "cake":
      if (key === "reserve") return amount(value, 100);
      if (key === "price") return amount(value, 999999);
      if (key === "minimum") return amount(value, 100000);
      return ["guests", "grams", "step"].includes(key) && amount(value, 10000);
    case "photos":
      if (/^own:[0-4]$/.test(key)) return label(value, 140);
      return /^shot:([0-9]|1[0-6])$/.test(key) && flag(value);
    case "palette":
      if (key === "anchor") return /^#[0-9a-f]{6}$/i.test(value);
      if (key === "caption") return label(value, 54);
      if (/^locked:[0-4]$/.test(key)) return flag(value);
      return /^[0-4]$/.test(key) && (value === "" || /^#[0-9a-f]{6}$/i.test(value));
  }
}

function projectField(tool: Tool, key: string, value: string) {
  if (tool === "seating") {
    if (/^party:[\w-]{1,128}$/.test(key)) return ["", "single", "both", "primary", "partner", "plus"].includes(value);
    if (/^place:[\w-]{1,128}$/.test(key)) return amount(value, 100);
  }
  return tool === "menu" && key.startsWith("meal:") && label(key.slice(5), 160) && amount(value, 10000);
}

function validValues(tool: Tool, values: unknown, project?: string): values is Record<string, string> {
  if (!values || typeof values !== "object" || Array.isArray(values)) return false;
  const entries = Object.entries(values);
  return entries.length <= (project ? 1024 : 512) && entries.every(([key, value]) =>
    typeof value === "string" && (validField(tool, key, value) || (!!project && projectField(tool, key, value))));
}

export function parsePlan(body: unknown) {
  const parsed = input.safeParse(body);
  if (!parsed.success) return null;
  const { owner, tool, revision, values, project } = parsed.data;
  if (project && !guestToolKeys.some(key => tool === key)) return null;
  return validValues(tool, values, project) ? { owner, tool, revision, values, ...(project && { project }) } : null;
}
