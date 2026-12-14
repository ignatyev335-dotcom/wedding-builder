import type { CustomQuestion, RsvpQuestionSettings } from "@/entities/wedding/model";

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
