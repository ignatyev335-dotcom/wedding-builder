import type { WeddingBuilderData } from "@/entities/wedding/model";
import { answered, guestVenue, guestWishes, hasTransfer } from "@/entities/wedding/guest-sections";
import { afterWedding, ceremonyStart, invitationDay } from "@/features/constructor/ui/theme/invitation-time";
import { hasCoverPhoto } from "@/features/constructor/lib/cover-photo";
import { separateCalendar } from "@/invitations/presets";
import { guestRsvpSettings } from "@/entities/wedding/questionnaire";

export type ReviewBlock = "HERO" | "COVER" | "MAP" | "TIMELINE" | "TRANSFER" | "WISHLIST"
  | "FAQ" | "COORDINATOR" | "RSVP" | "POST_WEDDING";
type Review = { block:ReviewBlock; label:string; note:string; attention?:boolean };
const shortDate = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});

export function publicationChecks(d: WeddingBuilderData, now = Date.now()) {
  const items: Review[] = [];
  if (d.postWeddingMode || (d.postWeddingAutoEnabled && afterWedding(d.weddingDate, now))) {
    const noAlbum = d.postWeddingPhotoUrl.trim() && !d.postWeddingHeroImage;
    items.push({block:"POST_WEDDING",label:"После свадьбы",attention:!!noAlbum,
      note:noAlbum ? "Без фотографии ссылка на альбом скрыта" : d.postWeddingHeroImage ? "Благодарность с фотографией" : "Только благодарность"});
    return items;
  }
  const day = invitationDay(d.weddingDate);
  const valid = day && d.ceremonyTime && ceremonyStart(d.weddingDate,d.ceremonyTime);
  const past = !!valid && afterWedding(d.weddingDate, now);
  const pair = [d.partnerOneName,d.partnerTwoName].map(name=>name.trim());
  items.push({block:"HERO",label:pair.every(Boolean) ? pair.join(" и ") : "Имена и дата",
    note:!pair.every(Boolean) ? "Укажите оба имени" : !valid || !day ? "Уточните дату и время" :
      (past ? "Дата уже прошла · " : "") + shortDate.format(day) + " в " + d.ceremonyTime.slice(0,5),
    attention:!valid || past || !pair.every(Boolean)});
  if (!separateCalendar(d)) return items;

  const on = d.moduleVisibility;
  const content = d.platformContent;
  items.push({block:"COVER",label:"Обложка",note:hasCoverPhoto(d) ? "С вашей фотографией" : "Без фотографии"});
  if (on.MAP && content.mapEnabled) {
    const {name,address,pin,visible} = guestVenue(d);
    items.push({block:"MAP",label:"Место встречи",attention:!address && !pin,
      note:!visible ? "Нет адреса. Раздел пока скрыт" : !address && !pin ? "Нет адреса для маршрута" :
        [name, address || "Точка на карте"].filter(Boolean).join(" · ")});
  }
  if (on.TIMELINE && content.timelineEnabled) {
    const events = d.timelineEvents.filter(event=>event.title.trim());
    const first = events[0];
    const incomplete = events.length !== d.timelineEvents.length;
    items.push({block:"TIMELINE",label:"Программа дня",attention:!first || incomplete,
      note:!first ? "Без событий раздел скрыт" : incomplete ? "События без названия скрыты" :
        first.time + " · " + first.title + (events.length>1 ? " и ещё " + (events.length-1) : "")});
  }
  const wishes = guestWishes(d);
  if (!d.hiddenBlocks?.includes("WISHLIST") && wishes.visible) {
    items.push({block:"WISHLIST",label:"Наши пожелания",
      note:wishes.text || wishes.flowers || wishes.items[0]?.title || "Список подарков"});
  }
  if (on.TRANSFER && !hasTransfer(d)) items.push({block:"TRANSFER",label:"Трансфер",attention:true,note:"Нет деталей поездки. Раздел скрыт"});
  if (!d.hiddenBlocks?.includes("FAQ") && d.faqItems.some(q=>!answered(q) && (q.question.trim() || q.answer.trim()))) {
    items.push({block:"FAQ",label:"Частые вопросы",attention:true,note:"Незаконченные вопросы скрыты"});
  }
  if (!d.hiddenBlocks?.includes("COORDINATOR") && !d.coordinatorName.trim()) {
    items.push({block:"COORDINATOR",label:"Координатор",attention:true,note:"Без имени контакты скрыты"});
  }
  if (on.RSVP && content.rsvpEnabled) {
    const options = guestRsvpSettings(d.rsvpQuestionSettings, true);
    const topics = ["Участие",options.plusOne && "спутник",options.food && "меню",options.alcohol && "напитки",
      options.transport && "трансфер",options.music && "музыка"].filter(Boolean);
    items.push({block:"RSVP",label:"Анкета гостей",note:topics.join(", ")});
  }
  return items;
}
