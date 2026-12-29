import { designPreset } from "@/invitations/presets";
import {type CanvasSlug, isCanvas, activeTemplates, archivedDesign, releaseFor} from "@/invitations/registry";
import type { ThemeCode } from "@/entities/wedding/model";
import { asDemoTrack, folkSoundtracks } from "@/features/onboarding/lib/folk-soundtracks";

export const editorialThemes = [
  { slug: "letter", code: "CLASSIC", name: "Письмо", note: "Бумага, типографика и сургучная печать", color: "#782642", background: "#fff7f0", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "in-frame", code: "EDITORIAL", name: "Вдвоём", note: "Крупный портрет и имена на молочном фоне", color: "#315951", background: "#faf9f5", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "evening-fields", code: "EDITORIAL", name: "Вечер в полях", note: "Закат, полевые цветы и фактура льна", color: "#844022", background: "#faf5eb", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "limoni-amalfi", code: "EDITORIAL", name: "Лимоны Амальфи", note: "Лимонные ветви, кобальт и итальянская майолика", color: "#114997", background: "#FFFCF1", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "vecher-v-opere", code: "EDITORIAL", name: "Вечер в опере", note: "Чёрно-белый портрет, бархатный занавес и золотые веера", color: "#680E28", background: "#FFF8EF", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "krasny-uzor", code: "EDITORIAL", name: "Красный узор", note: "Алая вышивка, белый лён и календарь в пяльцах", color: "#9c0c14", background: "#fffaf6", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "granatovy-sad", code: "EDITORIAL", name: "Гранатовый сад", note: "Расписная керамика, пионы и гранаты на молочной глазури", color: "#7f0e12", background: "#f9ebd7", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "more-na-dvoih", code: "EDITORIAL", name: "Море на двоих", note: "Парус с алым канатом, календарь в иллюминаторе и морские узлы", color: "#091f41", background: "#faf5eb", music: { title: "У самого моря", url: "/vowly/audio/suite-waves.mp3" } },
  { slug: "oranzhereya", code: "EDITORIAL", name: "Оранжерея", note: "Витражные ирисы, золотая филигрань и свет сквозь стекло", color: "#112f1a", background: "#fffaf0", music: { title: "Вальс у озера", url: "/vowly/audio/journal-waltz.mp3" } },
  { slug: "vspyshka", code: "EDITORIAL", name: "Вспышка", note: "Чёрно-белые кадры, алые пометки и отсчёт на фотоплёнке", color: "#161313", background: "#fffaf6", music: { title: "Босиком по лестнице", url: "/vowly/audio/suite-stairs.mp3" } },
  { slug: "zemlyanika", code: "EDITORIAL", name: "Земляника", note: "Летняя свадьба в яблоневом саду, полевые цветы и красная клетка", color: "#ac201d", background: "#fffbf0", music: { title: "Грушевый цвет", url: "/vowly/audio/suite-pears.mp3" } },
  { slug: "bumazhnaya-skazka", code: "EDITORIAL", name: "Бумажная сказка", note: "Резные страницы, ласточки и золотая нить", color: "#684526", background: "#f8ebda", music: { title: "Маленькая тайна", url: "/vowly/audio/encore/suite-keepsake.mp3" } },
  { slug: "veter", code: "EDITORIAL", name: "Ветер", note: "Кобальт и белая ткань. Можно без фото", color: "#073aab", background: "#ffffff", music: { title: "Всё начинается с нас", url: "/vowly/audio/journal-promise.mp3" } },
  { slug: "svet", code: "EDITORIAL", name: "Свет", note: "Солнечные блики, мрамор и стекло. Можно без фото", color: "#102441", background: "#f6f7fa", music: { title: "В свете свечей", url: "/vowly/audio/encore/suite-candle.mp3" } },
  { slug: "eshche-kadr", code: "EDITORIAL", name: "Ещё кадр", note: "Мятная бумага, синие чернила и фотополоска. До трёх снимков или только имена", color: "#101891", background: "#d0f2c5", music: { title: "Шёлковая лента", url: "/vowly/audio/encore/suite-ribbon.mp3" } },
  { slug: "na-povtore", code: "EDITORIAL", name: "На повторе", note: "Крупный портрет, красный винил и хром. Можно без фото", color: "#bc2117", background: "#c5e0fc", music: { title: "Пока спит город", url: "/vowly/audio/encore/suite-hush.mp3" } },
  { slug: "sladko", code: "EDITORIAL", name: "Сладко!", note: "Вишнёвый торт, атласная лента и календарь из конфет. Можно без фото", color: "#881120", background: "#fff4df", music: { title: "Ужин на террасе", url: "/vowly/audio/suite-terrace.mp3" } },
  { slug: "barhatny-sezon", code: "EDITORIAL", name: "Бархатный сезон", note: "Курорт у моря, открытка с террасы и ключи от отеля. С вашим фото или без него", color: "#ac2715", background: "#fbefd6", music: { title: "Край неба", url: "/vowly/audio/encore/suite-horizon.mp3" } },
  { slug: "siniy-chas", code: "EDITORIAL", name: "Синий час", note: "Вечер на Волге, золотые звёзды и календарь в карманных часах. С фото или без", color: "#052753", background: "#fff5e0", music: { title: "Огни на воде", url: "/vowly/audio/encore/suite-lanterns.mp3" } },
  { slug: "golubaya-gortenziya", code: "EDITORIAL", name: "Голубая гортензия", note: "Кружевной конверт, голубой шёлк и ваша монограмма. С фото или без", color: "#20375b", background: "#f7f0e9", music: { title: "Маленькая тайна", url: "/vowly/audio/encore/suite-keepsake.mp3" } },
  { slug: "mayskaya-siren", code: "EDITORIAL", name: "Майская сирень", note: "Ветви сирени, шёлковые ленты и тёплая бумага. С фото или без", color: "#50293f", background: "#f7efe5", music: { title: "Грушевый цвет", url: "/vowly/audio/suite-pears.mp3" } },
  { slug: "svadebnaya-vecherinka", code: "EDITORIAL", name: "Свадебная вечеринка", note: "Снимок в белой рамке, хром и лаймовые акценты. Можно без фото", color: "#071571", background: "#b3d4ff", music: { title: "С высоты", url: "/vowly/audio/encore/suite-skyline.mp3" } },
  { slug: "beloe-tisnenie", code: "EDITORIAL", name: "Белое тиснение", note: "Фарфоровая рама, атлас и рельефная бумага. С портретом или монограммой", color: "#383134", background: "#edeae7", music: { title: "Белое кружево", url: "/vowly/audio/encore/suite-snow.mp3" } },
  { slug: "reznoy-terem", code: "EDITORIAL", name: "Резной терем", note: "Резное окно, красная вышивка и часы с маятником. С портретом или без", color: "#840807", background: "#fbeddd", music: { title: "Тёплый ветер", url: "/vowly/audio/encore/suite-honey.mp3" } },
  { slug: "alyy-platok", code: "EDITORIAL", name: "Алый платок", note: "Цветы на алом платке, яблоневый сад и письмо с сургучной печатью. С фото или без", color: "#c11118", background: "#efdbbf", music: { title: "Лёгкое дыхание", url: "/vowly/audio/encore/suite-air.mp3" } },
  { slug: "do-vstrechi", code: "EDITORIAL", name: "До встречи", note: "Ландыши, шёлковая лента и история в трёх кадрах. Можно без фото", color: "#383b29", background: "#fbf6ed", music: { title: "Капли на стекле", url: "/vowly/audio/encore/suite-dew.mp3" } },
  { slug: "vashe-mesto", code: "EDITORIAL", name: "Ваше место", note: "Свадебный ужин в саду, фарфор и именные карточки. С фото или без", color: "#383a26", background: "#f4eddd", music: { title: "Июнь в саду", url: "/vowly/audio/encore/suite-june.mp3" } },
  { slug: "okna-naprotiv", code: "EDITORIAL", name: "Тёплый свет", note: "Ужин при свечах и письмо под лампой. Гости зажигают свет в знак «я приду»", color: "#f8eaca", background: "#132347", music: { title: "Тёплый ветер", url: "/vowly/audio/encore/suite-honey.mp3" } },
  { slug: "gorko", code: "EDITORIAL", name: "Горько!", note: "Рисованная свадебная афиша. Нажмите «Горько!», и пара поцелуется под дождём из конфетти", color: "#c42920", background: "#fff0d3", music: { title: "Двое на набережной", url: "/vowly/audio/encore/suite-canal.mp3" } },
  { slug: "dva-lebedya", code: "EDITORIAL", name: "Два лебедя", note: "Коснитесь воды. По лунной дорожке разбегутся круги, а лебеди поплывут навстречу друг другу", color: "#12364c", background: "#e8f0f3", music: { title: "Навстречу рассвету", url: "/vowly/audio/encore/suite-valley.mp3" } },
  { slug: "v-tsvetu", code: "EDITORIAL", name: "В цвету", note: "Соберите по пути букет и сохраните открытку на память. С портретом или без", color: "#1d2852", background: "#83b9ed", music: { title: "Июнь в саду", url: "/vowly/audio/sunrise/suite-june.mp3" } },
  { slug: "do-luny-i-obratno", code: "EDITORIAL", name: "До Луны и обратно", note: "Лунная дорожка, красная лодка и созвездие, которое гость рисует сам. С фото или без", color: "#04102a", background: "#ffda91", music: { title: "Огни на воде", url: "/vowly/audio/sunrise/suite-lanterns.mp3" } },
  { slug: "garden-plan", code: "BOTANICAL", name: "План сада", note: "Иллюстрированный маршрут в ботанических тонах", color: "#285b4e", background: "#f0f5eb", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "white-space", code: "MINIMAL", name: "Белое поле", note: "Швейцарская типографика, киноварь и широкие поля", color: "#a33224", background: "#f4f1eb", music: { title: "Тёплый свет", url: "/vowly/audio/film.mp3" } },
  { slug: "sunwoven", code: "BOHO", name: "Тёплый лён", note: "Тканая фактура, песок и выцветшие на солнце краски", color: "#88462e", background: "#f1e2c9", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "afterform", code: "MODERN", name: "Форма", note: "Архитектурная сетка, графит и цитрусовый штрих", color: "#303733", background: "#e7ebe1", music: { title: "Тёплый свет", url: "/vowly/audio/film.mp3" } },
  { slug: "rose-noir", code: "ROMANTIC", name: "Розовый шёлк", note: "Гравированный флакон, пудра и винтажная лента", color: "#7c4256", background: "#f8e9e9", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "midnight", code: "CINEMA", name: "После полуночи", note: "Чёрный бархат, звёздная пыль и золото", color: "#674916", background: "#120f19", music: { title: "Тёплый свет", url: "/vowly/audio/film.mp3" } },
  { slug: "porcelain", code: "PORCELAIN", name: "Фарфор", note: "Кобальтовый рисунок на молочном фарфоре", color: "#2c4e86", background: "#edf0f3", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "alpine", code: "ALPINE", name: "Выше облаков", note: "Пейзажная гравюра, холодный воздух и хвойный зелёный", color: "#3d5947", background: "#eff0e7", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "silk-ribbon", code: "SILK_RIBBON", name: "Шёлковая лента", note: "Портрет на матовой бумаге, шёлк и каллиграфия", color: "#7a3d50", background: "#f6e5e3", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "pearl-vows", code: "PEARL", name: "Жемчужные клятвы", note: "Овальный портрет, жемчуг и светлая полиграфия", color: "#665244", background: "#efede5", music: { title: "Тёплый свет", url: "/vowly/audio/film.mp3" } },
  { slug: "citrus-villa", code: "CITRUS", name: "Лимонная вилла", note: "Итальянская открытка с лимонной ветвью и кадром у виллы", color: "#395847", background: "#f3ecd2", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "velvet-evening", code: "VELVET", name: "Бархатный вечер", note: "Винный бархат, контрастный портрет и вечернее золото", color: "#663144", background: "#35212c", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "blossom-letter", code: "BLOSSOM", name: "Цветочное письмо", note: "Мягкий свет, акварельные лепестки и живая фотография", color: "#795362", background: "#f8eaec", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "red-window", code: "FOLK", name: "Красное окно", note: "Резные ставни, вишнёвый бархат и золотое шитьё", color: "#982b2c", background: "#f7ecdb", music: asDemoTrack(folkSoundtracks.honey) },
  { slug: "lacquer-roses", code: "FOLK_BLOOM", name: "Розы на лаке", note: "Садовые розы, золотые усики и глубокий красный лак", color: "#80283f", background: "#2b111b", music: { title: "Чернила", url: "/vowly/audio/letter.mp3" } },
  { slug: "silver-frost", code: "FOLK_FROST", name: "Иней и серебро", note: "Северное окно, морозные ветви и синий бархат", color: "#274766", background: "#eaf1f4", music: asDemoTrack(folkSoundtracks.silver) },
  { slug: "linen-vow", code: "FOLK_LINEN", name: "Льняный обет", note: "Льняной свадебный рушник с мареновой вышивкой и птицами", color: "#772d30", background: "#faf3e6", music: asDemoTrack(folkSoundtracks.thread) },
  { slug: "minimal-whisper", code: "WHISPER", name: "Минимализм", note: "Льняная бумага, веточки и тонкие засечки; обложка с фото или без", color: "#6c7359", background: "#f8f6f0", music: { title: "Тишина", url: "" } },
  { slug: "villa-toscana", code: "VILLA_TOSCANA", name: "Villa Toscana", note: "Сургуч, каменный свод и тосканский пейзаж", color: "#414C38", background: "#F6F1E7", music: { title: "Под липами", url: "/vowly/audio/garden.mp3" } },
  { slug: "firebird", code: "FIREBIRD", name: "Русская свадьба", note: "Семейная книга с вышитым переплётом и портретом пары", color: "#b33320", background: "#fff8ec", music: { title: "Зорька над рекой", url: "/vowly/firebird/firebird-dawn.mp3" } },
] as const satisfies readonly { slug: string; code: ThemeCode; name: string; note: string; color: string; background: string; music: { title: string; url: string } }[];

