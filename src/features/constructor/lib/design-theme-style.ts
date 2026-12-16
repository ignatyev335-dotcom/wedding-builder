import type { CSSProperties } from "react";
import { photoPalettes, type PhotoComposer } from "./photo-composer";

import type {
  CustomFontOption,
  DesignThemeOption,
  FontCode,
} from "@/entities/wedding/model";

const fontStacks: Record<string, string> = {
  CORMORANT: 'var(--font-cormorant), Georgia, serif',
  ORANIENBAUM: 'var(--font-oranienbaum), Georgia, serif',
  MARCK: 'var(--font-marck), cursive',
  CAVEAT: 'var(--font-caveat), cursive',
  BAD_SCRIPT: 'var(--font-bad-script), cursive',
  PLAYFAIR: 'var(--font-playfair), Georgia, serif',
  MONTSERRAT: 'var(--font-montserrat), "Segoe UI", sans-serif',
};

type ThemeCssProperties = CSSProperties & Record<`--${string}`, string>;

export function getCoverFontStyle(font?: FontCode | null): ThemeCssProperties | undefined {
  return font && Object.hasOwn(fontStacks, font)
    ? { "--user-cover-font": `var(--vowly-cover-font-${font.toLowerCase().replaceAll("_", "-")})` }
    : undefined;
}

export function getDesignThemeStyle(
  theme: DesignThemeOption | null,
  customFont?: CustomFontOption | null,
): ThemeCssProperties | undefined {
  if (!theme && !customFont) return undefined;

  const selectedFont = customFont ?? theme?.customFont ?? null;
  const font = selectedFont
    ? `"${selectedFont.family}", Georgia, serif`
    : (fontStacks[theme?.fontFamily ?? "PLAYFAIR"] ?? fontStacks.PLAYFAIR);
  const backgroundColor = theme?.backgroundColor ?? "#f7f6f2";
  const primaryColor = theme?.primaryColor ?? "#2f3b2f";
  const textColor = theme?.textColor ?? "#20231f";

  return {
    color: textColor,
    background: theme?.gradientCss || backgroundColor,
    backgroundColor,
    backgroundImage: theme?.gradientCss ?? undefined,
    "--theme-bg": backgroundColor,
    "--theme-surface": `color-mix(in srgb, ${backgroundColor} 88%, ${textColor})`,
    "--theme-text": textColor,
    "--theme-muted": `color-mix(in srgb, ${textColor} 62%, transparent)`,
    "--theme-accent": primaryColor,
    "--hero-fade-color": backgroundColor,
    "--theme-body": font,
    "--theme-display": font,
    "--selected-font": font,
  };
}

/** Color the full invitation with the same swatch as the photograph. */
export function getInvitationDesignStyle(
  theme: DesignThemeOption | null,
  font?: CustomFontOption | null,
  composer?: PhotoComposer,
): CSSProperties | undefined {
  const style = getDesignThemeStyle(theme, font);
  if (!composer) return style;
  const { accent, surface, ink } = photoPalettes[composer.palette];
  return {
    ...style,
    color: ink,
    background: surface,
    backgroundColor: surface,
    backgroundImage: "none",
    "--theme-bg": surface,
    "--theme-surface": `color-mix(in srgb, ${surface} 90%, ${accent})`,
    "--theme-text": ink,
    "--theme-ink": ink,
    "--theme-muted": `color-mix(in srgb, ${ink} 77%, ${surface})`,
    "--theme-accent": accent,
    "--hero-fade-color": surface,
  } as CSSProperties;
}

/** Sample the same three wedding colors in Photo Studio's editor surfaces. */
export function getPhotoStudioColorStyle(palette?: keyof typeof photoPalettes): ThemeCssProperties | undefined {
  if (!palette) return undefined;
  const { accent, surface, ink } = photoPalettes[palette];
  return { "--studio-photo-accent": accent, "--studio-photo-surface": surface, "--studio-photo-ink": ink };
}

export function getDesignThemeFontFace(
  theme: DesignThemeOption | null,
  customFont?: CustomFontOption | null,
) {
  const font = customFont ?? theme?.customFont;
  if (!font) return null;

  return `@font-face{font-family:${JSON.stringify(font.family)};src:url(${JSON.stringify(
    font.fileUrl,
  )}) format(${JSON.stringify(font.format)});font-display:swap;font-style:normal;}`;
}
