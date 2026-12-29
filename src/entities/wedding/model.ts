import type { CoverCrop, PhotoComposer } from "@/features/constructor/lib/photo-composer";

export const themeCodes = [
  "MINIMAL",
  "BOHO",
  "CLASSIC",
  "MODERN",
  "ROMANTIC",
  "BOTANICAL",
  "EDITORIAL",
  "CINEMA",
  "PORCELAIN",
  "ALPINE",
  "SILK_RIBBON",
  "PEARL",
  "CITRUS",
  "VELVET",
  "BLOSSOM",
  "FOLK",
  "FOLK_BLOOM",
  "FOLK_FROST",
  "FOLK_LINEN",
  "WHISPER",
  "VILLA_TOSCANA",
  "FIREBIRD",
] as const;
export type ThemeCode = (typeof themeCodes)[number];

// A rendering contract, not an entitlement. Absence preserves legacy mixed designs.
export const tieredDesignPolicy = "TEMPLATE_TIERS";

export const optionalModules = [
  "RSVP",
  "DRESS_CODE",
  "TIMELINE",
  "TRANSFER",
  "MAP",
  "COUNTDOWN",
] as const;
export type OptionalModule = (typeof optionalModules)[number];

export type QuizDraft = {
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  ceremonyTime: string;
  theme: ThemeCode;
  templateStyle: string;
  designThemeId: string;
  musicTrackId: string;
  invitationTemplateId: string;
  audioUrl: string;
  modules: OptionalModule[];
  needsTransfer: boolean;
  strictDressCode: boolean;
  privateWedding: boolean;
  multilingualInvitation: boolean;
  postWeddingAutoEnabled: boolean;
  personalLinks: boolean;
  acceptedTerms: boolean;
};

export type AudioTrackOption = {
  id: string;
  title: string;
  artist: string;
  fileUrl: string;
};

export type InvitationTemplateOption = {
  id: string;
  title: string;
  category: string;
  content: string;
};

export type DesignThemeOption = {
  id: string;
  name: string;
  backgroundColor: string;
  primaryColor: string;
  textColor: string;
  gradientCss?: string | null;
  fontFamily: string;
  customFont?: CustomFontOption | null;
};

export type MonetizationPlan = "FREE" | "PREMIUM" | "VIP";

export type MonetizationFeatureOption = {
  id: string;
  code: string;
  title: string;
  description: string;
  plan: MonetizationPlan;
  sortOrder: number;
  isActive: boolean;
};

export type CustomFontOption = {
  id: string;
  name: string;
  family: string;
  fileUrl: string;
  format: string;
};

export type MediaAssetOption = {
  id: string;
  name: string;
  type: "ICON" | "STICKER";
  url: string;
};

export type PlatformContentConfig = {
  greetingEnabled: boolean;
  timelineEnabled: boolean;
  dressCodeEnabled: boolean;
  mapEnabled: boolean;
  rsvpEnabled: boolean;
  primaryButtonText: string;
  footerText: string;
  errorText: string;
};

export type BuilderModule = OptionalModule;

export const fontCodes = [
  "CORMORANT",
  "ORANIENBAUM",
  "MARCK",
  "CAVEAT",
  "BAD_SCRIPT",
  "PLAYFAIR",
  "MONTSERRAT",
] as const;
export type FontCode = (typeof fontCodes)[number];

export const countdownStyleCodes = [
  "AUTO", "MINIMAL", "TILES", "FLIP", "CRYSTAL", "FILM", "CARVED", "DIAL",
  "LETTER", "BOTANICAL", "ARCH", "RIBBON", "VOWS", "SEAL", "PETALS", "PEARL",
  "HOURGLASS", "CONSTELLATION", "LACE", "PENDANTS", "LEDGER", "PAVILION", "TOAST", "MONOGRAM",
  "SONATA", "CLOISTER", "DEW", "CADENCE", "SILHOUETTE", "VINTAGE",
] as const;
export type CountdownStyleCode = (typeof countdownStyleCodes)[number];

export const coverLayoutCodes = ["AUTO", "TOP", "BOTTOM", "LEFT", "RIGHT", "BELOW"] as const;
export type CoverLayoutCode = (typeof coverLayoutCodes)[number];

