import type { Guest } from "@prisma/client";
import { guestStats } from "@/features/guests/guest-tools";

export const guestFields = {
  id: true, name: true, partnerName: true, plusOneName: true,
  status: true, respondedAt: true, isCouple: true, attendanceChoice: true, hasPlusOne: true,
  foodPreference: true, partnerFoodPreference: true, alcoholPreferences: true,
  needsTransport: true, transportPreference: true,
} as const;
type Reply = Pick<Guest, keyof typeof guestFields>;

export const drinkLabels = { WINE: "Вино", CHAMPAGNE: "Игристое", STRONG: "Крепкое", NONE: "Без алкоголя" };
type Drink = keyof typeof drinkLabels;
export const drinkKinds = Object.keys(drinkLabels) as Drink[];

function choices(raw: string): Drink[] {
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.includes("NONE") ? ["NONE"] : drinkKinds.filter(kind => list.includes(kind));
  } catch { return []; }
}

function confirmed(guest: Reply) {
  const people = [];
  if (!guest.isCouple || guest.attendanceChoice !== "PARTNER") {
    people.push({ name: guest.name.trim() || "Без имени", meal: guest.foodPreference?.trim() || "" });
  }
  if (guest.isCouple ? guest.attendanceChoice !== "PRIMARY" : guest.hasPlusOne) {
    const name = guest.isCouple ? guest.partnerName?.trim() || "Второй гость" : guest.plusOneName?.trim() || "Спутник";
    people.push({ name, meal: guest.partnerFoodPreference?.trim() || "" });
  }
  const transport = guest.transportPreference ?? (guest.needsTransport ? "TRANSFER" : null);
  return {
    id: guest.id, people, transport, drinks: choices(guest.alcoholPreferences),
    roles: guest.isCouple ? (guest.attendanceChoice === "PARTNER" ? "partner" :
      guest.attendanceChoice === "PRIMARY" ? "primary" : "both") : guest.hasPlusOne ? "plus" : "single",
  };
}

export function guestSummary(guests: readonly Reply[]) {
  const stats = guestStats(guests);
  const parties = guests.filter(g => g.status === "ACCEPTED").map(confirmed);
  const drinks = { WINE: 0, CHAMPAGNE: 0, STRONG: 0, NONE: 0 };
  const meals = new Map<string, number>();
  let transfer = 0, passengers = 0, noDrink = 0, noMeal = 0, noTransport = 0;
  for (const party of parties) {
    // Transport and drinks are answered once per invitation, meals per seat.
    if (party.transport === "TRANSFER") {
      transfer++;
      passengers += party.people.length;
    } else if (!party.transport) noTransport++;
    if (!party.drinks.length) noDrink++;
    for (const kind of party.drinks) drinks[kind]++;
    for (const { meal } of party.people) {
      if (meal) meals.set(meal, (meals.get(meal) ?? 0) + 1);
      else noMeal++;
    }
  }
  return {
    stats, replies: guests.filter(g => g.status !== "PENDING").length,
    parties, transfer, passengers, drinks, noDrink, noTransport, noMeal,
    food: [...meals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru")),
  };
}

export type GuestReport = ReturnType<typeof guestSummary>;
