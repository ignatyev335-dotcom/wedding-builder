import type { ThemeCode } from "@/entities/wedding/model";
import { editorialThemes, isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

/** Details that stay on the cover when the couple replaces the sample photograph. */
export const designCues = {
  CLASSIC: "Классическая симметрия",
  EDITORIAL: "Титры как в кино",
  BOTANICAL: "Сад в акварели",
  MINIMAL: "Коралловый штрих",
  BOHO: "Солнце и песочные тона",
  MODERN: "Графит и лайм",
  ROMANTIC: "Нежный курсив",
  CINEMA: "Золотая звезда",
  PORCELAIN: "Кобальтовый узор",
  ALPINE: "Силуэт гор",
  SILK_RIBBON: "Чёрно-белый портрет",
  PEARL: "Серебро и жемчуг",
  CITRUS: "Веточка лимона",
  VELVET: "Бордо и золото",
  FOLK: "Резные ставни",
  FOLK_BLOOM: "Розы на тёмном лаке",
  FOLK_FROST: "Иней на синем стекле",
  FOLK_LINEN: "Птицы, вышитые на льне",
  BLOSSOM: "Розовые лепестки",
} as const satisfies Record<ThemeCode, string>;

// Contrast the first few covers without changing the default in the editor.
// Keep new designs in the catalogue even before they're featured here.
const opening: readonly EditorialTheme["slug"][] = ["red-window", "lacquer-roses", "silver-frost", "linen-vow", "silk-ribbon", "citrus-villa", "midnight", "in-frame"];
const rank = ({ slug }: EditorialTheme) => opening.includes(slug) ? opening.indexOf(slug) : opening.length;
export const catalogThemes: readonly EditorialTheme[] = [
  ...editorialThemes.filter(({ code }) => isPhotoTheme(code)).sort((a, b) => rank(a) - rank(b)),
  ...editorialThemes.filter(({ code }) => !isPhotoTheme(code)),
];