export const calendarStyleCodes = [
  "AUTO", "MONTH", "DATE", "STRIP", "FILM", "CARVED", "TICKET", "ORBIT",
  "LETTER", "BOTANICAL", "ARCH", "RIBBON", "VOWS", "SEAL", "PETALS", "ALMANAC", "PLATE",
  "PORCELAIN", "VELLUM", "GARLAND", "FOLIO", "GATE", "POSTCARD", "SIGNATURE", "TAPESTRY",
  "VERANDA", "HERBARIUM", "DUET", "KNOT", "CAMEO", "PLEDGE",
] as const;
export type CalendarStyleCode = (typeof calendarStyleCodes)[number];

export type GalleryFocus = { x: number; y: number };
export const centeredGalleryFocus: GalleryFocus = { x: 50, y: 50 };
export function galleryPositions(photos: string[], positions?: GalleryFocus[]) {
  return photos.map((_, i) => {
    const point = positions?.[i];
    if (!point || ![point.x, point.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) {
      return centeredGalleryFocus;
    }
    return { x: point.x, y: point.y };
  });
}

export type CoverFocus = { x: number; y: number; width: number; height: number };

export function cleanCoverFocus(value: unknown): CoverFocus | null {
  if (!value || typeof value !== "object") return null;
  const { x, y, width, height } = value as Partial<CoverFocus>;
  if (typeof x !== "number" || typeof y !== "number" || typeof width !== "number" || typeof height !== "number" ||
    ![x, y, width, height].every(Number.isFinite) || x < 0 || y < 0 ||
    width <= 0 || height <= 0 || x + width > 1 || y + height > 1) return null;
  return { x, y, width, height };
}

export const contentBlockCodes = [
  "WELCOME",
  "GALLERY",
  "COUNTDOWN",
  "TIMELINE",
  "DRESS_CODE",
  "MAP",
  "TRANSFER",
  "WISHLIST",
  "COORDINATOR",
  "FAQ",
  "RSVP",
] as const;
// The original list is also the wire format of older editors and archive designs.
export const studioBlockOrder = [
  "WELCOME", "CALENDAR", "GALLERY", "MAP", "TIMELINE", "DRESS_CODE", "WISHLIST",
  "COORDINATOR", "TRANSFER", "RSVP", "FAQ", "COUNTDOWN",
] as const;
export type ContentBlockCode = (typeof studioBlockOrder)[number];
export type EditableBlock = ContentBlockCode | "HERO" | "FOOTER";

// COUNTDOWN already has a title in older drafts and in the admin editor.
export const headingCodes = [...contentBlockCodes.filter(code => code !== "COUNTDOWN"), "POST_WEDDING", "FOOTER"] as const;
export type HeadingCode = (typeof headingCodes)[number];
export type BlockHeadings = Partial<Record<HeadingCode, string>>;
export const headingLimit = 160;
export const closingLineLimit = 48;

export function cleanHeadings(raw: unknown): BlockHeadings {
  const result: BlockHeadings = {};
  if (!raw || typeof raw !== "object") return result;
  for (const code of headingCodes) {
    const text = (raw as BlockHeadings)[code];
    if (typeof text === "string" && text.trim() && text.length <= (code === "FOOTER" ? closingLineLimit : headingLimit)) result[code] = text.trim();
  }
  return result;
}

// Early editors pinned the greeting, and the oldest also pinned Love Story.
// Only supply the missing prefix; keep the couple's saved sequence intact.
export function normalizeBlockOrder(raw: unknown): ContentBlockCode[] {
  const values = Array.isArray(raw) ? raw : [];
  const order = new Set(values.filter((code): code is ContentBlockCode => studioBlockOrder.includes(code)));
  if (order.has("CALENDAR")) {
    order.delete("WELCOME");
    return ["WELCOME", ...order, ...studioBlockOrder.slice(1).filter(code => !order.has(code))];
  }
  if (!order.has("GALLERY")) {
    order.delete("WELCOME");
    return ["WELCOME", "GALLERY", ...order, ...contentBlockCodes.slice(2).filter(code => !order.has(code))];
  }
  const normalized: ContentBlockCode[] = order.has("WELCOME") ? [] : ["WELCOME"];
  return [...normalized, ...order, ...contentBlockCodes.slice(2).filter(code => !order.has(code))];
}

export function completeBlockOrder(order: ContentBlockCode[]) {
  return new Set(order).size === order.length &&
    (!order.includes("WELCOME") || order.includes("GALLERY")) &&
    (!order.includes("CALENDAR") || order.includes("WELCOME")) &&
    contentBlockCodes.slice(2).every(code => order.includes(code));
}

export function savedBlockOrder(order: ContentBlockCode[], existing: object) {
  if (order.includes("CALENDAR")) return order;
  // A stale tab cannot express a slot for a chapter that used to be fixed.
  const stored = normalizeBlockOrder("blockOrder" in existing ? existing.blockOrder : undefined);
  if (order.includes("WELCOME") && !stored.includes("CALENDAR")) return order;
  const next = [...order];
  stored.forEach((code, index) => {
    if (!order.includes(code)) next.splice(index, 0, code);
  });
  return next;
}

// Sections outside SiteModule can be hidden without deleting their contents.
export const extraBlockCodes = ["CALENDAR", "WELCOME", "GALLERY", "WISHLIST", "COORDINATOR", "FAQ", "FOOTER"] as const;
export type ExtraBlockCode = (typeof extraBlockCodes)[number];

export const defaultThanks = "Вспоминаем нашу свадьбу и улыбаемся. Спасибо, что так радовались за нас!";
export const legacyThanks = "Спасибо, что разделили с нами этот день. Мы собрали здесь фотографии, к которым хочется возвращаться снова и снова.";

export const storyLimit = 1000;
export const eventIconCodes = ["vows", "welcome", "dinner", "dance", "cake", "photo", "travel", "flowers", "party", "heart", "neutral", "none"] as const;
export type EventIconCode = typeof eventIconCodes[number];

export type TimelineEvent = {
  icon?: EventIconCode;
  id: string;
  time: string;
  title: string;
};

export const premiumFeatureCodes = [
  "PREMIUM_STYLE",
  "RSVP_AUTOMATION",
  "PERSONALIZATION",
  "PREMIUM_MEDIA",
] as const;
export type PremiumFeatureCode = (typeof premiumFeatureCodes)[number];

export type TelegramProfile = {
  telegramId: string;
  chatId: string;
  name: string;
} | null;

export const guestStatuses = ["PENDING", "ACCEPTED", "DECLINED"] as const;
export type GuestStatus = (typeof guestStatuses)[number];

export const alcoholPreferenceCodes = [
  "WINE",
  "CHAMPAGNE",
  "STRONG",
  "NONE",
] as const;
export type AlcoholPreferenceCode = (typeof alcoholPreferenceCodes)[number];

export const transportPreferenceCodes = [
  "TRANSFER",
  "OWN_CAR",
  "SELF",
] as const;
export type TransportPreferenceCode =
  (typeof transportPreferenceCodes)[number];

export const guestTagCodes = ["FAMILY", "FRIENDS", "COLLEAGUES"] as const;
export type GuestTagCode = (typeof guestTagCodes)[number];

export const coupleAttendanceCodes = [
  "BOTH",
  "PRIMARY",
  "PARTNER",
  "NONE",
] as const;
export type CoupleAttendanceCode = (typeof coupleAttendanceCodes)[number];

export type CustomQuestion = {
  id: string;
  title: string;
  type: "TEXT" | "OPTIONS";
  options: string[];
  required?: boolean;
};

export type RsvpQuestionKey =
  | "plusOne"
  | "food"
  | "alcohol"
  | "transport"
  | "music";

export const rsvpLabelKeys = [
  "attendance", "accept", "decline", "couple", "plusOne", "alone", "together", "companion",
  "food", "alcohol", "wine", "champagne", "spirits", "noAlcohol",
  "transport", "transfer", "ownCar", "self", "music",
] as const;
export type RsvpLabelKey = typeof rsvpLabelKeys[number];

export type RsvpQuestionSettings = Record<RsvpQuestionKey, boolean> & {
  mealOptions?: string[] | null;
  labels?: Partial<Record<RsvpLabelKey, string>>;
};

export const personalLetterLimit = 1000;

export type GuestResponse = {
  id: string;
  name: string;
  phone: string;
  status: GuestStatus;
  magicToken: string | null;
  invitationUrl: string | null;
  inviteLanguage?: LanguageCode | null;
  foodPreference: string;
  partnerFoodPreference: string;
  drinks: string;
  alcoholPreferences: AlcoholPreferenceCode[];
  needsTransport: boolean;
  transportPreference: TransportPreferenceCode | null;
  hasPlusOne: boolean;
  plusOneName: string;
  musicRequest: string;
  isCouple: boolean;
  partnerName: string;
  salutation?: string | null;
  personalLetter?: string | null;
  attendanceChoice: CoupleAttendanceCode | null;
  tags: GuestTagCode[];
  customAnswers: Record<string, string>;
  customAnswerDetails?: Array<{ id: string; title: string | null; value: string; archived?: boolean }>;
  respondedAt: string;
};

export type PersonalizedGuest = Pick<
  GuestResponse,
  "id" | "name" | "status" | "isCouple" | "partnerName" | "salutation" | "personalLetter"
> & {
  magicToken: string;
};

export type WishlistItem = {
  id: string;
  title: string;
  url: string;
  type: "ITEM" | "EXPERIENCE";
};

export const dressColorLimit = 8;

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const photoMaskCodes = ["RECTANGLE", "ARCH", "OVAL"] as const;
export type PhotoMaskCode = (typeof photoMaskCodes)[number];

export const cardStyleCodes = [
  "PLAIN",
  "ROUNDED",
  "SHARP",
  "GLASS",
  "LIQUID",
  "FLOATING",
  "AURORA",
  "EDITORIAL",
  "SILK",
  "MONOGRAM",
] as const;
export type CardStyleCode = (typeof cardStyleCodes)[number];

export const languageCodes = ["RU", "EN", "ZH"] as const;
export type LanguageCode = (typeof languageCodes)[number];

export type CrewTimingItem = {
  id: string;
  time: string;
  description: string;
  contactPerson: string;
};

export const packageCodes = ["BASIC", "INTERACTIVE", "PREMIUM"] as const;
export type PackageCode = (typeof packageCodes)[number];

export type WeddingBuilderData = {
  status?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  draftVersion?: string;
  hiddenBlocks?: ExtraBlockCode[];
  siteId?: string;
  slug?: string;
  isPremium: boolean;
  removeBranding: boolean;
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  ceremonyTime: string;
  venueName: string;
  venueAddress: string;
  mapLatitude: number | null;
  mapLongitude: number | null;
  currentTheme: ThemeCode;
  designPolicy?: typeof tieredDesignPolicy;
  russianEdition?: "SUMMER" | "BOOK";
  minimalEdition?: "ALBUM";
  designTheme: DesignThemeOption | null;
  decorativeAsset: MediaAssetOption | null;
  platformContent: PlatformContentConfig;
  fontCode: FontCode;
  coverFont?: FontCode | null;
  coverLayout?: CoverLayoutCode;
  photoComposer?: PhotoComposer;
  casketCrop?: CoverCrop;
  casketMobileCrop?: CoverCrop;
  coverFocusDesktop?: CoverFocus | null;
  coverFocusMobile?: CoverFocus | null;
  calendarStyle?: CalendarStyleCode;
  timerStyle?: CountdownStyleCode;
  customFont: CustomFontOption | null;
  blockOrder: ContentBlockCode[];
  blockHeadings?: BlockHeadings;
  moduleVisibility: Record<BuilderModule, boolean>;
  musicTrack: string | null;
  musicTrackUrl: string | null;
  musicTrackTitle: string | null;
  customMusicDataUrl: string | null;
  customMusicName: string | null;
  countdownTitle: string;
  countdownStyle: CountdownStyleCode;
  timelineEvents: TimelineEvent[];
  colorPalette: string[];
  premiumFeatures: Record<PremiumFeatureCode, boolean>;
  selectedPackage: PackageCode;
  telegramProfile: TelegramProfile;
  guests: GuestResponse[];
  heroImageDesktop: string | null;
  heroImageMobile: string | null;
  coverPhoto: string | null;
  templateLayout?: import("@/invitations/kadr/layout").Layout;
  templateLayouts?: Record<string,import("@/invitations/kadr/layout").Layout>;
  stripPhotos?: string[];
  galleryPhotos: string[];
  galleryFocus?: GalleryFocus[];
  storyText?: string;
  venuePhoto?: string | null;
  footerPhoto?: string | null;
  dressMoodboard: string[];
  faqItems: FaqItem[];
  giftPaymentLink: string;
  giftQrCode: string | null;
  coordinatorName: string;
  coordinatorRole: string;
  coordinatorText?: string;
  coordinatorPhoto: string | null;
  coordinatorTelegram: string;
  coordinatorWhatsapp: string;
  coordinatorPhone: string;
  coordinatorMapLink: string;
  photoMask: PhotoMaskCode;
  cardStyle: CardStyleCode;
  pinCode: string;
  isPrivate: boolean;
  language: LanguageCode;
  crewTimings: CrewTimingItem[];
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
  rsvpQuestionSettings: RsvpQuestionSettings;
  customQuestions: CustomQuestion[];
};