/** The two illustrated designs have no portrait, even if a separate gallery is attached. */
export function isPhotoTheme(theme: ThemeCode): boolean {
  return theme !== "BOTANICAL" && theme !== "PORCELAIN";
}

/** A portrait can be uploaded to Whisper, but its stationery is complete without one. */
export function requiresCoverPhoto(theme: ThemeCode, edition?: string): boolean {
  if (theme === "EDITORIAL" && designPreset(edition).optionalPhoto) return false;
  return releaseFor(theme)?.required ?? (isPhotoTheme(theme) && theme !== "VILLA_TOSCANA");
}

export function canvasTheme(slug:CanvasSlug,name:string) {
  return {...editorialThemes[1],slug,name,note:"Авторское оформление с вашим портретом"};
}
export type EditorialTheme = (typeof editorialThemes)[number] | ReturnType<typeof canvasTheme>;

export function themesFor(catalogue:Record<string,{name?:string}>) {
  return [...selectableEditorialThemes,...Object.entries(catalogue).flatMap(([slug,item])=>
    isCanvas(slug) && item.name ? [canvasTheme(slug,item.name)] : [])];
}

// The public collection drives demos, creation and the picker. Saved projects use the full registry.
export const selectableEditorialThemes: readonly EditorialTheme[] = activeTemplates.flatMap(
  (code) => editorialThemes.filter((theme) => theme.code === code && !archivedDesign(theme.slug)),
);

const folkCollectionCodes = new Set<ThemeCode>(["FOLK", "FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN"]);
export function isFolkCollectionTheme(code: ThemeCode): boolean {
  return folkCollectionCodes.has(code);
}


export function getEditorialTheme(slug: string | null | undefined): EditorialTheme | undefined {
  return editorialThemes.find((item) => item.slug === slug?.replace(/^vowly-/, ""));
}

export const editorialSeedKey = "vowly:create-seed";

export function cleanSeedName(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 60) : "";
}

export function cleanSeedDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(value + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}
