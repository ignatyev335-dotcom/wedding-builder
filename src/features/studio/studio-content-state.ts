import type { ContentBlockCode, WeddingBuilderData } from "@/entities/wedding/model";
import { blockEnabled } from "./sections";

// The toggle is an author's preference. Some sections still need content
// before InvitationPreview can render them; opening them must not toggle them.
export function sectionNote(v: WeddingBuilderData, code: ContentBlockCode, previewSections?: readonly string[]) {
  if (!blockEnabled(v, code)) return "Скрыт от гостей";
  if (previewSections?.includes(code)) return null;
  if ((code !== "GALLERY" || v.currentTheme === "EDITORIAL") && previewSections?.includes("POST_WEDDING")) return "Скрыт после свадьбы";
  if (code === "GALLERY" && !v.galleryPhotos.length) {
    if (v.currentTheme !== "EDITORIAL") return "Появится с первым фото";
    if (!v.storyText?.trim()) return "Добавьте фото или напишите историю";
  }
  if (code === "FAQ" && !v.faqItems.length) return "Появится с первым вопросом";
  if (code === "COORDINATOR" && !v.coordinatorName.trim()) return "Появится после ввода имени";
  if (code === "WISHLIST" && !v.wishlistText && !v.wishlistItems.length && !v.noFlowersEnabled) {
    return "Добавьте пожелание или подарок";
  }
  return previewSections ? "Не виден в приглашении" : null;
}

export function sectionSummary(v: WeddingBuilderData, code: ContentBlockCode) {
  switch (code) {
    case "WELCOME": return v.invitationText.trim() || "Добавьте обращение к гостям";
    case "GALLERY": return v.currentTheme === "EDITORIAL" && v.storyText?.trim()
      ? v.galleryPhotos.length ? "История и фото: " + v.galleryPhotos.length : "История без фото"
      : "Фотографий: " + v.galleryPhotos.length;
    case "COUNTDOWN": return v.currentTheme === "EDITORIAL" && v.photoComposer?.edition === "HYDRANGEA"
      ? "Календарь здесь, таймер в конце" : v.countdownTitle;
    case "TIMELINE": {
      const first = v.timelineEvents[0];
      if (!first) return "Добавьте событие";
      if (v.timelineEvents.length > 1) return [first.time, "Событий: " + v.timelineEvents.length].filter(Boolean).join(" · ");
      return [first.time, first.title].filter(Boolean).join(" · ") || "Укажите время и событие";
    }
    case "DRESS_CODE": return "Палитра и примеры образов";
    case "MAP": return v.venueName && v.venueName !== "Место проведения"
      ? v.venueName : v.venueAddress || "Адрес сообщим позже";
    case "TRANSFER": return [v.transferTime, v.transferMeetingPoint].filter(Boolean).join(" · ")
      || v.transferDescription.trim() || "Детали сообщим позже";
    case "WISHLIST": return v.wishlistText.trim() || v.wishlistItems[0]?.title || "Просьба прийти без цветов";
    case "COORDINATOR": return v.coordinatorName;
    case "FAQ": return v.faqItems[0]?.question || "Вопросы и ответы";
    case "RSVP": {
      const { plusOne, food, alcohol, transport, music } = v.rsvpQuestionSettings;
      return ["Участие", plusOne && "спутник", food && "меню", alcohol && "напитки",
        transport && "трансфер", music && "музыка", v.customQuestions.length > 0 && "свои вопросы"].filter(Boolean).join(", ");
    }
  }
}
