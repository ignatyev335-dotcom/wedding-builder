import { defaultThanks, legacyThanks, cleanHeadings, normalizeBlockOrder, type PersonalizedGuest, type WeddingBuilderData } from "@/entities/wedding/model";
import { contentBlockCodes } from "@/entities/wedding/model";
import { designOrder } from "@/invitations/presets";
import { desktopOrder } from "@/invitations/desktop";
import { coordinatorNumber } from "@/entities/wedding/coordinator";
import { cropFit, cropPosition, cropZoom, type CoverCrop } from "@/features/constructor/lib/photo-composer";
import type { coverSources } from "@/features/constructor/lib/cover-sources";
import { giftDestination } from "@/features/constructor/ui/theme/guest-flow";
import { ceremonyStart } from "@/features/constructor/ui/theme/invitation-time";
import type { Chapter, Invitation, Portrait } from "./contract";

function portrait(url?: string | null, crop?: CoverCrop): Portrait | undefined {
  return url ? { url, position: crop ? cropPosition(crop) : "50% 50%", zoom: cropZoom(crop), fit: cropFit(crop) } : undefined;
}

export function toInvitation(d: WeddingBuilderData, cover: ReturnType<typeof coverSources>,
  guest: PersonalizedGuest | null, question: string, after: boolean, demo: boolean): Invitation {
  const { platformContent: platform, moduleVisibility: on, hiddenBlocks: hidden } = d;
  const schedule = d.timelineEvents.filter(event => event.title.trim()).map(({time,title,icon})=>({time,title,icon}));
  const faq = d.faqItems.filter(item => item.question.trim() || item.answer.trim()).map(({question,answer})=>({question,answer}));
  const flowers = d.noFlowersEnabled ? d.noFlowersText : "";
  const story = d.currentTheme === "EDITORIAL" && !after && !hidden?.includes("GALLERY") ? d.storyText?.trim() : undefined;
  const visible: Record<Chapter, boolean> = {
    WELCOME: platform.greetingEnabled && !hidden?.includes("WELCOME"),
    GALLERY: !hidden?.includes("GALLERY") && !!(d.galleryPhotos.length || story),
    COUNTDOWN: on.COUNTDOWN && !!ceremonyStart(d.weddingDate,d.ceremonyTime),
    TIMELINE: platform.timelineEnabled && on.TIMELINE && schedule.length > 0,
    DRESS_CODE: platform.dressCodeEnabled && on.DRESS_CODE && !!(d.colorPalette.length || d.dressMoodboard.length),
    MAP: platform.mapEnabled && on.MAP,
    TRANSFER: on.TRANSFER,
    WISHLIST: !hidden?.includes("WISHLIST") && !!(d.wishlistText || flowers || d.wishlistItems.length),
    COORDINATOR: !hidden?.includes("COORDINATOR") && !!d.coordinatorName.trim(),
    FAQ: !hidden?.includes("FAQ") && faq.length > 0,
    RSVP: platform.rsvpEnabled && on.RSVP,
  };
  const names = guest ? [guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" и ") : "";
  const thankYouOnly = after && d.currentTheme === "EDITORIAL";
  const order = designOrder({...d, blockOrder: normalizeBlockOrder(d.blockOrder)});
  const chapters = thankYouOnly ? [] : order.filter(key => visible[key] && (!after || key === "GALLERY"));
  const edition = d.photoComposer?.edition;
  // Compare before filtering: hiding a moved chapter must not reset a custom layout.
  const useDefault = !after && d.currentTheme === "EDITORIAL" &&
    order.every((key, index) => key === contentBlockCodes[index]);
  const photo = thankYouOnly ? d.postWeddingHeroImage?.trim() : undefined;
  const url = (!thankYouOnly || photo) && d.postWeddingPhotoUrl?.trim();
  return {
    couple: [d.partnerOneName.trim(), d.partnerTwoName.trim()],
    date: d.weddingDate, startsAt: ceremonyStart(d.weddingDate,d.ceremonyTime),
    ...(!thankYouOnly && edition === "KADR" && {
      strip: [d.heroImageDesktop || d.coverPhoto || d.heroImageMobile, ...(d.stripPhotos ?? [])]
        .slice(0, 3).map((src,i) => portrait(src, d.photoComposer?.stripCrops?.[i])).filter((p): p is Portrait => !!p),
    }),
    portrait: thankYouOnly ? portrait(photo) : portrait(cover.photo,cover.casketCrop),
    mobilePortrait: thankYouOnly ? undefined : portrait(cover.mobilePhoto,cover.casketMobileCrop),
    headings: cleanHeadings(d.blockHeadings),
    greeting: guest?.salutation || names || d.blockHeadings?.WELCOME?.trim() || (demo ? "Дорогие Анна и Илья!" : "Дорогие гости!"),
    message: d.invitationText.trim() || "Приглашаем вас разделить с нами день нашей свадьбы!",
    countdown: d.countdownTitle || "До нашей встречи",
    gallery: !thankYouOnly && visible.GALLERY ? d.galleryPhotos : [],
    storyText: story || undefined,
    schedule, faq, question,
    venue: { name:d.venueName, address:d.venueAddress, photo:d.venuePhoto },
    travel: { time:d.transferTime, from:d.transferMeetingPoint, details:d.transferDescription },
    dress: { colors:d.colorPalette, photos:d.dressMoodboard },
    wishes: { text:d.wishlistText, flowers, gifts:d.wishlistItems.map(item=>({
      title:item.title || "Подарок", href:giftDestination(item,d.giftPaymentLink),
    })) },
    contact: { name:d.coordinatorName, role:d.coordinatorRole, photo:d.coordinatorPhoto,
      phone:demo ? undefined : coordinatorNumber(d.coordinatorPhone) },
    chapters,
    desktopChapters: useDefault && (edition === "SVET" || edition === "WIND" || edition === "GARDEN" || edition === "UZOR7" || edition === "SEA" || edition === "MEADOW" || edition === "LIMONAIA" || edition === "ORANGERIE" || edition === "FLASH" || edition === "ZEMLYANIKA")
      ? desktopOrder[edition].filter(key => visible[key]) : undefined,
    thanks: after ? { text:thankYouOnly && d.postWeddingThankYouText === legacyThanks ? defaultThanks : d.postWeddingThankYouText, url:url && /^https?:\/\//i.test(url) ? url : undefined } : undefined,
    signature:d.removeBranding ? undefined : platform.footerText,
  };
}
