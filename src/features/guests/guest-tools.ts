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

type OwnerAnswer = NonNullable<GuestResponse["customAnswerDetails"]>[number];

function answerDetails(guest: GuestResponse): OwnerAnswer[] {
  return guest.customAnswerDetails ?? Object.entries(guest.customAnswers ?? {}).flatMap(([id, value]) =>
    typeof value === "string" ? [{ id, title: null, value }] : []);
}

export function customAnswerRows(guest: GuestResponse): Array<[string, string]> {
  let unknown = 0;
  return answerDetails(guest).map(({ title, value, archived }) => [
    title ? (archived ? "Архив · " : "") + title : "Архивный вопрос " + (++unknown), value,
  ]);
}

function answerKey({ id, title }: Pick<OwnerAnswer, "id" | "title">) {
  return JSON.stringify([id, title]);
}

export function csvRows(guests: readonly GuestResponse[], questions: readonly CustomQuestion[]) {
  // The same ID can have many meanings over a wedding's lifetime. A draft
  // column stays empty unless the guest actually answered that wording.
  const titles = new Map(questions.map((q) => [answerKey(q), q.title || "Вопрос"]));
  let unknown = 0;
  const answers = guests.map(guest => {
    const values = new Map<string, string>();
    for (const item of answerDetails(guest)) {
      const key = answerKey(item);
      if (!titles.has(key)) titles.set(key, item.title || "Архивный вопрос " + (++unknown));
      values.set(key, item.value);
    }
    return values;
  });
  const headers = [
    "Имя", "Телефон", "Ответ", "Второй гость", "Кто придёт", "Подтверждённых мест",
    "Меню", "Аллергии", "Меню второго гостя", "Аллергии второго гостя", "Напитки",
    "Транспорт", "Музыка", "Теги", ...titles.values(),
  ];
  const rows = guests.map((guest, index) => [
    guest.name, guest.phone || "", status[guest.status],
    guest.partnerName || guest.plusOneName || "",
    guest.attendanceChoice ? attendance[guest.attendanceChoice] : "",
    String(guestStats([guest]).accepted), guest.foodPreference || "", guest.allergies || guest.dietaryRestrictions || "",
    guest.partnerFoodPreference || "", guest.partnerAllergies || "",
    (guest.alcoholPreferences ?? []).map((item) => drinks[item]).join(", "),
    guest.transportPreference ? travel[guest.transportPreference] : guest.needsTransport ? travel.TRANSFER : "",
    guest.musicRequest || "", (guest.tags ?? []).map((tag) => tagLabels[tag]).join(", "),
    ...Array.from(titles.keys(), (key) => answers[index].get(key) ?? ""),
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}
