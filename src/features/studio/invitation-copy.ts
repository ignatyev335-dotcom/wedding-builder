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
    id: "warm-table", category: "warm", title: "За одним столом",
    content: defaultInvitationText,
  },
  {
    id: "warm-vows", category: "warm", title: "Сразу после «да»",
    content: "Мы уже представляем, как скажем друг другу «да», обернёмся и увидим ваши улыбки. Очень хотим, чтобы в эту минуту вы были рядом.",
  },
  {
    id: "warm-news", category: "warm", title: "Рассказать лично",
    content: "Как же хочется сказать это каждому из вас лично: мы женимся! А ещё больше хочется встретиться в день свадьбы и обнять всех по очереди.",
  },
  {
    id: "classic-vows", category: "classic", title: "Торжественная церемония",
    content: "Приглашаем вас на церемонию нашего бракосочетания. Для нас большая честь стать мужем и женой в присутствии родных и друзей.",
  },
  {
    id: "classic-family", category: "classic", title: "Рождение семьи",
    content: "Мы решили стать семьёй и приглашаем вас на нашу свадьбу. После церемонии будем рады видеть вас за праздничным столом.",
  },
  {
    id: "classic-toast", category: "classic", title: "Свадебный ужин",
    content: "Мы будем рады видеть вас за ужином в честь нашей свадьбы. Приглашаем вас поднять вместе с нами бокалы за начало семейной жизни.",
  },
  {
    id: "romantic-frame", category: "romantic", title: "Общая фотография",
    content: "Наша любимая фотография ещё не снята. На ней мы, только что ставшие мужем и женой, а рядом с нами вы. Приходите на нашу свадьбу!",
  },
  {
    id: "romantic-dance", category: "romantic", title: "Первый танец",
    content: "Первый танец оставьте нам двоим, а на второй выходите все. Именно так мы и хотим начать семейную жизнь. Ждём вас на свадьбе!",
  },
  {
    id: "romantic-small", category: "romantic", title: "Тихое «да»",
    content: "Иногда самое важное говорят совсем тихо. Приходите на нашу свадьбу и встаньте поближе, чтобы услышать, как мы скажем друг другу «да».",
  },
  {
    id: "funny-dance", category: "funny", title: "Группа поддержки",
    content: "Если во время первого танца мы собьёмся с шага, выходите к нам и делайте вид, что так и задумано. Ждём вас на свадьбе!",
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
    id: "warm-distance", category: "warm", title: "Утро после свадьбы",
    content: "Хотим на следующее утро вспоминать, как здорово было наконец собраться вместе. Приезжайте к нам на свадьбу, а мы постараемся наговориться с каждым.",
  },
  {
    id: "warm-thanks", category: "warm", title: "Общее воспоминание",
    content: "Представляете, сколько раз потом мы будем начинать разговор со слов «А помнишь, на нашей свадьбе…»? Приходите, будет что вспомнить!",
  },
  {
    id: "warm-kitchen", category: "warm", title: "Ещё пять минут",
    content: "Знаете эти «ещё пять минуточек», когда все уже в прихожей, а разговор никак не закончится? Вот о такой свадьбе мы мечтаем. Приходите!",
  },
  {
    id: "warm-friends", category: "warm", title: "За знакомство",
    content: "Мечтаем, чтобы к концу свадьбы уже никто не помнил, кто со стороны жениха, а кто со стороны невесты. Приезжайте знакомиться и праздновать!",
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
    id: "classic-parents", category: "classic", title: "Семейный праздник",
    content: "В день нашей свадьбы за одним столом встретятся две семьи. Будем рады, если вы присоединитесь к этому семейному празднику.",
  },
  {
    id: "classic-church", category: "classic", title: "Просьба о присутствии",
    content: "Мы вступаем в брак и просим вас присутствовать при этом важном для нас событии. С благодарностью примем ваши напутствия.",
  },
  {
    id: "classic-reception", category: "classic", title: "Вечерний приём",
    content: "В честь нашего бракосочетания мы устраиваем праздничный приём. Будем рады провести этот вечер в вашем обществе.",
  },
  {
    id: "classic-waltz", category: "classic", title: "Приглашение на танец",
    content: "Примите наше приглашение на свадебный вечер. После первого танца жениха и невесты будем рады видеть вас на танцполе.",
  },
  {
    id: "classic-registered", category: "classic", title: "Важная дата",
    content: "Просим вас сохранить эту дату для нашей свадьбы. Будем признательны, если вы заранее сообщите, сможете ли присутствовать на торжестве.",
  },
  {
    id: "romantic-date", category: "romantic", title: "Будущая годовщина",
    content: "Будем отмечать эту дату каждый год. В первый раз хотим отпраздновать её вместе с вами. Приглашаем вас на нашу свадьбу!",
  },
  {
    id: "romantic-garden", category: "romantic", title: "Две руки",
    content: "Сначала мы возьмём друг друга за руки. Потом на этих руках появятся кольца. А потом мы обнимем вас. Как же мы ждём этой встречи!",
  },
  {
    id: "romantic-brunch", category: "romantic", title: "На двоих",
    content: "Хочется прожить вместе тысячи самых обычных дней. А этот, свадебный, хочется провести ещё и с вами. Приезжайте!",
  },
  {
    id: "romantic-weekend", category: "romantic", title: "Через много лет",
    content: "Когда нас спросят, какой была наша свадьба, мы хотим переглянуться с вами и сказать: «А давайте расскажем вместе». Будьте с нами в этот день.",
  },
  {
    id: "romantic-playlist", category: "romantic", title: "Песня про нас",
    content: "Пусть у нас с вами появится песня, при первых звуках которой мы будем вспоминать нашу свадьбу. Приходите танцевать!",
  },
  {
    id: "romantic-city", category: "romantic", title: "Свидание",
    content: "Приглашаем вас на первое свидание с нашей будущей семьёй. Узнаете нас по двум совершенно счастливым лицам.",
  },
  {
    id: "romantic-sunset", category: "romantic", title: "Новые слова",
    content: "Как непривычно и как здорово будет говорить «мой муж» и «моя жена». Приходите услышать, как мы впервые назовём друг друга так.",
  },
  {
    id: "funny-practice", category: "funny", title: "На всякий случай",
    content: "Если от волнения забудем свои реплики на церемонии, подскажите из зала. Там всего одно слово: «Да!»",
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
    content: "Собираем самых близких. У нас свадьба!",
  },
  {
    id: "minimal-dinner", category: "minimal", title: "За ужином",
    content: "Отметим нашу свадьбу за ужином?",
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
