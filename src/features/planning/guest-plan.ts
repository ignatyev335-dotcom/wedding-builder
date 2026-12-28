import type { GuestReport } from "./guest-answers";
import type { Values } from "./plan";

export const guestTools = {
  seating: "Рассадка гостей", drinks: "Напитки", menu: "Банкетное меню",
  budget: "Бюджет свадьбы", transfer: "Трансфер гостей",
};
export type GuestTool = keyof typeof guestTools;
export const guestToolKeys = Object.keys(guestTools) as GuestTool[];
export const planPrefix = (id: string) => "project:" + id + ":";
export const planHref = (id: string, tool: GuestTool) =>
  "/dashboard/plan?project=" + encodeURIComponent(id) + "&tool=" + tool;

// Only send the data needed by this tool across the server/client boundary.
export function sourceFor(tool: GuestTool, report: GuestReport) {
  const { parties, stats: { accepted }, drinks, noDrink, food, noMeal, passengers, noTransport } = report;
  const common = { accepted, forms: parties.length };
  const names = (party: GuestReport["parties"][number]) => party.people.map(p => p.name).join(" и ");
  switch (tool) {
    case "budget": return { ...common, tool } as const;
    case "menu": return { ...common, tool, food, noMeal } as const;
    case "drinks": return { ...common, tool, drinks, noDrink } as const;
    case "transfer": return { ...common, tool, passengers, noTransport,
      requests: parties.filter(p => p.transport === "TRANSFER").map(names) } as const;
    case "seating": return { ...common, tool,
      parties: parties.map(p => ({ id: p.id, roles: p.roles, title: names(p) })) } as const;
  }
}
export type Source = ReturnType<typeof sourceFor>;

export function mealFields(values: Values) {
  return Object.keys(values).filter(key => key.startsWith("meal:"))
    .map(key => ({ key, label: key.slice(5) || "Без выбора", count: Number(values[key]) || 0 }));
}
export const menuLines = (values: Values) =>
  mealFields(values).filter(m => m.count).map(m => m.label + ": " + m.count);

export function linkedGroups(source: Source, values: Values) {
  if (source.tool !== "seating") return [];
  const current = new Map(source.parties.map(p => [p.id, p]));
  return Object.keys(values).filter(key => key.startsWith("party:") && values[key]).map(key => {
    const id = key.slice(6);
    const roles = values[key];
    const party = current.get(id);
    const stale = !party || roles !== party.roles;
    return {
      key, field: "place:" + id, stale, size: roles === "both" || roles === "plus" ? 2 : 1,
      title: stale ? "Состав изменился" : party.title,
    };
  });
}
export type LinkedGroup = ReturnType<typeof linkedGroups>[number];

export function propose(source: Source, values: Values, replaceManual = false): Values {
  const count = String(source.accepted);
  switch (source.tool) {
    case "budget": return { ...values, 1: count };
    case "transfer": return { ...values, guests: String(source.passengers) };
    case "drinks": {
      // One selection per kind per form, never multiplied by the number of seats.
      const next: Values = { ...values, "0:0": count };
      if (values.softOnly !== "yes") {
        next["2:0"] = String(source.drinks.CHAMPAGNE);
        next["3:0"] = String(source.drinks.WINE);
        next["4:0"] = String(source.drinks.STRONG);
      }
      return next;
    }
    case "menu": {
      const next: Values = { ...values, guests: count };
      for (const { key } of mealFields(values)) delete next[key];
      for (const [label, n] of source.food) next["meal:" + label] = String(n);
      if (source.accepted) next["meal:"] = String(source.noMeal);
      return next;
    }
    case "seating": {
      const next: Values = { ...values, guests: count };
      if (Number(values.rows) && !replaceManual) return next;
      for (const key of Object.keys(next)) {
        if (/^(party|place):/.test(key) || (replaceManual && /^(rows$|(name|size|table):)/.test(key))) delete next[key];
      }
      for (const { id, roles } of source.parties) {
        next["party:" + id] = roles;
        if (values["place:" + id]) next["place:" + id] = values["place:" + id];
      }
      return next;
    }
  }
}
