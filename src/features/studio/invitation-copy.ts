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
    id: "warm-table", category: "warm", title: "Собраться вместе",
    content: defaultInvitationText,
  },
  {
    id: "warm-vows", category: "warm", title: "Первая мысль",
    content: "Когда мы начали думать, с кем хотим отпраздновать свадьбу, сразу вспомнили о вас. Будем очень рады, если вы придёте!",
  },
  {
    id: "warm-news", category: "warm", title: "Две хорошие новости",
    content: "У нас две новости. Первая: мы женимся! Вторая: совсем скоро увидимся, если вы скажете нам «да». Приглашаем вас на свадьбу!",
  },
  {
    id: "classic-vows", category: "classic", title: "Приглашение на свадьбу",
    content: "Приглашаем вас на нашу свадьбу. Для нас очень важно провести этот день вместе с вами.",
  },
  {
    id: "classic-family", category: "classic", title: "Семейный праздник",
    content: "С радостью приглашаем вас на наш первый семейный праздник. Будем рады видеть вас в день нашей свадьбы.",
  },
  {
    id: "classic-toast", category: "classic", title: "С особой радостью",
    content: "Мы рады сообщить, что решили пожениться. Примите наше приглашение на свадьбу!",
  },
  {
    id: "romantic-frame", category: "romantic", title: "Наше «да»",
    content: "Сначала мы сказали друг другу «да», а теперь с волнением ждём вашего ответа. Вы придёте к нам на свадьбу?",
  },
  {
    id: "romantic-dance", category: "romantic", title: "Ещё одно начало",
    content: "Нам так нравится быть вместе, что хочется провести так всю жизнь. Мы женимся и приглашаем вас на свадьбу!",
  },
  {
    id: "romantic-small", category: "romantic", title: "Общее фото",
    content: "Через много лет мы будем листать свадебный альбом и вспоминать, как всё было. Очень хотим увидеть на этих страницах вас.",
  },
  {
    id: "funny-dance", category: "funny", title: "Плюс один ответ",
    content: "Два «да» у нас уже есть. Теперь очередь за вами! Придёте на нашу свадьбу?",
  },
  {
    id: "funny-question", category: "funny", title: "Важный вопрос",
    content: "Один из нас уже задал важный вопрос, а второй ответил «да». Теперь спрашиваем вдвоём: вы с нами на свадьбе?",
  },
  {
    id: "funny-cake", category: "funny", title: "Планы на день",
    content: "Предлагаем вам планы на день: посмотреть, как мы волнуемся, обнять нас и отпраздновать нашу свадьбу вместе!",
  },
  {
    id: "minimal-hugs", category: "minimal", title: "Обнимемся",
    content: "Мы женимся! Приходите обниматься и праздновать.",
  },
  {
    id: "minimal-family", category: "minimal", title: "Семья",
    content: "Мы станем семьёй. Будьте рядом в этот день!",
  },
  {
    id: "minimal-party", category: "minimal", title: "Празднуем",
    content: "У нас свадьба! Давайте отметим её вместе.",
  },
  {
    id: "warm-home", category: "warm", title: "Хочется обнять",
    content: "Есть новости, которые хочется рассказывать при встрече, чтобы тут же обняться. Мы женимся! А за объятиями ждём вас на свадьбе.",
  },
  {
    id: "warm-album", category: "warm", title: "Те самые люди",
    content: "Мы оба хотим, чтобы на нашей свадьбе можно было оглянуться вокруг и увидеть родные лица. Поэтому это приглашение у вас.",
  },
  {
    id: "warm-distance", category: "warm", title: "По-настоящему",
    content: "Кажется, мы только сейчас поняли, что всё по-настоящему. Сидим вдвоём и зовём вас на собственную свадьбу. Как же мы этому рады!",
  },
  {
    id: "warm-thanks", category: "warm", title: "Вместе с вами",
    content: "Впереди у нас день, которого мы очень ждём. Мы станем семьёй! Приезжайте на свадьбу, нам будет так хорошо с вами.",
  },
  {
    id: "warm-kitchen", category: "warm", title: "Давно пора",
    content: "Давайте наконец соберёмся все вместе! У нас для этого есть отличный повод: мы женимся и зовём вас на свадьбу.",
  },
  {
    id: "warm-friends", category: "warm", title: "Среди своих",
    content: "Больше всего нам хочется провести свадьбу среди своих, много смеяться и никуда не спешить. Приходите, без вас будет совсем не то!",
  },
  {
    id: "warm-hands", category: "warm", title: "Так и представляем",
    content: "Уже представляем, как на нашей свадьбе увидим вас, замашем издалека и пойдём навстречу. Скорее бы!",
  },
  {
    id: "classic-honour", category: "classic", title: "Значимый день",
    content: "Совсем скоро мы станем семьёй. Надеемся, что в этот важный для нас день вы сможете быть рядом.",
  },
  {
    id: "classic-rings", category: "classic", title: "Близкий круг",
    content: "В день свадьбы мы собираем родных и друзей. С удовольствием приглашаем вас присоединиться к нам.",
  },
  {
    id: "classic-parents", category: "classic", title: "С уважением",
    content: "Будем признательны, если вы найдёте возможность приехать на нашу свадьбу. Ваше присутствие очень много для нас значит.",
  },
  {
    id: "classic-church", category: "classic", title: "Праздник для близких",
    content: "Нам хочется отметить начало семейной жизни в кругу близких людей. Приглашаем вас на свадьбу!",
  },
  {
    id: "classic-reception", category: "classic", title: "День свадьбы",
    content: "В день нашей свадьбы нам будет особенно приятно видеть вас рядом. Надеемся на скорую встречу!",
  },
  {
    id: "classic-waltz", category: "classic", title: "От нас двоих",
    content: "От всей души приглашаем вас на свадьбу. Мы оба будем очень рады встрече с вами.",
  },
  {
    id: "classic-registered", category: "classic", title: "Добрая новость",
    content: "Хотим поделиться радостной новостью о нашей предстоящей свадьбе и пригласить вас на праздник.",
  },
  {
    id: "romantic-date", category: "romantic", title: "Вдвоём и вместе",
    content: "Влюбились мы вдвоём, а праздновать хочется со всеми, кого мы любим. Приглашаем вас на нашу свадьбу!",
  },
  {
    id: "romantic-garden", category: "romantic", title: "Эта дата",
    content: "У нас появилась новая любимая дата. В этот день мы поженимся, и нам очень хочется, чтобы вы были рядом.",
  },
  {
    id: "romantic-brunch", category: "romantic", title: "До встречи",
    content: "Каждый раз, когда мы представляем нашу свадьбу, мы видим и вас. Давайте сделаем так, чтобы всё совпало!",
  },
  {
    id: "romantic-weekend", category: "romantic", title: "В первый раз",
    content: "Впереди у нас столько всего впервые. И совсем скоро мы впервые пригласим вас в гости уже как семья. А пока зовём на свадьбу!",
  },
  {
    id: "romantic-playlist", category: "romantic", title: "Про любовь",
    content: "В этот день мы будем много говорить о любви. И очень хотим сказать вам лично, как много вы для нас значите. Ждём вас на свадьбе!",
  },
  {
    id: "romantic-city", category: "romantic", title: "Счастливый момент",
    content: "У нас теперь есть повод каждый год вспоминать эту дату с улыбкой. Приходите на свадьбу, чтобы мы вспоминали её вместе!",
  },
  {
    id: "romantic-sunset", category: "romantic", title: "День на память",
    content: "Пусть у нас с вами появится ещё одно счастливое воспоминание. Приходите на нашу свадьбу!",
  },
  {
    id: "funny-practice", category: "funny", title: "Без намёков",
    content: "Мы могли бы долго подводить к главному, но у нас не хватает терпения. Мы женимся! И вы приглашены!",
  },
  {
    id: "funny-plus", category: "funny", title: "По семейным обстоятельствам",
    content: "Предлагаем отложить все дела по семейным обстоятельствам. Обстоятельства наши: мы женимся! Приходите праздновать.",
  },
  {
    id: "funny-toast", category: "funny", title: "Точно решено",
    content: "Мы всё обсудили, ещё раз обсудили и наконец решили: свадьбе быть! Празднуем вместе?",
  },
  {
    id: "funny-photos", category: "funny", title: "Не в чате",
    content: "В этот раз одних сердечек в чате нам мало. Хотим обняться по-настоящему! Мы женимся и зовём вас на свадьбу.",
  },
  {
    id: "funny-chat", category: "funny", title: "Поймали себя",
    content: "Поймали себя на том, что уже улыбаемся, хотя только рассылаем приглашения. Представляете, что будет на самой свадьбе? Приходите!",
  },
  {
    id: "funny-shoes", category: "funny", title: "Берите нас в планы",
    content: "У нас к вам очень приятная просьба: впишите нас двоих в свои планы на этот день. Мы женимся!",
  },
  {
    id: "funny-spoiler", category: "funny", title: "Вместо открытки",
    content: "Это приглашение можно открыть ещё сто раз. А вот наша свадьба будет только один раз. Очень ждём вас!",
  },
  {
    id: "minimal-yes", category: "minimal", title: "Просто «да»",
    content: "Мы сказали «да». А вы? Ждём вас на свадьбе!",
  },
  {
    id: "minimal-table", category: "minimal", title: "Важная дата",
    content: "Сохраните этот день для нас. Мы женимся!",
  },
  {
    id: "minimal-formal", category: "minimal", title: "Приглашаем",
    content: "Приглашаем вас на нашу свадьбу!",
  },
  {
    id: "minimal-circle", category: "minimal", title: "Свои люди",
    content: "На свадьбе хотим видеть своих. То есть вас!",
  },
  {
    id: "minimal-dinner", category: "minimal", title: "От двоих",
    content: "Мы зовём вас на свадьбу. И очень ждём!",
  },
  {
    id: "minimal-toast", category: "minimal", title: "Встреча",
    content: "Увидимся на нашей свадьбе?",
  },
  {
    id: "minimal-rings", category: "minimal", title: "Без лишних слов",
    content: "Нам важно, чтобы вы были рядом. Мы женимся!",
  },
];

