/** Only values entered by the couple may leave the preview. */
export function creationSeed(one: string, two: string, date: string) {
  return { partnerOne: one.trim(), partnerTwo: two.trim(), date };
}

export function coverNames(one: string, two: string, example: string) {
  return [one.trim(), two.trim()].filter(Boolean).join(" и ") || example;
}

const weddingDay = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function displayDate(iso: string, example: string) {
  if (!iso) return example;
  const day = new Date(iso + "T12:00:00Z");
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== iso) {
    return example;
  }
  return weddingDay.formatToParts(day)
    .filter((part) => part.type !== "literal")
    .map((part) => part.value)
    .join(" ");
}
