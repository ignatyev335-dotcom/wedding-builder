import type { InvitationTemplateOption } from "@/entities/wedding/model";
import { isRetiredInvitationSample } from "@/entities/wedding/invitation-retired-samples";
import { defaultInvitationText } from "@/entities/wedding/invitation-defaults";

export const invitationMoods = [
  { value: "all", label: "Все тексты" },
  { value: "romantic", label: "Романтично" },
  { value: "warm", label: "Душевно" },
  { value: "funny", label: "С юмором" },
  { value: "classic", label: "Официально" },
  { value: "minimal", label: "Лаконично" },
] as const;

// Names and a salutation are already rendered by the invitation. These are
// standalone paragraphs, not whole letters or directions for the couple.
const library: InvitationTemplateOption[] = [
  {
    id: "warm-table", category: "warm", title: "За свадебным столом",
    content: defaultInvitationText,
  },
  {
    id: "warm-vows", category: "warm", title: "Сразу после церемонии",
    content: "Знаем, кого будем искать глазами, когда скажем друг другу «да». Вас! Приходите на нашу свадьбу.",
  },
  {
    id: "warm-news", category: "warm", title: "Есть новость!",
    content: "Мы женимся! Пишем вам эти два слова и оба улыбаемся. Надеемся, вы тоже. Очень ждём вас на свадьбе!",
  },
  {
    id: "classic-vows", category: "classic", title: "Регистрация брака",
    content: "Приглашаем вас на торжественную регистрацию нашего брака. Нам будет очень приятно видеть вас на церемонии.",
  },
  {
    id: "classic-family", category: "classic", title: "Церемония и ужин",
    content: "Мы будем рады видеть вас на нашей свадьбе. После церемонии приглашаем вас на праздничный ужин.",
  },
  {
    id: "classic-toast", category: "classic", title: "Ужин в честь свадьбы",
    content: "Приглашаем вас на ужин в честь нашего бракосочетания. Первый бокал за нашу семью мы хотели бы поднять вместе с вами.",
  },
  {
    id: "romantic-frame", category: "romantic", title: "На свадебной фотографии",
    content: "Знаете, какой мы представляем нашу свадебную фотографию? Мы целуемся, а вокруг нас смеются все, кого мы любим. Очень хотим, чтобы вы тоже были в кадре!",
  },
  {
    id: "romantic-dance", category: "romantic", title: "Танец для всех",
    content: "Мечтаем начать первый танец вдвоём и вдруг увидеть, как вокруг нас одна за другой закружились пары. Приезжайте танцевать к нам на свадьбу!",
  },
  {
    id: "romantic-small", category: "romantic", title: "Только самые близкие",
    content: "Мечтаем о маленькой свадьбе, где за столом можно говорить тихо и всё равно слышать друг друга. Мы очень хотим, чтобы вы были с нами.",
  },
  {
    id: "funny-dance", category: "funny", title: "Если собьёмся",
    content: "Приходите на нашу свадьбу! Если во время первого танца мы дружно посмотрим себе под ноги, хлопайте погромче. Мы в этот момент очень стараемся.",
  },
  {
    id: "funny-question", category: "funny", title: "Теперь спрашиваем мы",
    content: "Вопрос «Когда уже свадьба?» снимается. Дата есть, мы согласны. А вы придёте?",
  },
  {
    id: "funny-cake", category: "funny", title: "Сладкий аргумент",
    content: "Мы женимся! Приходите за кусочком торта. Можно даже за двумя, только давайте без свидетелей.",
  },
  {
    id: "minimal-hugs", category: "minimal", title: "Приходите обниматься",
    content: "У нас свадьба! Очень хочется вас обнять.",
  },
  {
    id: "minimal-family", category: "minimal", title: "Станем семьёй",
    content: "Мы решили пожениться. Проведёте этот день с нами?",
  },
  {
    id: "minimal-party", category: "minimal", title: "Будем танцевать",
    content: "Зовём вас на свадебную вечеринку!",
  },
  {
    id: "warm-home", category: "warm", title: "Среди своих",
    content: "Нам с вами всегда легко, даже если давно не виделись. Очень хотим, чтобы вы пришли к нам на свадьбу.",
  },
  {
    id: "warm-album", category: "warm", title: "На память",
    content: "Очень хочется через много лет показать кому-нибудь нашу свадебную фотографию и сказать: «Смотри, тут все наши!» Без вас точно не обойтись. Приходите!",
  },
  {
    id: "warm-distance", category: "warm", title: "Для тех, кто далеко",
    content: "Знаем, что путь к нам неблизкий. Если у вас получится приехать на свадьбу, мы оба будем очень рады!",
  },
  {
    id: "warm-thanks", category: "warm", title: "Тем, кто нас поддерживал",
    content: "Вы столько раз нас поддерживали. Нам очень хочется обнять вас в день свадьбы и лично сказать спасибо. Приезжайте!",
  },
  {
    id: "warm-kitchen", category: "warm", title: "Хочется наговориться",
    content: "Очень хотим, чтобы вы пришли на нашу свадьбу. И чтобы за весь день мы успели и потанцевать, и посидеть с вами рядышком, и обсудить всё на свете.",
  },
  {
    id: "warm-friends", category: "warm", title: "Познакомим близких",
    content: "Мы давно хотим познакомить вас с людьми, о которых столько рассказывали. На нашей свадьбе как раз все соберутся. Приезжайте!",
  },
  {
    id: "warm-hands", category: "warm", title: "Когда волнуешься",
    content: "В день свадьбы мы наверняка будем волноваться. А как увидим вас, сразу станет легче. Приходите, обнимемся перед церемонией!",
  },
  {
    id: "classic-honour", category: "classic", title: "Личное приглашение",
    content: "Для нас большая честь пригласить вас на нашу свадьбу. Надеемся, что вы сможете провести этот день с нами.",
  },
  {
    id: "classic-rings", category: "classic", title: "Свадебная церемония",
    content: "Мы хотим обменяться кольцами в кругу родных и друзей. Будем рады, если вы присоединитесь к нам на церемонии.",
  },
  {
    id: "classic-parents", category: "classic", title: "В кругу семьи",
    content: "Мы решили отметить свадьбу в узком семейном кругу. Приглашаем вас к нашему столу.",
  },
  {
    id: "classic-church", category: "classic", title: "С просьбой о напутствии",
    content: "Приглашаем вас на нашу свадьбу. В день, когда мы станем семьёй, нам особенно хотелось бы услышать ваше напутствие.",
  },
  {
    id: "classic-reception", category: "classic", title: "Приём в честь бракосочетания",
    content: "Просим вас принять приглашение на вечерний приём по случаю нашей свадьбы. Будем рады встрече с вами.",
  },
  {
    id: "classic-waltz", category: "classic", title: "Вечер с танцами",
    content: "Приглашаем вас на свадебный вечер с танцами. Будем рады, если вы присоединитесь к нам сразу после первого танца.",
  },
  {
    id: "classic-registered", category: "classic", title: "С просьбой об ответе",
    content: "Мы выбрали дату свадьбы и с радостью приглашаем вас на торжество. Пожалуйста, сообщите нам заранее, сможете ли вы приехать.",
  },
  {
    id: "romantic-date", category: "romantic", title: "Начало традиции",
    content: "У нас появилась дата, которую мы теперь будем обводить в каждом новом календаре. Впишите её и в свой, пожалуйста. В этот день мы женимся и очень ждём вас!",
  },
  {
    id: "romantic-garden", category: "romantic", title: "Рука в руке",
    content: "Мы будем держать друг друга за руки и, наверное, волноваться так, что голос задрожит. Приходите на нашу свадьбу услышать, как мы скажем друг другу «да».",
  },
  {
    id: "romantic-brunch", category: "romantic", title: "Планы на жизнь",
    content: "Нам хочется и через пятьдесят лет сидеть рядышком за завтраком и вспоминать, как мы поженились. А пока зовём вас на свадьбу!",
  },
  {
    id: "romantic-weekend", category: "romantic", title: "Наши воспоминания",
    content: "Как нам хочется и через много лет сидеть с вами за столом и вспоминать, как мы поженились. Приезжайте на свадьбу!",
  },
  {
    id: "romantic-playlist", category: "romantic", title: "Под одну песню",
    content: "Как было бы здорово однажды услышать по радио песню и всем разом вспомнить нашу свадьбу. Приходите танцевать с нами!",
  },
  {
    id: "romantic-city", category: "romantic", title: "Необычное свидание",
    content: "Обычно на свидания мы ходим вдвоём. А на это хотим позвать всех, кого любим. Мы женимся и очень ждём вас на свадьбе!",
  },
  {
    id: "romantic-sunset", category: "romantic", title: "Муж и жена",
    content: "«Познакомьтесь, это мой муж». «А это моя жена». Пока ещё непривычно, правда? Приходите на нашу свадьбу, будем привыкать вместе.",
  },
  {
    id: "funny-practice", category: "funny", title: "Нужна подсказка",
    content: "Мы женимся и зовём вас на церемонию. Если после вопроса «Согласны ли вы?» повиснет пауза, смело подсказывайте. Мы согласны!",
  },
  {
    id: "funny-plus", category: "funny", title: "Приглашаем единогласно",
    content: "На вопрос «Зовём?» у нас два «да». Очень рассчитываем на третье. Придёте к нам на свадьбу?",
  },
  {
    id: "funny-toast", category: "funny", title: "Тост в два слова",
    content: "Ждём вас на свадьбе! Тем, кто волнуется из-за тоста, дарим готовый текст: «За молодых!» Можете даже читать по бумажке.",
  },
  {
    id: "funny-photos", category: "funny", title: "Никто не моргает",
    content: "Приходите на нашу свадьбу! Очень хотим, чтобы вы попали в семейный альбом. Даже если моргнёте. Даже если мы моргнём.",
  },
  {
    id: "funny-chat", category: "funny", title: "Из переписки в гости",
    content: "Предлагаем перейти от «надо бы встретиться» к конкретной дате. Мы тут как раз женимся. Вы с нами?",
  },
  {
    id: "funny-shoes", category: "funny", title: "Зовём на танцпол",
    content: "Зовём вас на свадьбу! Выбирайте обувь с учётом того, что наша «последняя песня» может длиться часа два.",
  },
  {
    id: "funny-spoiler", category: "funny", title: "Финал известен",
    content: "Они встретились, влюбились и… Дальше приходите смотреть сами. Подсказка: это приглашение на свадьбу.",
  },
  {
    id: "minimal-yes", category: "minimal", title: "Два «да»",
    content: "Скоро скажем друг другу «да». Будьте с нами!",
  },
  {
    id: "minimal-table", category: "minimal", title: "К нашему столу",
    content: "Ждём вас за свадебным столом!",
  },
  {
    id: "minimal-formal", category: "minimal", title: "Просто приглашение",
    content: "Приглашаем вас на нашу свадьбу.",
  },
  {
    id: "minimal-circle", category: "minimal", title: "Для близких",
    content: "Небольшая свадьба, только свои. Ждём вас!",
  },
  {
    id: "minimal-dinner", category: "minimal", title: "Свадебный ужин",
    content: "Приглашаем вас на ужин в честь нашей свадьбы.",
  },
  {
    id: "minimal-toast", category: "minimal", title: "Первый тост",
    content: "Мы женимся! Поднимем бокалы вместе?",
  },
  {
    id: "minimal-rings", category: "minimal", title: "Кольца",
    content: "Приходите на церемонию. Мы обменяемся кольцами.",
  },
];

