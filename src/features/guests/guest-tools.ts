import type { CustomQuestion, GuestResponse } from "@/entities/wedding/model";

export function canonicalInvitationLink(
  origin: string, slug: string | undefined, token: string | null,
) {
  if (!slug || !token) return null;
  const url = new URL("/wedding/" + encodeURIComponent(slug), origin);
  url.searchParams.set("guest", token);
  return url.href;
}

export function shareableGuestLink(
  status: string | undefined, origin: string, slug: string | undefined, token: string | null,
) {
  return status === "PUBLISHED" ? canonicalInvitationLink(origin, slug, token) : null;
}

type GuestAttendance = Pick<GuestResponse, "status" | "isCouple" | "hasPlusOne"> & {
  attendanceChoice: string | null;
};

export function guestStats(guests: readonly GuestAttendance[]) {
  let total = 0, accepted = 0, declined = 0, pending = 0;
  for (const guest of guests) {
    const seats = guest.isCouple || (guest.status === "ACCEPTED" && guest.hasPlusOne) ? 2 : 1;
    total += seats;
    if (guest.status === "PENDING") pending += seats;
    else if (guest.status === "DECLINED") declined += seats;
    else if (guest.isCouple && (guest.attendanceChoice === "PRIMARY" || guest.attendanceChoice === "PARTNER")) {
      accepted += 1;
      declined += 1;
    } else accepted += seats;
  }
  return { total, accepted, declined, pending, invitations: guests.length };
}

const attendance = { PRIMARY: "Первый гость", PARTNER: "Второй гость", BOTH: "Оба", NONE: "Никто" };
const drinks = { WINE: "Вино", CHAMPAGNE: "Шампанское", STRONG: "Крепкий алкоголь", NONE: "Не пьёт" };
const travel = { TRANSFER: "Трансфер", OWN_CAR: "Своя машина", SELF: "Самостоятельно" };
const tagLabels = { FAMILY: "Семья", FRIENDS: "Друзья", COLLEAGUES: "Коллеги" };
const status = { PENDING: "Ожидается ответ", ACCEPTED: "Да", DECLINED: "Нет" };
function csvCell(value: string) {
  // Treat editable text (including international phone numbers) as literal spreadsheet text.
  const text = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function csvRows(guests: readonly GuestResponse[], questions: readonly CustomQuestion[]) {
  const titles = new Map(questions.map((q) => [q.id, q.title || "Вопрос"]));
  for (const guest of guests) {
    for (const id of Object.keys(guest.customAnswers ?? {})) {
      if (!titles.has(id)) titles.set(id, "Архивный вопрос " + (titles.size + 1));
    }
  }
  const headers = [
    "Имя", "Телефон", "Ответ", "Второй гость", "Кто придёт", "Подтверждённых мест",
    "Меню", "Аллергии", "Меню второго гостя", "Аллергии второго гостя", "Напитки",
    "Транспорт", "Музыка", "Теги", ...titles.values(),
  ];
  const rows = guests.map((guest) => [
    guest.name, guest.phone || "", status[guest.status],
    guest.partnerName || guest.plusOneName || "",
    guest.attendanceChoice ? attendance[guest.attendanceChoice] : "",
    String(guestStats([guest]).accepted), guest.foodPreference || "", guest.allergies || guest.dietaryRestrictions || "",
    guest.partnerFoodPreference || "", guest.partnerAllergies || "",
    (guest.alcoholPreferences ?? []).map((item) => drinks[item]).join(", "),
    guest.transportPreference ? travel[guest.transportPreference] : guest.needsTransport ? travel.TRANSFER : "",
    guest.musicRequest || "", (guest.tags ?? []).map((tag) => tagLabels[tag]).join(", "),
    ...Array.from(titles.keys(), (id) => Object.hasOwn(guest.customAnswers ?? {}, id) ? guest.customAnswers[id] : ""),
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}
