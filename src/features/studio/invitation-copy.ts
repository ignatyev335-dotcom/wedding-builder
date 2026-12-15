import type { InvitationTemplateOption } from "@/entities/wedding/model";

export const defaultNoFlowersText = "Будем благодарны, если вы придёте без цветов. Вместо букета просто обнимите нас покрепче при встрече.";
export const legacyNoFlowersText = "Пожалуйста, не дарите нам цветы: мы улетаем в путешествие. Будем рады, если вы замените их бутылочкой любимого вина или книгой.";

export const defaultInvitationText = "Мы женимся! Наконец-то у нас есть повод собрать за одним столом всех, кого мы любим. Очень ждём вас на свадьбе!";

export const invitationMoods = [
  { value: "all", label: "Все тексты" },
  { value: "warm", label: "Тёплые" },
  { value: "classic", label: "Классика" },
  { value: "modern", label: "Современные" },
  { value: "funny", label: "С юмором" },
  { value: "minimal", label: "Короткие" },
] as const;

// Names and a salutation are already rendered by the invitation. These are
// standalone paragraphs, not whole letters or directions for the couple.
const library: InvitationTemplateOption[] = [
  {
    id: "warm-table", category: "warm", title: "За одним столом",
    content: defaultInvitationText,
  },
  {
    id: "warm-vows", category: "warm", title: "Сразу после «да»",
    content: "Мы уже представляем, как скажем друг другу «да», обернёмся и увидим ваши улыбки. Очень хотим, чтобы в эту минуту вы были рядом.",
  },
  {
    id: "warm-news", category: "warm", title: "Для самых близких",
    content: "Вы одними из первых узнаёте наши хорошие новости. А сегодня у нас одна большая радость на двоих: мы женимся! Приезжайте, нам так хочется вас обнять.",
  },
  {
    id: "classic-vows", category: "classic", title: "Торжественная церемония",
    content: "С радостью приглашаем вас на церемонию нашего бракосочетания. Для нас большая честь произнести свадебные клятвы в присутствии родных и друзей.",
  },
  {
    id: "classic-family", category: "classic", title: "Рождение семьи",
    content: "Мы решили стать семьёй и приглашаем вас на нашу свадьбу. После церемонии будем рады видеть вас за праздничным столом.",
  },
  {
    id: "classic-toast", category: "classic", title: "Свадебный ужин",
    content: "Приглашаем вас на ужин в честь нашей свадьбы. Первый тост в этот вечер мы хотим произнести за вас, наших родных и друзей.",
  },
  {
    id: "modern-frame", category: "modern", title: "Общая фотография",
    content: "Наша любимая фотография ещё не снята. На ней мы, только что ставшие мужем и женой, а рядом с нами вы. Приходите на нашу свадьбу!",
  },
  {
    id: "modern-dance", category: "modern", title: "До последней песни",
    content: "Оставьте этот вечер для нас. Начнём со свадебных клятв, а закончим, когда устанем танцевать. Уже выбираем музыку и ждём вас!",
  },
  {
    id: "modern-small", category: "modern", title: "Камерная свадьба",
    content: "У нас будет маленькая свадьба. Хотим успеть поговорить с каждым, послушать любимые истории и никуда не спешить. Приходите, мы вас очень ждём.",
  },
  {
    id: "funny-dance", category: "funny", title: "Группа поддержки",
    content: "Мы репетируем первый танец. Если что-то пойдёт не по плану, выходите к нам и делайте вид, что так и задумано. Ждём вас на свадьбе!",
  },
  {
    id: "funny-question", category: "funny", title: "Тот самый вопрос",
    content: "Наконец-то у нас есть ответ на вопрос «Когда свадьба?». Теперь наша очередь спрашивать: вы с нами?",
  },
  {
    id: "funny-cake", category: "funny", title: "Большой торт",
    content: "По нашим расчётам, свадебный торт нам вдвоём не осилить. Приходите на помощь! Заодно посмотрите, как мы обменяемся кольцами.",
  },
  {
    id: "minimal-hugs", category: "minimal", title: "Объятия",
    content: "Мы женимся! Приходите нас обнять.",
  },
  {
    id: "minimal-family", category: "minimal", title: "Два предложения",
    content: "В этот день мы станем семьёй. Будьте рядом.",
  },
  {
    id: "minimal-party", category: "minimal", title: "Вечеринка",
    content: "У нас свадьба! Приходите танцевать до утра.",
  },
];

// Old admin demo rows are still present on some installations. Match the
// unedited copy, never a title or a database id belonging to the couple.
const retiredSamples = [
  "{partnerOne} и {partnerTwo} с радостью приглашают вас разделить с нами самый нежный день нашей истории. Нам очень хочется обнять вас, танцевать вместе и сохранить этот вечер в памяти навсегда.",
  "Дорогие гости! Приглашаем вас на торжество в честь свадьбы {partnerOne} и {partnerTwo}. Для нас будет большой радостью провести этот день рядом с вами.",
  "Мы решили сказать друг другу «да» и будем счастливы, если вы будете рядом. {partnerOne} и {partnerTwo} ждут вас на празднике, где будет много любви, света и красивых моментов.",
];

const aliases: Record<string, string[]> = {
  classic: ["classic", "классика", "classic_text"], warm: ["warm", "теплые", "тёплые", "heartfelt", "soul"],
  modern: ["modern", "современные", "fresh", "new", "editorial"], funny: ["funny", "humor", "humour", "с юмором", "шутливые"],
  minimal: ["minimal", "minimalism", "минимализм"],
};

export function invitationChoices(catalog: InvitationTemplateOption[], mood: string) {
  const seen = new Set(retiredSamples);
  return [...library, ...catalog].filter(item => {
    const content = item?.content?.trim();
    if (!content || seen.has(content)) return false;
    seen.add(content);
    return mood === "all" || aliases[mood]?.includes((item.category || "classic").trim().toLowerCase());
  });
}

export function personalizeInvitation(content: string, partnerOne: string, partnerTwo: string) {
  const one = partnerOne.trim();
  const two = partnerTwo.trim();
  const names = [one, two].filter(Boolean).join(" и ");
  return content.replace(/\{(names|partnerOne|partnerTwo)\}/g,
    (_, key) => key === "names" ? names : key === "partnerOne" ? one : two);
}
