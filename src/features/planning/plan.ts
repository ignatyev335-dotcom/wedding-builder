import type { tools } from "./catalog";
import type { LinkedGroup } from "./guest-plan";
import { cake, catering, payments, photos, schedule, seating, shuttles, venues } from "./calculators";
import { bottles, budget } from "./math";

export type Tool = typeof tools[number]["slug"];
export type Values = Record<string, string>;
export type Saved = { revision: number; values: Values };
export type Plans = Partial<Record<Tool, Saved>>;
export const localKey = (tool: Tool) => "parazovet:planning:v1:" + tool;
export const rub = (value: number) => value.toLocaleString("ru-RU") + " ₽";

export const costs = ["Аренда площадки", "Фото и видео", "Ведущий и музыка", "Декор и цветы", "Образы пары", "Транспорт", "Прочие расходы"];

export function estimate(v: Values) {
  const guests = Number(v[1]) || 0;
  const menu = Number(v[2]) || 0;
  const banquet = guests * menu;
  const service = Math.round(banquet * (Number(v.service) || 0) / 100);
  const extra = Object.keys(v).filter(k => k.startsWith("expense:") && v[k]);
  const rows = costs.map((name, i) => ({ name, id: String(i + 3) }))
    .concat(extra.map(k => ({ name: v[k], id: k.replace("expense:", "cost:") })));
  const limit = Number(v[0]) || 0;
  const actual = budget(limit, guests, menu, [service, ...rows.map(({ id }) => Number(v[id]) || 0)]);
  const reserve = Math.round(actual.total * (Number(v.reserve) || 0) / 100);
  return { guests, menu, banquet, service, limit, rows, reserve, expenses: actual.total,
    total: actual.total + reserve, balance: actual.balance - reserve };
}

export const drinks = [
  ["Вода", 250, 500], ["Сок или лимонад", 200, 1000], ["Игристое", 125, 750],
  ["Вино", 150, 750], ["Крепкие напитки", 50, 500],
] as const;

export function shopping(values: Values) {
  const rows = drinks.slice(0, values.softOnly === "yes" ? 2 : drinks.length).map(([name, ml, capacity], i) => {
    const amounts = ["", "1", String(ml), String(capacity), ""].map((fallback, j) => values[i + ":" + j] ?? fallback);
    const [people, servings, size, volume, price] = amounts.map(Number);
    const count = people ? servings ? bottles(people, servings, size, volume, Number(values.reserve) || 0) : null : 0;
    return { name, amounts, count, volume, price };
  });
  const units = rows.reduce((sum, r) => sum + (r.count ?? 0), 0);
  const liters = rows.reduce((sum, r) => sum + (r.count ?? 0) * r.volume, 0) / 1000;
  const cost = rows.reduce((sum, r) => sum + (r.count ?? 0) * r.price, 0);
  return { rows, units, liters, cost, incomplete: rows.filter(r => r.count === null) };
}

export const stages = [
  ["В начале", "Согласовать бюджет", "Выбрать дату", "Составить список гостей", "Забронировать площадку"],
  ["До приглашений", "Выбрать фотографа и ведущего", "Продумать программу дня", "Определиться с дресс-кодом", "Отправить приглашения"],
  ["За неделю", "Проверить ответы гостей", "Подтвердить меню и рассадку", "Отправить маршрут и время трансфера"],
  ["Накануне", "Собрать документы и кольца", "Передать контакты координатору", "Договориться, кто заберёт вещи"],
];

export function tasks(values: Values) {
  const custom = Object.keys(values).filter(id => id.startsWith("item:") && values[id]);
  const groups = [...stages.map(([title, ...items]) => ({ title, items: items.map(label => ({ id: label, label })) })),
    { title: "Свои дела", items: custom.map(id => ({ id, label: values[id] })) }];
  const all = groups.flatMap(group => group.items);
  const done = (id: string) => values["done:" + id] === "yes";
  return { groups, all, done, progress: all.filter(item => done(item.id)).length };
}

export const palettes = [
  { title: "Шалфей", colors: ["#eee6d4", "#d0bfab", "#b2b99d", "#738269", "#374f40"] },
  { title: "Вишня", colors: ["#f3dbd6", "#d2a4a2", "#ac555c", "#803549", "#50252d"] },
  { title: "У моря", colors: ["#e8dcc3", "#d7e1df", "#9abac1", "#58788e", "#253d57"] },
  { title: "Персик", colors: ["#fff1d2", "#ffd3aa", "#eda385", "#bc7152", "#7d493b"] },
  { title: "Сирень", colors: ["#f5efea", "#dcd3e8", "#b19fbe", "#8d658b", "#42334f"] },
  { title: "Мёд", colors: ["#fcf4df", "#ebd6ad", "#daaa59", "#996b39", "#513c2b"] },
  { title: "Хвоя", colors: ["#efece6", "#cdd7cb", "#92aea2", "#4d7163", "#193935"] },
  { title: "Графит", colors: ["#faf6ee", "#d3d0c8", "#999c9b", "#50585b", "#272728"] },
];
export const swatches = (v: Values) => palettes[0].colors.map((fallback, i) => /^#[0-9a-f]{6}$/i.test(v[i]) ? v[i] : fallback);

export function planLabel(tool: Tool, v: Values, showEmpty = false, linked?: LinkedGroup[]) {
  if (!showEmpty && !Object.keys(v).length) return "";
  switch (tool) {
    case "budget": return rub(estimate(v).total) + " расходов";
    case "drinks": {
      const { incomplete, units, liters } = shopping(v);
      return incomplete.length ? "Проверьте объёмы" : units + " шт. · " + liters.toLocaleString("ru-RU") + " л";
    }
    case "checklist": {
      const { progress, all } = tasks(v);
      return "Готово " + progress + " из " + all.length;
    }
    case "venues": {
      const offer = venues(v).best;
      return offer ? "Зал от " + rub(offer.total) : "Сравнить площадки";
    }
    case "payments": return "К оплате: " + rub(payments(v).due);
    case "seating": {
      const { tables } = seating(v, linked);
      return tables.length ? "Столов: " + tables.length : "План рассадки";
    }
    case "transfer": return "Всего рейсов: " + shuttles(v).trips;
    case "timeline": {
      const { end } = schedule(v);
      return end ? "Финал в " + end : "Проверьте время";
    }
    case "photos": return "Выбрано сюжетов: " + photos(v).length;
    case "cake": return "Торт: " + (cake(v).weight / 1000).toLocaleString("ru-RU") + " кг";
    case "menu": {
      const { weight, invalid } = catering(v);
      return invalid ? "Проверьте вес блюд" : "Меню: " + (weight / 1000).toLocaleString("ru-RU") + " кг";
    }
    case "palette": return palettes.find(p => p.colors.join() === swatches(v).join())?.title ?? "Своя палитра";
  }
}
