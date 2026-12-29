import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { vowOrder } from "@/invitations/presets";

const photo = (name: string) => "/invitations/vow/" + name + ".webp";

// Only the showcase receives these photos and lines. A new invitation starts on bare stationery.
export function vowDemo(base: WeddingBuilderData): WeddingBuilderData {
  return {
    ...base, slug: "do-vstrechi-demo", partnerOneName: "Михаил", partnerTwoName: "София",
    photoComposer: {
      ...newPhotoStudioComposer, edition: "VOW", soundtrack: true,
      vowLines: ["На первое свидание я опоздала минут на двадцать", "А я пришёл на полчаса раньше. С ландышами"],
    },
    coverPhoto: photo("bride"), heroImageDesktop: photo("bride"), heroImageMobile: null,
    stripPhotos: [photo("groom"), photo("couple")],
    weddingDate: "2027-05-29", ceremonyTime: "16:00", countdownTitle: "До свадьбы осталось",
    blockOrder: [...vowOrder], moduleVisibility: { ...base.moduleVisibility, TRANSFER: true },
    blockHeadings: { WELCOME: "Аня и Лёша!", TIMELINE: "В этот день", RSVP: "Кто придёт?" },
    invitationText: "Вы первыми узнали о нашей помолвке. Будьте рядом и в тот день, когда мы скажем друг другу «да».",
    galleryPhotos: ["story-1", "story-2", "story-3", "story-4"].map(photo),
    storyText: "Кофе давно остыл, а расходиться не хотелось. Мы сели в первый попавшийся трамвай и доехали до конечной. С тех пор каждый май повторяем этот маршрут.",
    timelineEvents: [
      { id: "garden", time: "15:30", title: "Собираемся в саду у оранжереи", icon: "welcome" },
      { id: "vows", time: "16:00", title: "Говорим друг другу «да»", icon: "vows" },
      { id: "table", time: "17:00", title: "Ужин, тосты и семейные истории", icon: "dinner" },
      { id: "waltz", time: "20:00", title: "Первый танец и вечеринка", icon: "dance" },
    ],
    colorPalette: ["#a2a57a", "#e7d4b8", "#cc9484", "#705143", "#414630"],
    dressMoodboard: ["outfit-1", "outfit-2"].map(photo),
    venuePhoto: photo("venue"), venueName: "Большая каменная оранжерея",
    venueAddress: "Москва, усадьба Кусково, улица Юности, 2", mapLatitude: null, mapLongitude: null,
    transferTime: "14:30", transferMeetingPoint: "У выхода № 1 из метро «Новогиреево»",
    transferDescription: "Ищите у автобуса Дашу с букетиком ландышей. В полночь мы отвезём вас обратно к метро.",
    wishlistText: "Напишите нам на открытке, каким вы помните день нашего знакомства. Прочитаем за завтраком на следующий день.",
    noFlowersEnabled: true, noFlowersText: "Цветы можно оставить в саду. У нас уже есть тот самый букет.",
    wishlistItems: [], coordinatorName: "Дарья", coordinatorPhoto: photo("darya"), coordinatorRole: "Координатор",
    coordinatorText: "Даша встретит вас в саду, подскажет дорогу и поможет устроить сюрприз.",
    faqItems: [
      { id: "rain", question: "Что если пойдёт дождь?", answer: "Тогда встретимся сразу в оранжерее. Там тепло и светло даже в пасмурный день." },
      { id: "pictures", question: "Можно снимать церемонию?", answer: "Оставьте эти несколько минут нашему фотографу. Нам хочется видеть ваши лица. На ужине будем рады любым снимкам!" },
      { id: "album", question: "Как увидеть фотографии?", answer: "Сохраните эту ссылку. После свадьбы здесь появится наш альбом." },
    ],
  };
}
