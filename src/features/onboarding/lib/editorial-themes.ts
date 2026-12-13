import type { ThemeCode } from "@/entities/wedding/model";

export const editorialThemes = [
  { slug: "letter", code: "CLASSIC", name: "Письмо", note: "Бумага, типографика и сургучная печать", color: "#782642", background: "#fff7f0", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "in-frame", code: "EDITORIAL", name: "В кадре", note: "Фотокнига с кинематографичной обложкой", color: "#753844", background: "#f5f2f1", music: { title: "Тёплый свет", url: "/vowly/audio/film.mp3" } },
  { slug: "garden-plan", code: "BOTANICAL", name: "План сада", note: "Иллюстрированный маршрут в ботанических тонах", color: "#285b4e", background: "#f0f5eb", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
] as const satisfies readonly { slug: string; code: ThemeCode; name: string; note: string; color: string; background: string; music: { title: string; url: string } }[];

export type EditorialTheme = (typeof editorialThemes)[number];

export function getEditorialTheme(slug: string | null | undefined): EditorialTheme | undefined {
  return editorialThemes.find((item) => item.slug === slug);
}

export const editorialSeedKey = "vowly:create-seed";

export function cleanSeedName(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 60) : "";
}

export function cleanSeedDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(value + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}
