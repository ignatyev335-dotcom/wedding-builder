import { coordinatorTextLimit } from "@/entities/wedding/coordinator";
import { defaultThanks,
  contentBlockCodes,
  cleanHeadings, storyLimit, type BlockHeadings,
  normalizeBlockOrder,
  tieredDesignPolicy,
  calendarStyleCodes,
  coverLayoutCodes,
  cleanCoverFocus,
  galleryPositions, type GalleryFocus,
  type CalendarStyleCode,
  type CoverLayoutCode,
  type CoverFocus,
  extraBlockCodes,
  type ExtraBlockCode,
  countdownStyleCodes,
  cardStyleCodes,
  fontCodes,
  type CardStyleCode,
  type ContentBlockCode,
  type CountdownStyleCode,
  type CustomQuestion,
  type CustomFontOption,
  type FontCode,
  type FaqItem,
  type RsvpQuestionSettings,
  type WishlistItem,
} from "@/entities/wedding/model";
import { defaultNoFlowersText } from "@/entities/wedding/invitation-defaults";
import { sanitizeMealOptions, sanitizeRsvpLabels } from "@/entities/wedding/questionnaire";
import { coverCropSchema, type CoverCrop, photoComposerSchema, type PhotoComposer } from "@/features/constructor/lib/photo-composer";

const defaultRsvpQuestionSettings: RsvpQuestionSettings = {
  plusOne: true,
  food: true,
  alcohol: true,
  transport: true,
  music: true,
};

export type SiteExtras = {
  designPolicy?: typeof tieredDesignPolicy;
  russianEdition?: "SUMMER" | "BOOK";
  minimalEdition?: "ALBUM";
  hiddenBlocks: ExtraBlockCode[];
  coverPhoto: string | null;
  venuePhoto?: string | null;
  footerPhoto?: string | null;
  templateLayout?: import("@/invitations/kadr/layout").Layout;
  templateLayouts?: Record<string,import("@/invitations/kadr/layout").Layout>;
  stripPhotos?: string[];
  galleryPhotos: string[];
  galleryFocus?: GalleryFocus[];
  storyText?: string;
  coordinatorText?: string;
  invitationText: string;
  wishlistText: string;
  wishlistItems: WishlistItem[];
  noFlowersEnabled: boolean;
  noFlowersText: string;
  transferDescription: string;
  transferTime: string;
  transferMeetingPoint: string;
  postWeddingMode: boolean;
  postWeddingAutoEnabled: boolean;
  postWeddingHeroImage: string | null;
  postWeddingPhotoUrl: string;
  postWeddingThankYouText: string;
  fontCode: FontCode;
  coverFont: FontCode | null;
  coverLayout?: CoverLayoutCode;
  photoComposer?: PhotoComposer;
  casketCrop?: CoverCrop;
  casketMobileCrop?: CoverCrop;
  coverFocusDesktop: CoverFocus | null;
  coverFocusMobile: CoverFocus | null;
  calendarStyle: CalendarStyleCode;
  timerStyle?: CountdownStyleCode;
  customFont: CustomFontOption | null;
  blockOrder: ContentBlockCode[];
  blockHeadings?: BlockHeadings;
  customMusicDataUrl: string | null;
  customMusicName: string | null;
  musicEdition?: "romance" | "sunrise" | "encore";
  countdownTitle: string;
  countdownStyle: CountdownStyleCode;
  cardStyle: CardStyleCode;
  rsvpQuestionSettings: RsvpQuestionSettings;
};

export const defaultSiteExtras: SiteExtras = {
  hiddenBlocks: [],
  coverPhoto: null,
  venuePhoto: null,
  footerPhoto: null,
  galleryPhotos: [],
  invitationText: "",
  wishlistText: "Лучший подарок для нас — вклад в нашу семейную мечту.",
  wishlistItems: [],
  noFlowersEnabled: false,
  noFlowersText: defaultNoFlowersText,
  transferDescription: "",
  transferTime: "",
  transferMeetingPoint: "",
  postWeddingMode: false,
  postWeddingAutoEnabled: false,
  postWeddingHeroImage: null,
  postWeddingPhotoUrl: "",
  postWeddingThankYouText:
    defaultThanks,
  fontCode: "PLAYFAIR",
  coverFont: null,
  coverFocusDesktop: null,
  coverFocusMobile: null,
  calendarStyle: "AUTO",
  customFont: null,
  blockOrder: [...contentBlockCodes],
  customMusicDataUrl: null,
  customMusicName: null,
  countdownTitle: "До свадьбы осталось",
  countdownStyle: "MINIMAL",
  cardStyle: "PLAIN",
  rsvpQuestionSettings: defaultRsvpQuestionSettings,
};

