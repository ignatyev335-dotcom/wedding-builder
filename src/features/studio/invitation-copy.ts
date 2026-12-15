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
  {
    id: "warm-home", category: "warm", title: "Как дома",
    content: "Есть люди, с которыми в любом месте чувствуешь себя дома. Вы для нас именно такие. Приезжайте на нашу свадьбу!",
  },
  {
    id: "warm-album", category: "warm", title: "Семейный альбом",
    content: "Когда-нибудь мы откроем наш свадебный альбом и будем вспоминать, кто что сказал и над чем все так смеялись. Как же хочется увидеть на этих страницах вас!",
  },
  {
    id: "warm-distance", category: "warm", title: "Издалека",
    content: "Между нами не одна сотня километров. Мы знаем, что дорога неблизкая, и будем очень счастливы, если на нашу свадьбу у вас получится приехать.",
  },
  {
    id: "warm-thanks", category: "warm", title: "С благодарностью",
    content: "Спасибо, что столько раз были рядом, когда нам это было нужно. А теперь мы зовём вас на свадьбу, чтобы вместе порадоваться!",
  },
  {
    id: "warm-kitchen", category: "warm", title: "До поздней ночи",
    content: "Помните наши долгие разговоры на кухне, когда никто не хотел расходиться? Вот такой душевной мы мечтаем сделать и нашу свадьбу. Очень ждём вас.",
  },
  {
    id: "warm-friends", category: "warm", title: "Знакомство семей",
    content: "В нашей жизни так много любимых людей, которые ещё не знакомы друг с другом. Наконец-то мы всех познакомим! Приглашаем вас на нашу свадьбу.",
  },
  {
    id: "warm-hands", category: "warm", title: "Перед церемонией",
    content: "Наверное, перед церемонией мы будем ужасно волноваться. Но стоит увидеть родные лица, и сразу станет спокойнее. Приходите, нам так важно, чтобы вы были с нами.",
  },
  {
    id: "classic-honour", category: "classic", title: "Почётные гости",
    content: "Просим вас оказать нам честь и стать гостями на нашей свадьбе. С нетерпением ждём встречи с вами в этот особенный для нас день.",
  },
  {
    id: "classic-rings", category: "classic", title: "Обмен кольцами",
    content: "В кругу самых близких мы обменяемся кольцами и пообещаем любить и беречь друг друга. Приглашаем вас на нашу свадебную церемонию.",
  },
  {
    id: "classic-parents", category: "classic", title: "От двух семей",
    content: "Вместе с нашими родителями приглашаем вас на свадебное торжество. Будем счастливы встретить вас в кругу родных и друзей обеих семей.",
  },
  {
    id: "classic-church", category: "classic", title: "Венчание",
    content: "Приглашаем вас на наше венчание. Нам особенно дорого, что в этот день вместе с нами в храме будут люди, которых мы любим и почитаем.",
  },
  {
    id: "classic-reception", category: "classic", title: "Вечерний приём",
    content: "В честь нашего бракосочетания мы устраиваем праздничный приём. Будем рады провести этот вечер в вашем обществе.",
  },
  {
    id: "classic-waltz", category: "classic", title: "Первый вальс",
    content: "Приглашаем вас на свадебный вечер. По традиции мы откроем его первым вальсом в качестве мужа и жены, а затем пригласим на танец всех гостей.",
  },
  {
    id: "classic-registered", category: "classic", title: "После регистрации",
    content: "Мы стали мужем и женой! Теперь хотим отметить это радостное событие вместе с вами. Примите наше приглашение на семейный праздник.",
  },
  {
    id: "modern-date", category: "modern", title: "Сохраните дату",
    content: "В наших календарях уже стоит отметка «Свадьба». Предлагаем добавить её и в ваш. В этот день у нас с вами большие планы!",
  },
  {
    id: "modern-garden", category: "modern", title: "Под открытым небом",
    content: "Клятвы под деревьями, ужин за длинным столом и сотни огоньков в ветвях, когда стемнеет. Мы зовём вас на свадьбу в саду.",
  },
  {
    id: "modern-brunch", category: "modern", title: "Свадебный завтрак",
    content: "Как насчёт свадьбы за завтраком? Сначала мы распишемся, а потом встретимся с вами за чашкой кофе и поднимем бокалы за нашу семью.",
  },
  {
    id: "modern-weekend", category: "modern", title: "Целые выходные",
    content: "Одного вечера нам с вами всегда мало. Поэтому на этот раз зовём за город на целые выходные. Повод серьёзный: у нас свадьба!",
  },
  {
    id: "modern-playlist", category: "modern", title: "Наш плейлист",
    content: "Сейчас собираем музыку для свадьбы и то и дело говорим: «А помнишь, под эту песню мы…» Приходите, споём её вместе!",
  },
  {
    id: "modern-city", category: "modern", title: "Городское свидание",
    content: "У нас будет свидание в любимом городе. На этот раз зовём с собой друзей, надеваем кольца и бронируем весь ресторан. Мы женимся!",
  },
  {
    id: "modern-sunset", category: "modern", title: "До заката",
    content: "Хотим поймать последние лучи солнца, чтобы сказать друг другу самое важное. Приезжайте чуть раньше заката на нашу свадебную церемонию.",
  },
  {
    id: "funny-practice", category: "funny", title: "На всякий случай",
    content: "Мы выучили свои реплики на церемонии. Если от волнения забудем, подскажите из зала. Там всего одно слово: «Да!»",
  },
  {
    id: "funny-plus", category: "funny", title: "Плюс один",
    content: "Кажется, мы оба нашли себе «плюс один» на все будущие свадьбы. Начнём с нашей. Приходите отмечать!",
  },
  {
    id: "funny-toast", category: "funny", title: "Без экзамена",
    content: "Приглашаем вас на свадьбу! Если прямо сейчас вы начали придумывать тост, выдыхайте. «За вас!» нам тоже очень нравится.",
  },
  {
    id: "funny-photos", category: "funny", title: "С первого дубля",
    content: "На нашей свадьбе попробуем сделать невозможное: общую фотографию, где никто не моргнул. Без вас даже пробовать не будем!",
  },
  {
    id: "funny-chat", category: "funny", title: "Семейный чат",
    content: "Мы женимся! Официальную часть берём на себя. А вас просим прийти и помочь нам выбрать фотографию для семейного чата.",
  },
  {
    id: "funny-shoes", category: "funny", title: "Сменная обувь",
    content: "На нашу свадьбу советуем взять две пары обуви. Одну для красивых фотографий, вторую для танцев, о которых потом будут ходить легенды.",
  },
  {
    id: "funny-spoiler", category: "funny", title: "Осторожно, спойлер",
    content: "В финале они поженятся. Простите за спойлер, мы просто не могли больше держать это в секрете. Ждём вас на премьере!",
  },
  {
    id: "minimal-yes", category: "minimal", title: "Одно слово",
    content: "Приходите услышать два самых важных «да».",
  },
  {
    id: "minimal-table", category: "minimal", title: "Место за столом",
    content: "За нашим свадебным столом есть место для вас.",
  },
  {
    id: "minimal-formal", category: "minimal", title: "Лаконично",
    content: "С радостью приглашаем вас на нашу свадьбу.",
  },
  {
    id: "minimal-circle", category: "minimal", title: "Свой круг",
    content: "На свадьбе будут только свои. Ждём вас!",
  },
  {
    id: "minimal-dinner", category: "minimal", title: "За ужином",
    content: "Мы расписались! Отпразднуем вместе за ужином?",
  },
  {
    id: "minimal-toast", category: "minimal", title: "За любовь",
    content: "Поднимем бокалы за любовь? Встречаемся на нашей свадьбе!",
  },
  {
    id: "minimal-rings", category: "minimal", title: "Свидетели",
    content: "Мы обменяемся кольцами. Хотим, чтобы вы это видели.",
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
