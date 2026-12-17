import {
  tieredDesignPolicy,
  type CalendarStyleCode,
  type CountdownStyleCode,
  type ThemeCode,
  type WeddingBuilderData,
} from "@/entities/wedding/model";
import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";

type Policy = WeddingBuilderData["designPolicy"];

export function isAuthorDesign(theme: ThemeCode, policy?: Policy) {
  return theme === "VILLA_TOSCANA" || theme === "FIREBIRD" || (policy === tieredDesignPolicy && theme !== "EDITORIAL");
}

export function isUniversalDesign(theme: ThemeCode, policy?: Policy) {
  return policy === tieredDesignPolicy && theme === "EDITORIAL";
}

export function universalCalendar(style?: CalendarStyleCode) {
  return !style || style === "CARVED" ? "AUTO" : style;
}

export function universalTimer(style?: CountdownStyleCode) {
  return !style || style === "CARVED" ? "AUTO" : style;
}

type DesignFields = Pick<WeddingBuilderData,
  "currentTheme" | "designPolicy" | "calendarStyle" | "timerStyle" | "countdownStyle" |
  "photoComposer" | "coverFocusDesktop" | "coverFocusMobile" | "coverFont" | "coverLayout" |
  "designTheme" | "customFont" | "fontCode" | "decorativeAsset" | "photoMask" | "cardStyle" |
  "musicTrack" | "musicTrackUrl" | "musicTrackTitle" | "customMusicDataUrl" | "customMusicName"
>;

/** Project the target edition for rendering only. Keeping the original draft intact
 * lets a couple try a finished design and return to their own Photo Studio choices. */
export function effectiveDesign<T extends DesignFields>(
  data: T, theme: ThemeCode = data.currentTheme,
): Omit<T, keyof DesignFields> & DesignFields {
  if (data.designPolicy !== tieredDesignPolicy && !isAuthorDesign(theme, data.designPolicy)) return data;

  const music = isAuthorDesign(theme, tieredDesignPolicy)
    ? editorialThemes.find((item) => item.code === theme)?.music
    : undefined;
  const base = {
    ...data,
    currentTheme: theme,
    designPolicy: tieredDesignPolicy,
    designTheme: null,
    decorativeAsset: null,
    customFont: null,
    fontCode: "PLAYFAIR",
    photoMask: "RECTANGLE",
    cardStyle: "PLAIN",
    musicTrack: null,
    musicTrackUrl: music?.url ?? null,
    musicTrackTitle: music?.title ?? null,
    customMusicDataUrl: null,
    customMusicName: null,
  } as const;
  if (isUniversalDesign(theme, data.designPolicy)) {
    const timerStyle = universalTimer(data.timerStyle);
    return {
      ...base,
      // Drafts from before the music picker could contain a hidden personal recording.
      ...(data.photoComposer?.soundtrack && {
        musicTrack: data.musicTrack,
        musicTrackTitle: data.musicTrackTitle,
        musicTrackUrl: data.musicTrackUrl,
        customMusicDataUrl: data.customMusicDataUrl,
        customMusicName: data.customMusicName,
      }),
      coverLayout: undefined,
      photoComposer: data.photoComposer ?? defaultPhotoComposer,
      calendarStyle: universalCalendar(data.calendarStyle),
      timerStyle,
      countdownStyle: timerStyle,
    };
  }
  return {
    ...base,
    coverFont: null,
    // Preserve the template composition unless a marked face area needs safe placement.
    coverLayout: theme === "WHISPER" ? data.coverLayout === "BELOW" ? "BELOW" : undefined
      : data.coverFocusDesktop || data.coverFocusMobile ? "AUTO" : undefined,
    photoComposer: undefined,
    calendarStyle: "AUTO",
    timerStyle: "AUTO",
    countdownStyle: "AUTO",
  };
}
