import { z } from "zod";

const input = z.strictObject({
  owner: z.string().min(1).max(128),
  tool: z.enum(["budget", "drinks", "checklist", "palette"]),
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
const drinkLimits = [10000, 100, 10000, 10000, 999999];
const amount = (value: string, max = 99999999) => /^\d{0,12}$/.test(value) && Number(value) <= max;
const flag = (value: string) => value === "" || value === "yes";
const label = (value: string, max: number) => value.length <= max && !/[\p{Cc}\p{Cs}]/u.test(value);

function validField(tool: Tool, key: string, value: string): boolean {
  switch (tool) {
    case "budget":
      if (key === "service") return amount(value, 100);
      if (key === "1") return amount(value, 10000);
      if (/^expense:\d{1,13}$/.test(key)) return label(value, 60);
      return /^(?:\d|paid|cost:\d{1,13})$/.test(key) && amount(value);
    case "drinks":
      if (key === "reserve") return amount(value, 100);
      return /^[0-4]:[0-4]$/.test(key) && amount(value, drinkLimits[Number(key[2])]);
    case "checklist":
      if (key === "wedding" || /^date:item:\d{1,13}$/.test(key)) {
        return value === "" || (!value.startsWith("0000") && date.safeParse(value).success);
      }
      if (/^item:\d{1,13}$/.test(key)) return label(value, 140);
      return key.startsWith("done:") && (tasks.has(key.slice(5)) || /^done:item:\d{1,13}$/.test(key)) && flag(value);
    case "palette":
      if (key === "caption") return label(value, 54);
      if (/^locked:[0-4]$/.test(key)) return flag(value);
      return /^[0-4]$/.test(key) && (value === "" || /^#[0-9a-f]{6}$/i.test(value));
  }
}

function validValues(tool: Tool, values: unknown): values is Record<string, string> {
  if (!values || typeof values !== "object" || Array.isArray(values)) return false;
  const entries = Object.entries(values);
  return entries.length <= 512 && entries.every(([key, value]) =>
    typeof value === "string" && validField(tool, key, value));
}

export function parsePlan(body: unknown) {
  const parsed = input.safeParse(body);
  if (!parsed.success) return null;
  const { owner, tool, revision, values } = parsed.data;
  return validValues(tool, values) ? { owner, tool, revision, values } : null;
}
