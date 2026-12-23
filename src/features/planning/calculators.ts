import type { Values } from "./plan";

const num = (raw: string | undefined, fallback = 0) => {
  if (raw === undefined) return fallback;
  return /^\d{1,12}$/.test(raw) ? Math.min(Number(raw), 99999999) : 0;
};
const people = (v: Values) => Math.min(10000, num(v.guests));
const indices = (v: Values, fallback: number) =>
  Array.from({ length: Math.min(30, num(v.rows || undefined, fallback)) }, (_, id) => id);

export function venues(v: Values) {
  const guests = people(v);
  const offers = [0, 1, 2].map(id => {
    const seats = num(v["seats:" + id]);
    const menu = num(v["menu:" + id]) * guests;
    const food = Math.max(menu, num(v["minimum:" + id]));
    const service = Math.round(food * num(v["service:" + id]) / 100);
    const total = food + service + num(v["rent:" + id]);
    return { id, title: v["name:" + id]?.trim() || "Зал " + (id + 1), total, service, extra: food - menu,
      fits: !seats || seats >= guests, seats, ready: guests > 0 && (menu > 0 || food > 0) };
  });
  const ranked = offers.filter(o => o.ready && o.fits).sort((a, b) => a.total - b.total);
  return { guests, offers, ranked, best: ranked[0] };
}

export function payments(v: Values) {
  const bills = indices(v, 1).map(id => {
    const title = v["name:" + id]?.trim() || "Платёж " + (id + 1);
    const cost = num(v["cost:" + id]);
    const paid = num(v["paid:" + id]);
    return { id, title, cost, paid, due: Math.max(0, cost - paid), date: v["date:" + id] || "" };
  });
  const open = bills.filter(b => b.due).sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
  return { bills, open, due: open.reduce((s, b) => s + b.due, 0),
    paid: bills.reduce((s, b) => s + b.paid, 0),
    over: bills.reduce((s, b) => s + Math.max(0, b.paid - b.cost), 0) };
}

type Table = { count: number; groups: number[] };
export function seating(v: Values) {
  const guests = people(v);
  const seats = num(v.seats, 8);
  const groups = indices(v, 0).map(id => ({ id, size: num(v["size:" + id]),
    title: v["name:" + id]?.trim() || "Компания " + (id + 1) }));
  const together = groups.reduce((s, group) => s + group.size, 0);
  const tables: Table[] = [];
  const warning = !guests ? "Укажите общее число гостей" : !seats ? "Укажите число мест за столом" :
    together > guests ? "В компаниях больше людей, чем указано в общем числе гостей" :
    groups.some(g => g.size > seats) ? "Одна из компаний больше целого стола" :
    groups.some(g => !g.size) ? "Укажите размер каждой компании" : "";
  if (!warning) {
    // Pack the largest groups first, then balance free guests across all tables.
    for (const group of [...groups].sort((a, b) => b.size - a.size)) {
      let table = tables.find(t => t.count + group.size <= seats);
      if (!table) {
        table = { count: 0, groups: [] };
        tables.push(table);
      }
      table.count += group.size;
      table.groups.push(group.id);
    }
    while (tables.length < Math.ceil(guests / seats)) tables.push({ count: 0, groups: [] });
    let left = guests - together;
    for (let level = 1; left > 0; level++) {
      for (const table of tables) {
        if (table.count < level) { table.count++; left--; }
        if (!left) break;
      }
    }
  }
  return { guests, seats, groups, warning, tables, spare: tables.length * seats - guests };
}

export const standardDay = [
  ["Сбор гостей", "30"], ["Церемония", "30"], ["Общее фото", "20"],
  ["Банкет", "180"], ["Торт", "20"], ["Танцы", "90"],
] as const;

function clock(minutes: number) {
  const days = Math.floor(minutes / 1440);
  return [Math.floor(minutes / 60) % 24, minutes % 60].map(n => String(n).padStart(2, "0")).join(":") +
    (days ? " (+" + days + ")" : "");
}

export function schedule(v: Values) {
  const start = v.start ?? "16:00";
  const [hours, minutes] = start.split(":").map(Number);
  let cursor = hours * 60 + minutes;
  let valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(start);
  const rows = indices(v, standardDay.length);
  const events = rows.map(id => {
    const name = v["name:" + id] ?? standardDay[id]?.[0] ?? "";
    const duration = v["minutes:" + id] ?? standardDay[id]?.[1] ?? "30";
    const gap = v["gap:" + id] ?? "0";
    const time = valid ? clock(cursor) : "";
    if (!num(duration)) valid = false;
    cursor += num(duration) + (id < rows.length - 1 ? num(gap) : 0);
    return { id, name, duration, gap, start: time };
  });
  return { events, start, end: valid && events.length ? clock(cursor) : "" };
}

export function moveRow(v: Values, keys: string[], from: number, to: number) {
  const patch: Values = {};
  for (const key of keys) {
    patch[key + ":" + from] = v[key + ":" + to] ?? "";
    patch[key + ":" + to] = v[key + ":" + from] ?? "";
  }
  return patch;
}

export function shuttles(v: Values) {
  const seats = num(v.seats, 16);
  const legs = [people(v), num(v.back)].map(count => {
    const trips = seats ? Math.ceil(count / seats) : 0;
    return { count, trips, spare: seats * trips - count };
  });
  const trips = legs[0].trips + legs[1].trips;
  return { legs, trips, seats, cost: trips * num(v.rate) };
}

export function cake(v: Values) {
  const guests = people(v);
  const grams = num(v.grams, 150);
  const step = num(v.step, 500);
  const needed = guests * grams * (100 + num(v.reserve));
  const weight = needed && step ? Math.ceil(Math.max(needed, num(v.minimum) * 100) / (step * 100)) * step : 0;
  return { guests, grams, weight, portions: grams ? Math.floor(weight / grams) : 0,
    cost: Math.round(weight * num(v.price) / 1000) };
}

const dishes = [
  ["Закуски", 150, 450], ["Салаты", 150, 300], ["Горячее", 200, 200],
  ["Гарнир", 150, 150], ["Фрукты", 100, 500],
] as const;

export function catering(v: Values) {
  const guests = people(v);
  const items = dishes.map(([name, portionSize, servingSize], id) => {
    const portion = num(v["portion:" + id], portionSize);
    const dish = num(v["dish:" + id], servingSize);
    const count = dish ? Math.ceil(guests * portion * (100 + num(v.reserve)) / (100 * dish)) : 0;
    return { id, name, portion, dish, count, weight: count * dish };
  });
  return { items, guests, invalid: items.some(i => i.portion && !i.dish),
    weight: items.reduce((sum, i) => sum + i.weight, 0) };
}

// These positions are saved as shot IDs. Append new suggestions without reordering.
export const shotGroups = [
  ["До церемонии", "Детали образов и кольца", "Сборы с близкими", "Первая встреча пары"],
  ["Во время церемонии", "Выход к гостям", "Эмоции родителей", "Обмен кольцами", "Первый поцелуй"],
  ["После регистрации", "Общая фотография", "С родителями", "Со старшим поколением", "С друзьями", "Прогулка вдвоём"],
  ["На банкете", "Зал до прихода гостей", "Первый танец", "Поздравления", "Торт", "Финал вечера"],
];
export function photos(v: Values) {
  const selected = shotGroups.flatMap(group => group.slice(1)).filter((_, i) => v["shot:" + i] === "yes");
  return selected.concat([0, 1, 2, 3, 4].map(i => v["own:" + i]?.trim()).filter(Boolean));
}