export const letterAudiences = ["На ты", "На вы", "Для пары"] as const;
export type LetterAudience = typeof letterAudiences[number];

// Each row has a version for a friend, a single guest addressed formally and a couple.
const letters = {
  warm: [
    [
      "Нам обоим хочется увидеть тебя на нашей свадьбе. Приходи, будем обниматься!",
      "Когда мы представляем нашу свадьбу, вы всегда рядом. Как же хочется, чтобы так и было!",
      "У нас свадьба! Здорово будет увидеть вас вдвоём, крепко обнять и наконец-то отпраздновать всё вместе.",
    ],
    [
      "Мы женимся! Знаешь, о ком мы сразу подумали, когда стали звать гостей? О тебе. Очень ждём!",
      "Нам обоим так хочется увидеть вас на нашей свадьбе. Будем рады, если получится приехать!",
      "Составляя список гостей, мы сразу записали ваши имена рядом. Приходите на свадьбу, мы вас очень ждём!",
    ],
  ],
  romantic: [
    [
      "Мы станем семьёй! Хочется запомнить, как в этот день мы обнимаем тебя и говорим, как сильно любим.",
      "В нашей жизни начинается новая глава. Очень хочется, чтобы в первых строках были и вы. Ждём вас на свадьбе!",
      "Мы знаем, как хорошо быть вдвоём. А в день нашей свадьбы хотим, чтобы и вы двое были рядом с нами.",
    ],
    [
      "Представь, как через много лет мы вместе смотрим свадебные фотографии. И на одной из них мы обнимаем тебя. Приходи на нашу свадьбу!",
      "У нас теперь есть дата, которую мы будем отмечать каждый год. Приходите отпраздновать с нами самую первую!",
      "Однажды мы будем вспоминать нашу свадьбу. И очень хотим, чтобы у нас с вами было побольше общих историй про этот день.",
    ],
  ],
  funny: [
    [
      "Есть планы на нашу свадьбу? Надеемся, теперь есть. Ждём тебя!",
      "Можно занять один день в вашем календаре? У нас свадьба, и мы очень вас ждём!",
      "Это приглашение на двоих. Ответить можно за минуту, а обнимать вас на свадьбе будем гораздо дольше!",
    ],
    [
      "Кажется, тебе пора отменять все дела на эту дату. Мы женимся! Придёшь?",
      "Мы женимся! С нашей стороны всё решено. Остался один вопрос: вы с нами?",
      "Есть повод собраться вчетвером! Ладно, нас будет чуть больше. Мы женимся и зовём вас обоих!",
    ],
  ],
  classic: [
    [
      "Приглашаем тебя на нашу свадьбу. Для нас обоих очень важно провести этот день с тобой.",
      "С радостью приглашаем вас на нашу свадьбу. Мы очень ценим возможность провести этот день с вами.",
      "Мы будем рады видеть вас обоих на нашей свадьбе. Примите наше приглашение!",
    ],
    [
      "Мы решили пожениться и будем очень рады видеть тебя среди самых близких людей.",
      "Надеемся на встречу с вами в день нашей свадьбы. Для нас это будет большой радостью.",
      "Приглашаем вас двоих отпраздновать вместе с нами начало нашей семейной жизни.",
    ],
  ],
  minimal: [
    [
      "Мы женимся! Очень ждём тебя.",
      "Будем рады видеть вас на нашей свадьбе!",
      "Мы женимся! Как же мы ждём вас обоих!",
    ],
    [
      "Приходи на свадьбу. Нам важно, что ты рядом!",
      "У нас свадьба. Присоединяйтесь к празднику!",
      "Вы вдвоём и мы вдвоём. Увидимся на нашей свадьбе?",
    ],
  ],
} satisfies Record<Exclude<typeof invitationMoods[number]["value"], "all">, [string,string,string][]>;

export function letterChoices(mood: typeof invitationMoods[number]["value"], audience: LetterAudience) {
  const index = letterAudiences.indexOf(audience);
  const rows = mood === "all" ? invitationMoods.flatMap(({value}) => value === "all" ? [] : letters[value]) : letters[mood];
  return rows.map(row => ({ text: row[index] }));
}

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
