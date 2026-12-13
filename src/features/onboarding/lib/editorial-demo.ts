import type { BuilderModule, WeddingBuilderData } from "@/entities/wedding/model";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { defaultPlatformContent } from "@/features/constructor/lib/platform-content";

export function makeEditorialDemo(theme: EditorialTheme): WeddingBuilderData {
  const modules: BuilderModule[] = ["RSVP", "DRESS_CODE", "TIMELINE", "TRANSFER", "MAP", "COUNTDOWN"];
  const selected = new Set<BuilderModule>(modules.filter((module) => module !== "TRANSFER"));
  const editorialImage = theme.code === "EDITORIAL"
    ? "/vowly/editorial-couple.webp" : null;

  const garden = theme.code === "BOTANICAL";
  const film = theme.code === "EDITORIAL";
  const start = garden ? "15:00" : film ? "18:00" : "17:00";
  const itinerary = garden
    ? [["15:00", "Лимонад в тени лип"], ["15:45", "Церемония в саду"], ["16:30", "Прогулка и общая фотография"], ["18:00", "Ужин на веранде"]]
    : film
      ? [["18:00", "Аперитив и первые кадры"], ["18:40", "Обмен клятвами"], ["19:30", "Ужин при свечах"], ["21:00", "Первый танец"]]
      : [["17:00", "Встреча за бокалом игристого"], ["17:30", "Обмен кольцами"], ["18:15", "Семейный ужин"], ["21:30", "Свадебный торт"]];
  const chapters: WeddingBuilderData["blockOrder"] = garden
    ? ["MAP", "TIMELINE", "DRESS_CODE", "COUNTDOWN"]
    : film
      ? ["TIMELINE", "COUNTDOWN", "DRESS_CODE", "MAP"]
      : ["COUNTDOWN", "TIMELINE", "MAP", "DRESS_CODE"];

  return {
    isPremium: false,
    removeBranding: false,
    siteId: "quiz-draft",
    slug: "preview",
    partnerOneName: theme.code === "EDITORIAL" ? "Алиса" : theme.code === "BOTANICAL" ? "Мира" : "Анна",
    partnerTwoName: theme.code === "EDITORIAL" ? "Даниил" : theme.code === "BOTANICAL" ? "Лев" : "Михаил",
    weddingDate: "2027-08-14",
    ceremonyTime: start,
    venueName: garden ? "Парк «Кусково»" : film ? "Царицыно" : "Усадьба «Кусково»",
    venueAddress: film ? "Москва, Дольская улица, 1" : "Москва, улица Юности, 2",
    mapLatitude: null,
    mapLongitude: null,
    currentTheme: theme.code,
    designTheme: null,
    decorativeAsset: null,
    platformContent: defaultPlatformContent,
    fontCode: "PLAYFAIR",
    customFont: null,
    blockOrder: [...chapters, "TRANSFER", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"],
    moduleVisibility: Object.fromEntries(
      modules.map((module) => [module, selected.has(module)]),
    ) as Record<BuilderModule, boolean>,
    musicTrack: null,
    musicTrackUrl: theme.music.url,
    musicTrackTitle: theme.music.title,
    customMusicDataUrl: null,
    customMusicName: null,
    countdownTitle: "До свадьбы осталось",
    countdownStyle: "MINIMAL",
    timelineEvents: itinerary.map(([time, title], i) => ({ id: "part-" + i, time, title })),
    colorPalette: garden
      ? ["#f1dfaa", "#d9a586", "#bd7952", "#acb688", "#4d6549"]
      : film
        ? ["#121211", "#393634", "#978168", "#e7d6b8", "#f7f3eb"]
        : ["#541322", "#802839", "#c79d91", "#d5bba0", "#f0e2d0"],
    premiumFeatures: {
      PREMIUM_STYLE: false,
      RSVP_AUTOMATION: false,
      PERSONALIZATION: false,
      PREMIUM_MEDIA: false,
    },
    selectedPackage: "BASIC",
    telegramProfile: null,
    guests: [],
    heroImageDesktop: editorialImage,
    heroImageMobile: editorialImage,
    coverPhoto: editorialImage,
    galleryPhotos: [],
    dressMoodboard: [],
    faqItems: [
      {
        id: "arrival", question: "Во сколько лучше приехать?",
        answer: "Будем встречать вас с " + start + ". Если приедете пораньше, можно прогуляться по парку.",
      },
      {
        id: "clothes", question: "Обязательно ли соблюдать палитру?",
        answer: "Нет. Это только подсказка, если вы ещё выбираете наряд. Главное, чтобы вам было удобно.",
      },
    ],
    giftPaymentLink: "",
    giftQrCode: null,
    coordinatorName: "",
    coordinatorRole: "Координатор свадьбы",
    coordinatorPhoto: null,
    coordinatorTelegram: "",
    coordinatorWhatsapp: "",
    coordinatorPhone: "",
    coordinatorMapLink: "",
    photoMask: "RECTANGLE",
    cardStyle: "PLAIN",
    pinCode: "",
    isPrivate: false,
    language: "RU",
    crewTimings: [],
    invitationText: garden
      ? "С первого свидания мы любим долгие прогулки. А в августе хотим пройти по садовой дорожке под руку, стать семьёй и оказаться в объятиях самых близких."
      : film
        ? "На нашей первой общей фотографии мы оба зажмурились от солнца. Следующий важный кадр хочется сделать вместе с вами. Приходите на нашу свадьбу!"
        : "Это письмо для тех, с кем мы делились первыми новостями, собирались за большим столом и засиживались до ночи. Теперь за этим столом мы будем мужем и женой.",
    wishlistText: garden
      ? "Вместо букета привезите нам открытку с вашим любимым маршрутом для прогулки. Мы сложим из них карту наших будущих выходных."
      : film
        ? "Будет здорово, если вы распечатаете любимую фотографию с нами и напишете пару слов на обороте. Вечером соберём из них альбом."
        : "Оставьте нам пару строчек о том, что для вас значит семья. Запечатаем ваши письма и откроем их в первую годовщину.",
    wishlistItems: [],
    noFlowersEnabled: false,
    noFlowersText:
      "Пожалуйста, не дарите нам цветы: мы улетаем в путешествие. Будем рады, если вы замените их бутылочкой любимого вина или книгой.",
    transferDescription:
      "Для вашего удобства мы организуем трансфер до площадки и обратно.",
    transferTime: "14:30",
    transferMeetingPoint: "Центр города",
    postWeddingMode: false,
    postWeddingAutoEnabled: false,
    postWeddingHeroImage: null,
    postWeddingPhotoUrl: "",
    postWeddingThankYouText:
      "Спасибо, что разделили с нами этот день. Мы собрали здесь фотографии, к которым хочется возвращаться снова и снова.",
    rsvpQuestionSettings: {
      plusOne: true,
      food: true,
      alcohol: true,
      transport: true,
      music: true,
    },
    customQuestions: [],
  };
}
