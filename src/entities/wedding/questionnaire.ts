import { rsvpLabelKeys, type CustomQuestion, type RsvpLabelKey, type RsvpQuestionSettings } from "@/entities/wedding/model";

export const defaultMealOptions = ["Мясо", "Рыба", "Веган"];
export const mealOptionLimit = 6;
export const mealLabelLimit = 80;

export function sanitizeMealOptions(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.flatMap((item) => typeof item === "string" && item.trim()
    ? [item.trim().slice(0, mealLabelLimit)] : []);
  return items.length ? [...new Set(items)].slice(0, mealOptionLimit) : null;
}

export function mealOptions(settings: RsvpQuestionSettings) {
  return sanitizeMealOptions(settings.mealOptions) ?? defaultMealOptions;
}

export function asksAllergies(settings: RsvpQuestionSettings) {
  // Before these were separate, disabling the menu disabled both questions.
  return settings.allergies ?? Boolean(settings.food);
}

export function visibleRsvpQuestions(questions: CustomQuestion[]) {
  return questions.filter((q) => q.title.trim() && (q.type === "TEXT" || q.options.some(option => option.trim())));
}

export const rsvpLabelLimit = 160;

export function sanitizeRsvpLabels(value: unknown): RsvpQuestionSettings["labels"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const labels = rsvpLabelKeys.flatMap(key => {
    const raw = (value as Record<string, unknown>)[key];
    return typeof raw === "string" && raw.trim()
      ? [[key, Array.from(raw.trim()).slice(0, rsvpLabelLimit).join("")]] : [];
  });
  return labels.length ? Object.fromEntries(labels) : undefined;
}

export function rsvpText(settings: RsvpQuestionSettings, key: RsvpLabelKey, fallback: string) {
  return settings.labels?.[key]?.trim() || fallback;
}

export function guestRsvpSettings(settings: RsvpQuestionSettings, visible: boolean): RsvpQuestionSettings {
  const { labels, mealOptions, ...switches } = settings;
  if (!visible) return switches;
  const active = [
    "attendance", "accept", "decline", "couple",
    ...(switches.plusOne ? ["plusOne", "alone", "together", "companion"] : []),
    ...(switches.food ? ["food"] : []),
    ...(asksAllergies(settings) ? ["allergies"] : []),
    ...(switches.alcohol ? ["alcohol", "wine", "champagne", "spirits", "noAlcohol"] : []),
    ...(switches.transport ? ["transport", "transfer", "ownCar", "self"] : []),
    ...(switches.music ? ["music"] : []),
  ];
  const publicLabels = sanitizeRsvpLabels(labels && Object.fromEntries(
    Object.entries(labels).filter(([key]) => active.includes(key)),
  ));
  return {
    ...switches,
    ...(switches.food && mealOptions?.length && { mealOptions }),
    ...(publicLabels && { labels: publicLabels }),
  };
}
