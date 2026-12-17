import type { ThemeCode } from "@/entities/wedding/model";
export { selectableEditorialThemes as catalogThemes } from "@/features/onboarding/lib/editorial-themes";

/** Details that stay on the cover when the couple replaces the sample photograph. */
export const designCues = {
  CLASSIC: "Классическая симметрия",
  EDITORIAL: "Своя надпись и палитра",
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
  WHISPER: "Тонкая веточка на льняной бумаге",
  FIREBIRD: "Лаковая миниатюра и сусальное золото",
  VILLA_TOSCANA: "Сургучная печать и гравюра виллы",
  BLOSSOM: "Розовые лепестки",
} as const satisfies Record<ThemeCode, string>;
