import type { Guest } from "@prisma/client";

import { guestStats } from "@/features/guests/guest-tools";

type Reply = Pick<Guest,
  "status" | "isCouple" | "hasPlusOne" | "attendanceChoice" | "foodPreference" | "partnerFoodPreference" |
  "alcoholPreferences" | "needsTransport" | "transportPreference"
>;

export function guestSummary(guests: Reply[]) {
  const stats = guestStats(guests);
  const drinks = { WINE: 0, CHAMPAGNE: 0, STRONG: 0, NONE: 0 };
  const meals = new Map<string, number>();
  let transfer = 0;
  let replies = 0;
  for (const guest of guests) {
    if (guest.status !== "PENDING") replies++;
    if (guest.status !== "ACCEPTED") continue;
    if (guest.needsTransport || guest.transportPreference === "TRANSFER") transfer++;
    try {
      const values: unknown = JSON.parse(guest.alcoholPreferences);
      if (Array.isArray(values)) {
        for (const kind of Object.keys(drinks) as (keyof typeof drinks)[]) {
          if (values.includes(kind)) drinks[kind]++;
        }
      }
    } catch { /* Older records may not have a JSON list of drinks. */ }
    const addMeal = (value: string | null) => {
      const meal = value?.trim();
      if (meal) meals.set(meal, (meals.get(meal) ?? 0) + 1);
    };
    if (guest.attendanceChoice !== "PARTNER") addMeal(guest.foodPreference);
    if (guest.hasPlusOne || (guest.isCouple && guest.attendanceChoice !== "PRIMARY")) {
      addMeal(guest.partnerFoodPreference);
    }
  }
  return { stats, replies, transfer, drinks, food: [...meals.entries()].sort((a, b) => b[1] - a[1]) };
}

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