export function parseFaqItems(value: string | null | undefined): FaqItem[] {
  if (!value) return [];

  try {
    return (JSON.parse(value) as FaqItem[])
      .filter(
        (item) =>
          typeof item?.id === "string" &&
          typeof item?.question === "string" &&
          typeof item?.answer === "string",
      )
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function parseImageList(
  value: string | null | undefined,
  limit: number,
) {
  if (!value) return [];

  try {
    return (JSON.parse(value) as unknown[])
      .filter((item): item is string => typeof item === "string")
      .slice(0, limit);
  } catch {
    return [];
  }
}

export function parseSiteExtras(value: string | null | undefined): SiteExtras {
  if (!value) {
    return defaultSiteExtras;
  }

  try {
    const parsed = JSON.parse(value) as Partial<SiteExtras>;
    const galleryPhotos = Array.isArray(parsed.galleryPhotos)
      ? parsed.galleryPhotos.filter((photo): photo is string => typeof photo === "string").slice(0, 30)
      : [];

    return {
      ...(parsed.designPolicy === tieredDesignPolicy && { designPolicy: parsed.designPolicy }),
      ...((parsed.russianEdition === "SUMMER" || parsed.russianEdition === "BOOK") && { russianEdition: parsed.russianEdition }),
      ...(parsed.minimalEdition === "ALBUM" && { minimalEdition: parsed.minimalEdition }),
      hiddenBlocks: Array.isArray(parsed.hiddenBlocks)
        ? extraBlockCodes.filter((block) => parsed.hiddenBlocks?.includes(block))
        : [],
      coverPhoto:
        typeof parsed.coverPhoto === "string" ? parsed.coverPhoto : null,
      venuePhoto: typeof parsed.venuePhoto === "string" ? parsed.venuePhoto : null,
      footerPhoto: typeof parsed.footerPhoto === "string" ? parsed.footerPhoto : null,
      templateLayout: parsed.templateLayout,
      templateLayouts: parsed.templateLayouts,
      stripPhotos: Array.isArray(parsed.stripPhotos)
        ? parsed.stripPhotos.filter((p): p is string => typeof p === 'string').slice(0, 2) : undefined,
      galleryPhotos,
      galleryFocus: galleryPositions(galleryPhotos, parsed.galleryFocus),
      invitationText:
        typeof parsed.invitationText === "string"
          ? parsed.invitationText
          : defaultSiteExtras.invitationText,
      wishlistText:
        typeof parsed.wishlistText === "string"
          ? parsed.wishlistText
          : defaultSiteExtras.wishlistText,
      wishlistItems: Array.isArray(parsed.wishlistItems)
        ? parsed.wishlistItems
            .filter(
              (item): item is WishlistItem =>
                typeof item?.id === "string" &&
                typeof item?.title === "string" &&
                typeof item?.url === "string",
            )
            .map((item) => ({
              ...item,
              type: item.type === "EXPERIENCE" ? "EXPERIENCE" as const : "ITEM" as const,
            }))
            .slice(0, 8)
        : [],
      noFlowersEnabled:
        typeof parsed.noFlowersEnabled === "boolean"
          ? parsed.noFlowersEnabled
          : false,
      noFlowersText:
        typeof parsed.noFlowersText === "string"
          ? parsed.noFlowersText
          : defaultSiteExtras.noFlowersText,
      transferDescription:
        typeof parsed.transferDescription === "string"
          ? parsed.transferDescription
          : defaultSiteExtras.transferDescription,
      transferTime:
        typeof parsed.transferTime === "string"
          ? parsed.transferTime
          : defaultSiteExtras.transferTime,
      transferMeetingPoint:
        typeof parsed.transferMeetingPoint === "string"
          ? parsed.transferMeetingPoint
          : defaultSiteExtras.transferMeetingPoint,
      postWeddingMode:
        false,
      postWeddingAutoEnabled:
        typeof parsed.postWeddingAutoEnabled === "boolean"
          ? parsed.postWeddingAutoEnabled
          : false,
      postWeddingHeroImage:
        typeof parsed.postWeddingHeroImage === "string"
          ? parsed.postWeddingHeroImage
          : null,
      postWeddingPhotoUrl:
        typeof parsed.postWeddingPhotoUrl === "string"
          ? parsed.postWeddingPhotoUrl
          : "",
      postWeddingThankYouText:
        typeof parsed.postWeddingThankYouText === "string"
          ? parsed.postWeddingThankYouText
          : defaultSiteExtras.postWeddingThankYouText,
      fontCode: fontCodes.includes(parsed.fontCode as FontCode)
        ? (parsed.fontCode as FontCode)
        : "PLAYFAIR",
      coverFont: fontCodes.includes(parsed.coverFont as FontCode) ? parsed.coverFont! : null,
      coverLayout: coverLayoutCodes.includes(parsed.coverLayout as CoverLayoutCode) ? parsed.coverLayout : undefined,
      photoComposer: parsed.photoComposer ? photoComposerSchema.safeParse(parsed.photoComposer).data : undefined,
      casketCrop: coverCropSchema.safeParse(parsed.casketCrop).data,
      casketMobileCrop: coverCropSchema.safeParse(parsed.casketMobileCrop).data,
      coverFocusDesktop: cleanCoverFocus(parsed.coverFocusDesktop),
      coverFocusMobile: cleanCoverFocus(parsed.coverFocusMobile),
      calendarStyle: calendarStyleCodes.includes(parsed.calendarStyle as CalendarStyleCode) ? parsed.calendarStyle! : "AUTO",
      timerStyle: countdownStyleCodes.includes(parsed.timerStyle as CountdownStyleCode) ? parsed.timerStyle : undefined,
      customFont: isCustomFontOption(parsed.customFont)
        ? parsed.customFont
        : null,
      blockOrder: normalizeBlockOrder(parsed.blockOrder),
      storyText: typeof parsed.storyText === "string" ? parsed.storyText.slice(0, storyLimit) : "",
      coordinatorText: typeof parsed.coordinatorText === "string" ? parsed.coordinatorText.slice(0, coordinatorTextLimit) : undefined,
      ...(parsed.blockHeadings && { blockHeadings: cleanHeadings(parsed.blockHeadings) }),
      customMusicDataUrl:
        typeof parsed.customMusicDataUrl === "string"
          ? parsed.customMusicDataUrl
          : null,
      ...((parsed.musicEdition === "romance" || parsed.musicEdition === "sunrise" ||
        parsed.musicEdition === "encore") && { musicEdition: parsed.musicEdition }),
      customMusicName:
        typeof parsed.customMusicName === "string"
          ? parsed.customMusicName
          : null,
      countdownTitle:
        typeof parsed.countdownTitle === "string"
          ? parsed.countdownTitle
          : defaultSiteExtras.countdownTitle,
      countdownStyle: countdownStyleCodes.includes(
        parsed.countdownStyle as CountdownStyleCode,
      )
        ? (parsed.countdownStyle as CountdownStyleCode)
        : "MINIMAL",
      cardStyle: cardStyleCodes.includes(parsed.cardStyle as CardStyleCode)
        ? (parsed.cardStyle as CardStyleCode)
        : "PLAIN",
      rsvpQuestionSettings: parseQuestionSettings(parsed.rsvpQuestionSettings),
    };
  } catch {
    return defaultSiteExtras;
  }
}

function parseQuestionSettings(input: unknown): RsvpQuestionSettings {
  if (!input || typeof input !== "object") return defaultRsvpQuestionSettings;
  const value = input as Partial<RsvpQuestionSettings>;
  const labels = sanitizeRsvpLabels(value.labels);
  return {
    plusOne: value.plusOne !== false, food: value.food !== false, alcohol: value.alcohol !== false,
    transport: value.transport !== false, music: value.music !== false,
    ...(labels && { labels }),
    ...(Array.isArray(value.mealOptions) && { mealOptions: sanitizeMealOptions(value.mealOptions) }),
  };
}

function isCustomFontOption(value: unknown): value is CustomFontOption {
  if (!value || typeof value !== "object") return false;
  const font = value as Partial<CustomFontOption>;
  return (
    typeof font.id === "string" &&
    typeof font.name === "string" &&
    typeof font.family === "string" &&
    typeof font.fileUrl === "string" &&
    typeof font.format === "string"
  );
}

export function parseCustomQuestions(
  value: string | null | undefined,
): CustomQuestion[] {
  if (!value) return [];

  try {
    return (JSON.parse(value) as CustomQuestion[])
      .filter(
        (item) =>
          typeof item?.id === "string" &&
          typeof item?.title === "string" &&
          (item.type === "TEXT" || item.type === "OPTIONS") &&
          Array.isArray(item.options),
      )
      .map((item) => ({
        id: item.id, title: item.title, type: item.type,
        ...(item.required === true && { required: true }),
        options: item.options
          .filter((option): option is string => typeof option === "string")
          .slice(0, 6),
      }))
      .slice(0, 5);
  } catch {
    return [];
  }
}
