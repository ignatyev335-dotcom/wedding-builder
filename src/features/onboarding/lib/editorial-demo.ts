import { editionForSlug } from "@/invitations/registry";
import { weddingTracks } from "@/features/constructor/lib/wedding-tracks";
import { makeBookDemo } from "@/invitations/russian-book/demo-data";
import { makeDuetDemo } from "@/invitations/duet/demo-data";
import { gardenDemo } from "@/invitations/garden/demo-data";
import { lunaDemo } from "@/invitations/luna/demo-data";
import { bloomDemo } from "@/invitations/bloom/demo-data";
import { lakeDemo } from "@/invitations/lake/demo-data";
import { kissDemo } from "@/invitations/kiss/demo-data";
import { windowsDemo } from "@/invitations/windows/demo-data";
import { tableDemo } from "@/invitations/table/demo-data";
import { vowDemo } from "@/invitations/vow/demo-data";
import { kadrDemo } from "@/invitations/kadr/demo-data";
import { blueDemo } from "@/invitations/blue/demo-data";
import { hydrangeaDemo } from "@/invitations/hydrangea/demo-data";
import { teremDemo } from "@/invitations/terem/demo-data";
import { scarfDemo } from "@/invitations/scarf/demo-data";
import { embossDemo } from "@/invitations/emboss/demo-data";
import { partyDemo } from "@/invitations/party/demo-data";
import { lilacDemo } from "@/invitations/lilac/demo-data";
import { rivieraDemo } from "@/invitations/riviera/demo-data";
import { sweetDemo } from "@/invitations/sweet/demo-data";
import { vinylDemo } from "@/invitations/vinyl/demo-data";
import { svetDemo } from "@/invitations/svet/demo-data";
import { windDemo } from "@/invitations/wind/demo-data";
import { paperDemo } from "@/invitations/paper/demo-data";
import { zemlyanikaDemo } from "@/invitations/zemlyanika/demo-data";
import { flashDemo } from "@/invitations/flash/demo-data";
import { orangerieDemo } from "@/invitations/orangerie/demo-data";
import { seaDemo } from "@/invitations/sea/demo-data";
import { limonaiaDemo } from "@/invitations/limonaia/demo-data";
import { meadowDemo } from "@/invitations/meadow/demo-data";
import { journalDate, newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { defaultCoordinatorText } from "@/entities/wedding/coordinator";
import { initialOrder, separateCalendar, timerTitle } from "@/invitations/presets";
import { defaultThanks, tieredDesignPolicy, type BuilderModule, type WeddingBuilderData } from "@/entities/wedding/model";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import { defaultPlatformContent } from "@/features/constructor/lib/platform-content";

type Direction = {
  names: [string, string]; venue: string; address: string; starts: string;
  chapter: string; dinner: string; copy: string; palette: string[];
};
const directions: Partial<Record<EditorialTheme["code"], Direction>> = {
  MINIMAL: { names: ["Вера", "Андрей"], venue: "Галерея на Волхонке", address: "Москва, Волхонка, 12",
    starts:"16:00", chapter:"Церемония в белом зале", dinner:"Стол на восемь вечера",
    copy:"В этом дне будет всего несколько вещей. Мы, вы, наши слова друг другу и длинный стол. Всё остальное можно оставить за дверью.",
    palette:["#f5f2eb","#ede7db","#b43b2d","#4b4440","#282321"] },
  BOHO: { names:["Таисия","Никита"], venue:"Летний павильон", address:"Московская область, деревня Жуковка",
    starts:"15:30", chapter:"Клятвы под открытым небом", dinner:"Ужин у живого огня",
    copy:"День начнётся на солнце, а закончится у костра. Хочется, чтобы всё было как в тот первый вечер за городом: тепло, долго и без спешки.",
    palette:["#edd0ab","#d8ab80","#b7744f","#8d4b37","#543323"] },
  MODERN: { names:["Полина","Марк"], venue:"Арт-пространство на набережной", address:"Москва, Болотная набережная, 15",
    starts:"17:30", chapter:"Церемония в атриуме", dinner:"Ужин и винил",
    copy:"Нам нравятся города, в которых за новым поворотом ждёт открытие. В этот вечер таким поворотом станет наша свадьба. Встретимся у воды.",
    palette:["#dee8dc","#b8c5bb","#b3bc6d","#58655e","#28362f"] },
  ROMANTIC: { names:["Елизавета","Антон"], venue:"Розовая оранжерея", address:"Москва, проспект Мира, 26",
    starts:"16:30", chapter:"Обещания в оранжерее", dinner:"Десерт и первый вальс",
    copy:"Собираем на один вечер всё, что любим: поздние письма, запах роз после дождя и самых близких людей. Приходите, будем счастливы вас обнять.",
    palette:["#f8e9e9","#f0cbd0","#ca8c9f","#925c70","#562a3d"] },
  CINEMA: { names:["Диана","Артур"], venue:"Зал «Полночь»", address:"Москва, Страстной бульвар, 12",
    starts:"18:30", chapter:"Свет гаснет. Церемония", dinner:"Ночной ужин",
    copy:"У любого любимого фильма есть сцена, которую пересматриваешь. У нас она ещё впереди. Занимайте места поближе: в кадре будут все наши люди.",
    palette:["#141019","#362b3b","#6b535e","#a47c40","#f8e9cd"] },
  PORCELAIN: { names:["Софья","Георгий"], venue:"Дом у пруда", address:"Москва, улица Косыгина, 15",
    starts:"14:30", chapter:"Церемония у воды", dinner:"Ужин на синем фарфоре",
    copy:"Мы давно собираем посуду по одной любимой тарелке. В этот раз соберём за столом всех любимых людей. С радостью ждём вас.",
    palette:["#f6f7f8","#d9e7f2","#a4bedb","#597eae","#234c87"] },
  ALPINE: { names:["Нина","Павел"], venue:"Веранда над рекой", address:"Сочи, село Эстосадок, улица Ачипсинская, 1",
    starts:"15:00", chapter:"Церемония на веранде", dinner:"Ужин в шале",
    copy:"Первый раз мы увидели горы вместе в тумане. Вдруг стало тихо, и всё лишнее ушло. Так мы хотим прожить и этот день: среди гор и рядом с вами.",
    palette:["#eff0e7","#c7d2c2","#8ca191","#5c7666","#294436"] },
  SILK_RIBBON: { names:["Анна","Даниил"], venue:"Усадьба у озера", address:"Москва, улица Юности, 2", starts:"15:00",
    chapter:"Клятвы на веранде", dinner:"Свечи и семейный ужин",
    copy:"В этом дне будет всё, что мы любим: долгие объятия, свет на воде и разговоры за одним столом. Очень хотим провести его рядом с вами.", palette:["#f5e4e3","#ddb1b4","#a76679","#7a3d50","#4b2334"] },
  PEARL: { names:["Кира","Роман"], venue:"Белый зал", address:"Москва, Кусковский парк", starts:"16:30",
    chapter:"Церемония в Белом зале", dinner:"Игристое и первый танец",
    copy:"Нам хочется совсем простого праздника: тихо сказать друг другу «да», а потом долго смеяться вместе с близкими. Ждём вас.", palette:["#faf8ee","#e8e1d2","#bda993","#958267","#665244"] },
  CITRUS: { names:["Лилия","Тимур"], venue:"Вилла в саду", address:"Сочи, Курортный проспект, 74", starts:"15:30",
    chapter:"Церемония в тени сада", dinner:"Ужин на длинной террасе",
    copy:"Будет лимонад, свечи, открытые окна и длинный летний вечер. Мы давно мечтали собрать всех вас за одним столом.", palette:["#f4eccd","#f0d477","#c4ce8d","#7a946e","#395847"] },
  VELVET: { names:["Виктория","Эмиль"], venue:"Камерный зал", address:"Москва, Петровка, 25", starts:"18:00",
    chapter:"Клятвы при свечах", dinner:"Ужин, винил и медленный танец",
    copy:"Вечер, который хочется провести без спешки. Дорогие нам голоса, свечи и музыка. Спасибо, что сможете разделить его с нами.", palette:["#f2dfc1","#c69a72","#935c68","#663144","#35212c"] },
  FOLK: { names:["Варвара","Степан"], venue:"Кремль в Измайлово", address:"Москва, Измайловское шоссе, 73Ж", starts:"17:00",
    chapter:"Клятвы и обмен кольцами", dinner:"Ужин, концерт и танцы",
    copy:"Наше первое лето началось за чаем на крыльце. Степан принёс пирог, а я попросила рецепт. В первую субботу сентября испечём его уже вместе и позовём вас за наш семейный стол.",
    palette:["#f2dfbd","#bc342f","#791b21","#73533b","#4c5033"] },
  FOLK_BLOOM: { names:["Пелагея","Артём"], venue:"Усадьба Кусково", address:"Москва, улица Юности, 2", starts:"16:30",
    chapter:"Клятвы в розовом саду", dinner:"Свечи, ужин и первый вальс",
    copy:"В первое лето Артём приносил мне по одной розе, пока на полке не перестали помещаться вазы. В августе мы хотим собрать за одним столом всех, кто видел, как всё это началось.",
    palette:["#2b111b","#6d2039","#ac425c","#d29583","#e6bd77"] },
  FOLK_FROST: { names:["Таисия","Михаил"], venue:"Усадьба Царицыно", address:"Москва, Дольская улица, 1", starts:"15:00",
    chapter:"Обещания при свете фонарей", dinner:"Ужин и танцы, пока за окном снег",
    copy:"Мы познакомились в самый снежный вечер года. Пока ждали трамвай, снег занёс наши следы. В феврале хотим снова собраться в тепле и отметить начало нашей семьи с вами.",
    palette:["#203f54","#42617c","#899eae","#c9d6dd","#eef4f7"] },
  FOLK_LINEN: { names:["Лада","Глеб"], venue:"Музей-заповедник «Абрамцево»", address:"Московская область, село Абрамцево, Музейная улица, 1", starts:"15:30",
    chapter:"Церемония на лугу", dinner:"Летний стол и песни под гитару",
    copy:"У бабушки хранилось льняное полотенце, которое она вышила к своей свадьбе. Мы постелим его на семейный стол и хотим, чтобы за этим столом были вы.",
    palette:["#6d352e","#964449","#c9825f","#b4a484","#f3e5cf"] },
  BLOSSOM: { names:["Мария","Илья"], venue:"Садовая оранжерея", address:"Москва, проспект Мира, 26", starts:"16:00",
    chapter:"Церемония среди цветов", dinner:"Ужин и открытки гостям",
    copy:"Когда мы встретились, цвели яблони. Теперь хотим снова остановиться под ветками, только уже вместе с вами.", palette:["#f8eaec","#e7bdc9","#ce97ab","#9a777e","#59664d"] },
};

export function demoCoverPhoto(theme: EditorialTheme): string | null {
  return demoPortraitFor(theme.code);
}

const demoScores: Partial<Record<EditorialTheme["slug"], string>> = {
  "in-frame": "vowly-journal-promise",
  "evening-fields": "vowly-suite-valley",
  "limoni-amalfi": "vowly-suite-canal",
  "krasny-uzor": "vowly-suite-lanterns",
  "granatovy-sad": "vowly-suite-june",
  "more-na-dvoih": "vowly-suite-waves",
  oranzhereya: "vowly-journal-waltz",
  "bumazhnaya-skazka": "vowly-suite-keepsake",
  zemlyanika: "vowly-suite-pears",
  vspyshka: "vowly-suite-stairs",
  "reznoy-terem": "vowly-suite-honey",
  "alyy-platok": "vowly-suite-air",
  "beloe-tisnenie": "vowly-suite-snow",
  "svadebnaya-vecherinka": "vowly-suite-skyline",
  veter: "vowly-suite-horizon",
  "do-vstrechi": "vowly-suite-dew",
  "vashe-mesto": "vowly-suite-june",
  "okna-naprotiv": "vowly-suite-honey",
  gorko: "vowly-suite-canal",
  "dva-lebedya": "vowly-suite-valley",
  // BLOOM and LUNA use Sunrise recordings selected by their themes.
  "eshche-kadr": "vowly-suite-ribbon",
  "na-povtore": "vowly-suite-hush",
  "golubaya-gortenziya": "vowly-suite-keepsake",
  "mayskaya-siren": "vowly-suite-pears",
  "siniy-chas": "vowly-suite-lanterns",
  "barhatny-sezon": "vowly-suite-horizon",
  sladko: "vowly-suite-terrace",
  svet: "vowly-suite-candle",
};

export function makeEditorialDemo(theme: EditorialTheme): WeddingBuilderData {
  const demo = sampleFor(theme);
  if (!separateCalendar(demo)) return demo;
  return {...demo, blockOrder:initialOrder(demo.photoComposer?.edition), countdownTitle:timerTitle(demo.countdownTitle)};
}

function sampleFor(theme: EditorialTheme): WeddingBuilderData {
  const score = weddingTracks.find(track => track.id === demoScores[theme.slug]);
  const modules: BuilderModule[] = ["RSVP", "DRESS_CODE", "TIMELINE", "TRANSFER", "MAP", "COUNTDOWN"];
  const selected = new Set<BuilderModule>(modules.filter((module) => module !== "TRANSFER" || theme.code === "FOLK"));
  const editorialImage = demoCoverPhoto(theme);


  const direction = directions[theme.code];
  const garden = theme.code === "BOTANICAL";
  const film = theme.code === "EDITORIAL";
  const start = direction?.starts ?? (garden ? "15:00" : film ? "18:00" : "17:00");
  const itinerary = direction ? [[start, "Сбор гостей"], [start >= "18:00" ? "19:00" : "18:00", direction.chapter], ["20:00", direction.dinner]] : garden
    ? [["15:00", "Лимонад в тени лип"], ["15:45", "Церемония в саду"], ["16:30", "Прогулка и общая фотография"], ["18:00", "Ужин на веранде"]]
    : film
      ? [["18:00", "Аперитив и первые кадры"], ["18:40", "Обмен клятвами"], ["19:30", "Ужин при свечах"], ["21:00", "Первый танец"]]
      : [["17:00", "Встреча за бокалом игристого"], ["17:30", "Обмен кольцами"], ["18:15", "Семейный ужин"], ["21:30", "Свадебный торт"]];
  const chapters: WeddingBuilderData["blockOrder"] = garden
    ? ["MAP", "TIMELINE", "DRESS_CODE", "COUNTDOWN"]
    : film
      ? ["TIMELINE", "COUNTDOWN", "DRESS_CODE", "MAP"]
      : ["COUNTDOWN", "TIMELINE", "MAP", "DRESS_CODE"];

  const demo: WeddingBuilderData = {
    isPremium: false,
    removeBranding: false,
    siteId: "quiz-draft",
    slug: "preview",
    partnerOneName: direction?.names[0] ?? (film ? "Алиса" : garden ? "Мира" : "Анна"),
    partnerTwoName: direction?.names[1] ?? (film ? "Даниил" : garden ? "Лев" : "Михаил"),
    weddingDate: ({
      FOLK: "2027-09-04", FOLK_BLOOM: "2027-08-21", FOLK_FROST: "2027-02-20", FOLK_LINEN: "2027-07-17",
    } as Partial<Record<EditorialTheme["code"], string>>)[theme.code] ?? "2027-08-14",
    ceremonyTime: itinerary[1][0],
    venueName: direction?.venue ?? (garden ? "Парк «Кусково»" : film ? "Царицыно" : "Усадьба «Кусково»"),
    venueAddress: direction?.address ?? (film ? "Москва, Дольская улица, 1" : "Москва, улица Юности, 2"),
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
    musicTrackUrl: score?.fileUrl ?? theme.music.url,
    musicTrackTitle: score?.title ?? theme.music.title,
    customMusicDataUrl: null,
    customMusicName: null,
    countdownTitle: "До свадьбы осталось",
    countdownStyle: "MINIMAL",
    timerStyle: "AUTO",
    timelineEvents: itinerary.map(([time, title], i) => ({ id: "part-" + i, time, title })),
    colorPalette: direction?.palette ?? (garden
      ? ["#f1dfaa", "#d9a586", "#bd7952", "#acb688", "#4d6549"]
      : film
        ? ["#121211", "#393634", "#978168", "#e7d6b8", "#f7f3eb"]
        : ["#541322", "#802839", "#c79d91", "#d5bba0", "#f0e2d0"]),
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
    ...(theme.code === "EDITORIAL" ? {
      designPolicy: tieredDesignPolicy,
      photoComposer: { ...newPhotoStudioComposer, soundtrack: true },
      ...journalDate,
    } : {}),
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
    coordinatorText: defaultCoordinatorText,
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
    invitationText: direction?.copy ?? (garden
      ? "С первого свидания мы любим долгие прогулки. А в августе хотим пройти по садовой дорожке под руку, стать семьёй и оказаться в объятиях самых близких."
      : film
        ? "На нашей первой общей фотографии мы оба зажмурились от солнца. Следующий важный кадр хочется сделать вместе с вами. Приходите на нашу свадьбу!"
        : "Это письмо для тех, с кем мы делились первыми новостями, собирались за большим столом и засиживались до ночи. Теперь за этим столом мы будем мужем и женой."),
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
      defaultThanks,
    rsvpQuestionSettings: {
      plusOne: true,
      food: true,
      alcohol: true,
      transport: true,
      music: true,
    },
    customQuestions: [],
  };

  const edition = editionForSlug(theme.slug);
  if (edition === "MINIMAL") {
    const base = makeDuetDemo(demo);
    return {...base, photoComposer:{...newPhotoStudioComposer,...base.photoComposer,edition}};
  }
  if (edition === "LUNA") return lunaDemo(demo);
  if (edition === "BLOOM") return bloomDemo(demo);
  if (edition === "LAKE") return lakeDemo(demo);
  if (edition === "KISS") return kissDemo(demo);
  if (edition === "WINDOWS") return windowsDemo(demo);
  if (edition === "TABLE") return tableDemo(demo);
  if (edition === "VOW") return vowDemo(demo);
  if (edition === "KADR") return kadrDemo(demo);
  if (edition === "VOLGA") return blueDemo(demo);
  if (edition === "HYDRANGEA") return hydrangeaDemo(demo);
  if (edition === "TEREM") return teremDemo(demo);
  if (edition === "SCARF") return scarfDemo(demo);
  if (edition === "EMBOSS") return embossDemo(demo);
  if (edition === "PARTY") return partyDemo(demo);
  if (edition === "LILAC") return lilacDemo(demo);
  if (edition === "RIVIERA") return rivieraDemo(demo);
  if (edition === "SWEET") return sweetDemo(demo);
  if (edition === "RECORD") return vinylDemo(demo);
  if (edition === "SVET") return svetDemo(demo);
  if (edition === "WIND") return windDemo(demo);
  if (edition === "PAPER") return paperDemo(demo);
  if (edition === "GARDEN") return gardenDemo(demo);
  if (edition === "ZEMLYANIKA") return zemlyanikaDemo(demo);
  if (edition === "FLASH") return flashDemo(demo);
  if (edition === "IRIS") return orangerieDemo(demo);
  if (edition === "SEA") return seaDemo(demo);
  if (edition === "LIMONAIA") return limonaiaDemo(demo);
  if (edition === "MEADOW") return meadowDemo(demo);
  if (edition !== "DUET") {
    const opera = edition==="OPERA";
    const folder = edition === "UZOR7" ? "uzor" : edition.toLowerCase();
    const photo = (name:string)=>"/invitations/"+folder+"/"+name+".webp";
    return {
      ...makeDuetDemo(demo), slug:theme.slug+"-demo",
      photoComposer:{...newPhotoStudioComposer,edition,soundtrack:true},
      coverPhoto:photo("cover"), heroImageDesktop:photo("cover"), heroImageMobile:null,
      galleryPhotos:(opera ? ["dance","box","gallery"] : ["garden","villa","lake"]).map(photo),
      dressMoodboard:["look-one",opera?"look-three":"look-two"].map(photo),
      venuePhoto:photo("venue"), coordinatorPhoto:photo("coordinator"),
      ...(edition==="UZOR7" && {
        wishlistText:"Ваше присутствие — главный подарок для нас! Если вы захотите порадовать нас ещё, мы будем благодарны за вклад в наше общее будущее.",
        invitationText:"Мы будем счастливы разделить с вами день нашей свадьбы! Приглашаем вас на торжество!",
        heroImageDesktop:photo("desktop"), heroImageMobile:photo("cover"),
        galleryPhotos:["walk","hands","desktop"].map(photo),
        dressMoodboard:["silk","suit"].map(photo),
        colorPalette:["#f4e3ce","#d8aba0","#a10e16","#5b1b20","#252220"],
        venuePhoto:photo("palace"), coordinatorPhoto:photo("contact"),
      }),
      noFlowersEnabled:true, noFlowersText:"Пожалуйста, не дарите нам цветы",
      wishlistItems:["Поход в театр","Завтрак для двоих"].map((title,i)=>({id:"demo-"+i,title,type:"EXPERIENCE" as const,url:""})),
    };
  }
  if (film) return makeDuetDemo(demo);
  if (theme.code === "FIREBIRD") return makeBookDemo(demo);
  if (theme.code === "VILLA_TOSCANA") {
    const moments = [
      ["15:30", "Сбор гостей"], ["16:30", "Церемония"], ["17:30", "Аперитив"],
      ["19:00", "Ужин"], ["21:30", "Первый танец"], ["23:00", "Последний тост"],
    ];
    return {
      ...demo, designPolicy: tieredDesignPolicy, slug: "villa-toscana-demo",
      partnerOneName: "Александр", partnerTwoName: "Мария",
      weddingDate: "2027-09-14", ceremonyTime: "16:30", venueName: "Villa Toscana",
      venueAddress: "Пьенца, долина Валь-д’Орча, Италия", countdownTitle: "До свадьбы осталось",
      invitationText: "Будем счастливы собрать самых близких, сказать друг другу «да» и разделить этот день с вами.",
      timelineEvents: moments.map(([time, title], i) => ({id: "villa-" + i, time, title})),
      blockOrder: ["COUNTDOWN", "TIMELINE", "GALLERY", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"],
      moduleVisibility: { ...demo.moduleVisibility, TRANSFER: true },
      colorPalette: ["#EEE3D2", "#CCBCA2", "#51552E", "#928461", "#B48151", "#754736"],
      galleryPhotos: ["/vowly/villa/portrait.webp", "/vowly/villa/narrative/arch-mobile.webp", "/vowly/villa/courtyard.webp"],
      coverPhoto: null, heroImageDesktop: "/vowly/villa/portrait.webp", heroImageMobile: null,
      venuePhoto: "/vowly/villa/courtyard.webp", mapLatitude: null, mapLongitude: null,
      coordinatorName: "Мария", coordinatorRole: "Координатор свадьбы",
      transferDescription: "Для гостей будет организован трансфер от места сбора.",
      transferMeetingPoint: "У главного входа", transferTime: "14:30",
      wishlistText: "Самый ценный подарок для нас — ваша компания. Если хотите оставить сюрприз, будем рады небольшой открытке.",
      noFlowersEnabled: true,
      noFlowersText: "Если хотите подарить цветы, вместо букета напишите нам пару тёплых строк.",
      faqItems: [
        { id:"arrival", question:"Будет ли трансфер?", answer:"Да, сбор в 14:30 у главного входа." },
        { id:"parking", question:"Где можно припарковаться?", answer:"Парковка расположена у входа на площадку." },
        { id:"gift", question:"Что подарить?", answer:"Лучший подарок — провести этот день вместе." },
      ],
      customQuestions: [
        {id:"villa-transport",title:"Откуда вам удобно добраться?",type:"TEXT",options:[]},
      ],
      postWeddingPhotoUrl: "",
    };
  }
  // Keep the example couple and their directions out of new invitations.
  if (theme.code === "WHISPER") {
    const art = "/vowly/whisper/";
    const moments = [
      ["16:00", "Сбор гостей"], ["16:30", "Церемония"], ["17:00", "Фотосессия"],
      ["18:30", "Ужин"], ["21:00", "Танцы"], ["23:30", "Финал вечера"],
    ];
    return {
      ...demo, designPolicy: tieredDesignPolicy, partnerOneName: "Александр", partnerTwoName: "Валентина",
      minimalEdition: "ALBUM", slug: "minimal-whisper-demo", venuePhoto: art + "venue-demo.webp",
      heroImageDesktop: art + "portrait.webp", heroImageMobile: art + "portrait.webp", coverPhoto: art + "portrait.webp",
      weddingDate: "2027-09-14", ceremonyTime: "16:30", venueName: "Усадьба «Борки»",
      venueAddress: "Московская область, деревня Борки", countdownTitle: "До нашей встречи",
      invitationText: "Мы счастливы поделиться с вами важным для нас днём и приглашаем вас стать частью нашей истории.",
      timelineEvents: moments.map(([time, title], i) => ({id: "whisper-" + i, time, title})),
      blockOrder: ["WELCOME", "COUNTDOWN", "GALLERY", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"],
      moduleVisibility: { ...demo.moduleVisibility, TRANSFER: true },
      colorPalette: ["#eadccc", "#d6b3a5", "#b69c81", "#8d9076", "#68524a"],
      galleryPhotos: ["portrait.webp", "story-vase.webp", "venue-demo.webp"].map(name => art + name),
      coordinatorName: "Екатерина", coordinatorRole: "Координатор свадьбы",
      transferDescription: "Для вашего удобства организуем трансфер от метро «Белорусская».",
      transferMeetingPoint: "Метро «Белорусская»", transferTime: "14:30",
      wishlistText: "Самый ценный подарок для нас — ваша компания. Если хотите оставить сюрприз, будем рады небольшой открытке.",
      faqItems: [
        { id:"arrival", question:"Будет ли трансфер?", answer:"Да, сбор в 14:30 у метро «Белорусская»." },
        { id:"parking", question:"Где будет парковка?", answer:"Места для гостей будут у въезда в усадьбу." },
        { id:"children", question:"Можно ли с детьми?", answer:"Да, добавьте их имена в ответе на приглашение." },
        { id:"gift", question:"Что подарить?", answer:"Возьмите с собой хорошее настроение. Мы будем рады открытке с пожеланием." },
      ],
    };
  }
  if (theme.code !== "FOLK") return demo;
  const art = "/vowly/folk/demo/";
  return {
    ...demo,
    blockOrder: ["COUNTDOWN", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"],
    mapLatitude: 55.794332,
    mapLongitude: 37.749103,
    galleryPhotos: [art + "porch.svg", "/vowly/folk/portrait.webp", art + "recipe.svg"],
    dressMoodboard: [art + "dress.svg", art + "jacket.svg", art + "blouse.svg", art + "scarf.svg"],
    transferMeetingPoint: "Метро «Курская», у входа в «Атриум»",
    transferTime: "16:00",
    transferDescription: "Ищите автобус с красной лентой. Обратно отправимся в 23:00 от главных ворот. Отметьте в анкете, если поедете с нами.",
    wishlistText: "Хотим собрать семейную книгу рецептов. Вот два способа добавить в неё вашу страницу.",
    wishlistItems: [
      { id: "card", type: "ITEM", title: "Принесите любимый рецепт на открытке", url: "" },
      { id: "kitchen", type: "EXPERIENCE", title: "Или научите нас готовить его у вас дома", url: "" },
    ],
    noFlowersEnabled: true,
    noFlowersText: "Утром мы уедем в путешествие и не успеем полюбоваться букетами.",
    coordinatorName: "Алёна",
    coordinatorRole: "Организатор свадьбы. Встречу вас у главных ворот с табличкой «Варвара и Степан». Вопросы можно оставить в анкете.",
    coordinatorPhoto: art + "organizer.svg",
    faqItems: [
      { id: "hall", question: "Как найти наш зал?",
        answer: "На главной площади найдите Дворец русской трапезы. Встретимся в зале «Царский» с 17:00. Церемония начнётся в 18:00." },
      { id: "clothes", question: "Нужен ли народный костюм?",
        answer: "Нет. Для настроения достаточно одной детали: ленты, вышитой рубашки или платка. На брусчатке удобнее в обуви без тонких каблуков." },
      { id: "concert", question: "Можно спеть вместе с музыкантами?",
        answer: "Конечно! Впишите песню в анкету до 14 августа, чтобы музыканты успели её разучить." },
    ],
    customQuestions: [
      { id: "pie", type: "OPTIONS", title: "Какой пирог вам отложить?",
        options: ["С яблоками", "С вишней", "С капустой", "Спасибо, не нужно"] },
      { id: "organizer", type: "TEXT", title: "Что передать Алёне, нашему организатору?", options: [] },
    ],
  };
}