const aliases: Record<string, string[]> = {
  romantic: ["romantic", "романтично", "романтика"],
  classic: ["classic", "классика", "classic_text"], warm: ["warm", "теплые", "тёплые", "heartfelt", "soul"],
  modern: ["modern", "современные", "fresh", "new", "editorial"], funny: ["funny", "humor", "humour", "с юмором", "шутливые"],
  minimal: ["minimal", "minimalism", "минимализм"],
};

export function invitationChoices(catalog: InvitationTemplateOption[], mood: string, names?: { one: string; two: string }) {
  const seen = new Set<string>();
  const choices: InvitationTemplateOption[] = [];
  for (const item of [...library, ...catalog]) {
    const raw = item?.content?.trim();
    if (!raw || isRetiredInvitationSample(raw)) continue;
    const content = names ? personalizeInvitation(raw, names.one, names.two).trim() : raw;
    if (!content || seen.has(content)) continue;
    seen.add(content);
    if (mood === "all" || aliases[mood]?.includes((item.category || "classic").trim().toLowerCase())) {
      choices.push({ ...item, content });
    }
  }
  return choices;
}

export function personalizeInvitation(content: string, partnerOne: string, partnerTwo: string) {
  const one = partnerOne.trim();
  const two = partnerTwo.trim();
  const names = [one, two].filter(Boolean).join(" и ");
  return content.replace(/\{(names|partnerOne|partnerTwo)\}/g,
    (_, key) => key === "names" ? names : key === "partnerOne" ? one : two);
}
