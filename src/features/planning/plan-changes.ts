import { shotGroups } from "./calculators";
import type { Source } from "./guest-plan";
import { costs, drinks, rub, type Tool, type Values } from "./plan";

const budget = ["Бюджет", "Гостей за столом", "Меню на гостя", ...costs];
const portions = ["человек", "порций", "порция, мл", "бутылка, мл", "цена"];
const shots = shotGroups.flatMap(group => group.slice(1));
const fields: Record<string, string> = {
  guests: "Гостей", paid: "Оплачено", reserve: "Запас, %", service: "Обслуживание, %",
  softOnly: "Без алкоголя", rows: "Строк", start: "Начало дня", back: "Обратно",
  rate: "Цена рейса", seats: "Мест", name: "Название", size: "Человек", table: "Стол",
  menu: "Меню на гостя", rent: "Аренда", minimum: "Минимум", price: "Цена за кг",
  cost: "Сумма", date: "Срок", minutes: "Длительность, мин", gap: "Пауза, мин",
  grams: "Порция, г", step: "Шаг заказа, г", dishName: "Блюдо", portion: "На человека, г",
  dish: "Вес блюда, г", wedding: "Дата свадьбы", item: "Дело", expense: "Статья расходов",
  own: "Сюжет", anchor: "Главный цвет", caption: "Подпись",
};

// Never expose storage keys (notably guest IDs) as labels in the comparison.
export function planChanges(tool: Tool, mine: Values, saved: Values, source?: Source) {
  function describe(key: string) {
    const [field, id] = key.split(":");
    const index = Number(id);
    const item = (name: string) => mine[name] || saved[name];
    if (tool === "budget") {
      if (field === "cost") return item("expense:" + id) || "Расход";
      if (/^\d$/.test(field)) return budget[Number(field)];
    }
    if (tool === "drinks" && /^[0-4]:[0-4]$/.test(key)) return drinks[Number(field)][0] + " · " + portions[index];
    if (tool === "palette" && (field === "locked" || /^\d$/.test(key))) {
      return "Оттенок " + (Number(id ?? field) + 1) + (field === "locked" ? " · закреплён" : "");
    }
    if (field === "shot") return shots[index] || "Сюжет";
    if (tool === "transfer" && field === "guests") return "На площадку";
    if (tool === "budget" && field === "reserve") return "Резерв сметы, %";
    if (tool === "seating" && field === "seats") return "Мест за столом";
    if (field === "meal") return key.slice(5) || "Без выбора";
    if (field === "place" || field === "party") {
      const guest = source?.tool === "seating" && source.parties.find(p => p.id === id);
      return (field === "place" ? "Стол" : "Состав") + (guest ? " · " + guest.title : " по приглашению");
    }
    if (tool === "checklist" && (field === "date" || field === "done")) {
      const task = key.slice(5);
      const label = task.startsWith("item:") ? item(task) || "Своё дело" : task;
      return field === "date" ? "Срок · " + label : label;
    }
    const label = Object.hasOwn(fields, field) ? fields[field] : "Значение";
    return Number.isInteger(index) && field !== "expense" && field !== "item" ? label + " · " + (index + 1) : label;
  }

  function display(key: string, value?: string) {
    const field = key.split(":")[0];
    if (["shot", "locked", "softOnly", "done"].includes(field)) return value === "yes" ? "Да" : "Нет";
    if (value === undefined) return "По умолчанию";
    if (!value) return "Пусто";
    if (field === "party") return value === "both" || value === "plus" ? "Вдвоём" :
      value === "partner" ? "Второй гость" : value === "primary" ? "Первый гость" : "Один гость";
    if (field === "wedding" || field === "date") return value.split("-").reverse().join(".");
    if (tool === "cake" && key === "minimum") return value + " г";
    if (["rent", "cost", "price", "menu", "minimum", "rate", "paid"].includes(field) ||
        (tool === "budget" && /^\d$/.test(field) && field !== "1") ||
        (tool === "drinks" && key.endsWith(":4"))) return rub(Number(value));
    return value;
  }

  const keys = new Set([...Object.keys(mine), ...Object.keys(saved)]);
  return Array.from(keys).filter(k => mine[k] !== saved[k]).map(k => ({
    label: describe(k), mine: display(k, mine[k]), saved: display(k, saved[k]),
  }));
}
