import type { ThemeCode } from "@/entities/wedding/model";

type IllustratedTheme = "BOTANICAL" | "PORCELAIN" | "WHISPER" | "VILLA_TOSCANA";

// Public examples only: a different fictional couple for each photo-led design.
// The editor persists only the couple's own uploads, never this mapping.
export const demoPortraits = {
  CLASSIC: "/images/landing-wedding-couple.webp",
  EDITORIAL: "/vowly/editorial-couple.webp",
  MINIMAL: "/vowly/demo-white-space.webp",
  BOHO: "/vowly/landing/cover-2027.webp",
  MODERN: "/vowly/demo-afterform.webp",
  ROMANTIC: "/vowly/demo-rose-noir.webp",
  CINEMA: "/vowly/demo-midnight.webp",
  ALPINE: "/vowly/demo-alpine.webp",
  SILK_RIBBON: "/vowly/demo-silk-ribbon.webp",
  PEARL: "/vowly/demo-pearl-vows.webp",
  CITRUS: "/vowly/demo-citrus-villa.webp",
  VELVET: "/vowly/demo-velvet-evening.webp",
  FIREBIRD: "/vowly/firebird/portrait.webp",
  FOLK: "/vowly/folk/portrait.webp",
  FOLK_BLOOM: "/vowly/folk-bloom/portrait.webp",
  FOLK_FROST: "/vowly/folk-frost/portrait.webp",
  FOLK_LINEN: "/vowly/folk-linen/portrait.webp",
  BLOSSOM: "/vowly/demo-blossom-letter.webp",
} as const satisfies Record<Exclude<ThemeCode, IllustratedTheme>, string>;

export function demoPortraitFor(theme: ThemeCode, slug?: string): string | null {
  if (slug === "do-luny-i-obratno") return "/invitations/luna/couple.webp";
  if (slug === "v-tsvetu") return "/invitations/bloom/couple.webp";
  if (slug === "dva-lebedya") return "/invitations/lake/couple.webp";
  if (slug === "gorko") return "/invitations/kiss/couple.webp";
  if (slug === "okna-naprotiv") return "/invitations/windows/couple.webp";
  if (slug === "vashe-mesto") return "/invitations/table/couple.webp";
  if (slug === "do-vstrechi") return "/invitations/vow/bride.webp";
  if (slug === "eshche-kadr") return "/invitations/kadr/one.webp";
  if (slug === "siniy-chas") return "/invitations/blue/couple.webp";
  if (slug === "golubaya-gortenziya") return "/invitations/hydrangea/couple.webp";
  if (slug === "reznoy-terem") return "/invitations/terem/couple.webp";
  if (slug === "alyy-platok") return "/invitations/scarf/couple.webp";
  if (slug === "beloe-tisnenie") return "/invitations/emboss/couple.webp";
  if (slug === "svadebnaya-vecherinka") return "/invitations/party/couple.webp";
  if (slug === "mayskaya-siren") return "/invitations/lilac/couple.webp";
  if (slug === "barhatny-sezon") return "/invitations/riviera/couple.webp";
  if (slug === "sladko") return "/invitations/sweet/kiss.webp";
  if (slug === "na-povtore") return "/invitations/vinyl/cover.webp";
  if (slug === "svet") return "/invitations/svet/dawn.webp";
  if (slug === "veter") return "/invitations/wind/pair.webp";
  if (slug === "krasny-uzor") return "/invitations/uzor/cover.webp";
  if (slug === "granatovy-sad") return "/invitations/garden/garden.webp";
  if (slug === "bumazhnaya-skazka") return "/invitations/paper/portrait.webp";
  if (slug === "zemlyanika") return "/invitations/zemlyanika/cover.webp";
  if (slug === "vspyshka") return "/invitations/flash/couple.webp";
  if (slug === "oranzhereya") return "/invitations/orangerie/couple.webp";
  if (slug === "more-na-dvoih") return "/invitations/sea/cover.webp";
  if (slug === "vecher-v-opere") return "/invitations/opera/cover.webp";
  if (slug === "limoni-amalfi") return "/invitations/limonaia/cover.webp";
  if (slug === "evening-fields") return "/invitations/meadow/cover.webp";
  return theme === "BOTANICAL" || theme === "PORCELAIN" || theme === "WHISPER" || theme === "VILLA_TOSCANA" ? null : demoPortraits[theme];
}
