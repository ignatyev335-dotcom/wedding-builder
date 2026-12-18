export const studioSteps = {
  content: "Свадьба",
  details: "Детали",
  cover: "Фото обложки",
  templates: "Шаблоны",
  decor: "Стиль",
  text: "Надпись",
  date: "Дата и таймер",
  music: "Музыка",
  preview: "Предпросмотр",
  guests: "Гости",
  publish: "Публикация",
} as const;

export type StudioStep = keyof typeof studioSteps;
export type VisitDay = { date: string; step: StudioStep; opened: number; paused: number };

export function isStudioStep(value: unknown): value is StudioStep {
  return typeof value === "string" && Object.hasOwn(studioSteps, value);
}
