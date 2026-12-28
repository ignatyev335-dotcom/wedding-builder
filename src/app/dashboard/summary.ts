export { guestSummary } from "@/features/planning/guest-answers";

const dayForms = new Intl.PluralRules("ru-RU");
const moscow = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" });

export function dayLabel(date: Date, now = new Date()) {
  const today = Date.parse(moscow.format(now));
  const days = (Date.parse(date.toISOString().slice(0, 10)) - today) / 86_400_000;
  if (days < 0) return "Свадьба прошла";
  if (days === 0) return "Сегодня";
  if (days === 1) return "Завтра";
  const form = dayForms.select(days);
  return "Через " + days + (form === "one" ? " день" : form === "few" ? " дня" : " дней");
}
