import invitationTexts from "./issues/tekst-priglasheniya-na-svadbu.json" with { type: "json" };
import invitationExamples from "./issues/tekst-priglasheniya-s-yumorom.json" with { type: "json" };
import frameIndex from "./frame-index.json" with { type: "json" };
import arrange from "./issues/arrange.json" with { type: "json" };
import feast from "./issues/feast.json" with { type: "json" };
import heritage from "./issues/heritage.json" with { type: "json" };
import people from "./issues/people.json" with { type: "json" };
import celebrate from "./issues/celebrate.json" with { type: "json" };
import look from "./issues/look.json" with { type: "json" };
import illustrations from "./illustrations.json" with { type: "json" };
import dinner from "./issues/dinner.json" with { type: "json" };
import history from "./issues/history.json" with { type: "json" };
import guestsIssue from "./issues/guests.json" with { type: "json" };
import party from "./issues/party.json" with { type: "json" };
import photo from "./issues/photo.json" with { type: "json" };
import plan from "./issues/plan.json" with { type: "json" };

export const tools = [
  { slug: "budget", heading: "Калькулятор бюджета свадьбы", title: "Бюджет свадьбы", image: "/invitations/meadow/dinner.webp",
    group: "Расходы", note: "Смета, резерв и стоимость на гостя",
    intro: "Посчитайте стоимость банкета, запас на непредвиденные расходы и остаток к оплате." },
  { slug: "checklist", heading: "Чек-лист подготовки к свадьбе", title: "Свадебный чек-лист", image: "/invitations/meadow/letter.webp",
    group: "Подготовка", note: "Дела и личные сроки от даты свадьбы",
    intro: "От первого списка гостей до последнего звонка на площадку. Отмечайте готовое и добавляйте свои дела." },
  { slug: "venues", heading: "Сравнение площадок для свадьбы", title: "Сравнение площадок", image: "/invitations/limonaia/village.webp",
    group: "Расходы", note: "Какой зал выгоднее с учётом аренды и минимума по кухне",
    intro: "Сравните вместимость и стоимость трёх залов с учётом меню, минимального заказа, обслуживания и аренды." },
  { slug: "payments", heading: "График платежей за свадьбу", title: "График платежей", image: "/invitations/meadow/ink.webp",
    group: "Расходы", note: "Кому, сколько и когда ещё заплатить",
    intro: "Запишите предоплаты и сроки по каждому договору. Узнайте, какой платёж следующий и сколько осталось внести." },
  { slug: "seating", heading: "План рассадки гостей на свадьбе", title: "Рассадка гостей", image: "/invitations/limonaia/plate.webp",
    group: "Банкет", note: "Как разделить зал на столы и оставить друзей вместе",
    intro: "Распределите гостей по столам, не разделяя семьи и компании, и передайте план площадке." },
  { slug: "menu", heading: "Расчёт меню на свадебный банкет", title: "Банкетное меню", image: "/invitations/limonaia/bowl.webp",
    group: "Банкет", note: "Сколько блюд заказать на общие столы",
    intro: "Переведите граммы на гостя в количество блюд с учётом веса каждой тарелки и запаса." },
  { slug: "drinks", heading: "Калькулятор напитков на свадьбу", title: "Расчёт напитков", image: "/invitations/limonaia/pitcher.webp",
    group: "Банкет", note: "Список покупок в бутылках, литрах и рублях",
    intro: "Переведите заказ воды, соков и алкоголя из порций в бутылки. Для каждого напитка можно выбрать свою тару." },
  { slug: "cake", heading: "Расчёт веса свадебного торта", title: "Свадебный торт", image: "/invitations/meadow/cake.webp",
    group: "Банкет", note: "Вес, количество порций и цена у кондитера",
    intro: "Рассчитайте вес торта с учётом размера куска, запаса, минимального заказа и шага округления." },
  { slug: "timeline", heading: "Тайминг свадебного дня", title: "Расписание дня", image: "/invitations/meadow/dance.webp",
    group: "День свадьбы", note: "Во сколько закончится вечер с учётом пауз и дороги",
    intro: "Составьте тайминг свадьбы с паузами на переезды и отправьте расписание ведущему и координатору." },
  { slug: "transfer", heading: "Расчёт трансфера гостей на свадьбу", title: "Трансфер гостей", image: "/invitations/meadow/bus.webp",
    group: "День свадьбы", note: "Сколько рейсов заказать туда и обратно",
    intro: "Рассчитайте число рейсов, свободные места и стоимость развозки гостей для каждого направления." },
  { slug: "photos", heading: "Список кадров для свадебной фотосессии", title: "Список кадров", image: "/invitations/meadow/photo.webp",
    group: "День свадьбы", note: "Какие моменты попросить снять фотографа",
    intro: "Выберите сюжеты для съёмки от сборов до финала вечера, добавьте свои идеи и передайте список фотографу." },
  { slug: "palette", heading: "Палитра для свадебного дресс-кода", title: "Палитра свадьбы", image: "/invitations/meadow/posy.webp",
    group: "Подготовка", note: "Цвета дресс-кода и открытка для гостей",
    intro: "Соберите пять оттенков для дресс-кода и сохраните палитру картинкой, чтобы отправить гостям." },
] as const;

type Photo = { src: string; alt: string; caption: string };

const guests = {
  src: "/articles/gosti.webp",
  alt: "Гости за столом в тёмно-зелёном, песочном и светло-зелёном",
  caption: "У двух гостей за столом зелёный, но на снимке между ними почти весь диапазон от светлого до тёмного. Общая палитра допускает и такой контраст.",
};

const bouquets = {
  src: "/articles/bukety.webp",
  alt: "Букеты пионов и роз заняли заднее сиденье машины",
  caption: "Букеты заняли весь задний ряд. Кому из пассажиров понадобится другое место?",
};

type Article = {
  slug: string;
  topic: string;
  title: string;
  published: string;
  intro: string;
  lead: string;
  image?: Photo;
  tool?: typeof tools[number]["slug"];
  sections: {
    title: string;
    paragraphs: string[];
    example?: string;
    photo?: Photo;
  }[];
};

type Shot = { after: number; alt: string; src: string; caption?: string };
type Story = Omit<Article, "published"> & { shots?: Omit<Shot, "src">[] };

const toolByArticle: Partial<Record<string, Article["tool"]>> = {
  "dinner-guest-count": "budget",
  "pervaya-nedelya": "checklist",
  "plan-choosing-between-venues": "venues",
  "kalendar-oplat": "payments",
  "guests-generations": "seating",
  "ves-menyu": "menu",
  "igristoe-na-vstreche": "drinks",
  "ves-torta": "cake",
  "tayming-svadebnogo-dnya": "timeline",
  "transfer-za-gorod": "transfer",
  "family-wedding-portraits": "photos",
};

function issue(published: string, groups: Story[][]): Article[] {
  const offsets: Record<string, number> = frameIndex;
  const covers: Record<string, Shot & { more?: Shot[] }> = illustrations;
  const rows = Math.max(...groups.map(group => group.length));
  return Array.from({ length: rows }, (_, i) =>
    groups.flatMap(group => group[i] ? [group[i]] : [])
  ).flat().map(({ shots, ...article }) => {
    article.tool ??= toolByArticle[article.slug];
    const cover = covers[article.slug];
    const frames = shots?.map((shot, i) => {
      const n = offsets[article.slug] + i;
      return { ...shot, src: `/articles/frames/${1 + Math.floor(n / 16)}-${n % 16}.webp` };
    }) ?? (cover ? [cover, ...(cover.more ?? [])] : []);
    if (!frames.length) return { ...article, published };
    const notice = article.topic === "История и обычаи"
      ? "Художественная реконструкция, не архивный снимок." : "";
    const picture = ({ src, alt, caption }: Shot): Photo => ({
      src, alt, caption: [caption, notice].filter(Boolean).join(" "),
    });
    const sections: Article["sections"] = [];
    let offset = 0;
    for (const section of article.sections) {
      let start = 0;
      for (const [index] of section.paragraphs.entries()) {
        offset++;
        const frame = frames.find(item => item.after === offset);
        if (!frame) continue;
        sections.push({ title: start ? "" : section.title,
          paragraphs: section.paragraphs.slice(start, index + 1), photo: picture(frame) });
        start = index + 1;
      }
      if (start < section.paragraphs.length) {
        sections.push({ ...section, title: start ? "" : section.title, paragraphs: section.paragraphs.slice(start) });
      }
    }
    if (sections.filter(s => s.photo).length !== frames.length) {
      throw new Error("Проверьте позиции фото: " + article.slug);
    }
    return { ...article, published, image: picture(frames[0]), sections };
  });
}

export const articles: Article[] = [
  invitationTexts,
  invitationExamples,
  {
    slug: "kak-obyasnit-dress-kod",
    topic: "Стиль",
    title: "Пять зелёных кружочков и ни слова про сад. Дресс-код на свадьбе",
    published: "2026-12-21",
    intro: "Гостье предстоит угадать, насколько нарядным будет вечер. Можно избавить её хотя бы от одной примерки.",
    lead: "У вопроса «А ты в чём идёшь?» есть любопытная особенность. Его задают даже тогда, когда наряд уже выбран. Иногда достаточно услышать «Я тоже в длинном», чтобы спокойно закрыть шкаф.",
    tool: "palette",
    image: guests,
    sections: [
      {
        title: "",
        paragraphs: [
          "У подруг невесты есть общий чат. У двоюродной сестры жениха, которая впервые встретится с половиной родни, только приглашение. Она открывает его и видит пять зелёных кружочков. У неё есть платье точь-в-точь такого оттенка, как третий кружочек. Только в нём она каждый понедельник ведёт планёрку.",
          "Попробуем прочитать то же приглашение без палитры. «Будем ужинать в саду, а потом танцевать на деревянной веранде. Для платья в пол самое время, только под яблонями к вечеру мокрая трава». Теперь у гостьи есть два решения. Подхватить подол на пути от стола до веранды или сразу выбрать короткое платье.",
        ],
        photo: guests,
      },
      {
        title: "",
        paragraphs: [
          "К вечеру под яблонями будут шелестеть юбки десятка оттенков зелени. Вы примерно так и представляли себе свадьбу. А сестра всё ещё смотрит на третий кружочек. Чем точнее вы выверяли цвета в приглашении, тем строже ей кажется просьба.",
          "Прежде чем подбирать ещё один оттенок зелени, стоит ответить себе на её невысказанный вопрос. Если она придёт в синем, вы расстроитесь? Если нет, так и напишите под палитрой. А заодно покажите снимок компании, где все одеты примерно так, как вам нравится. По нему видна и степень нарядности, и разница в цвете.",
          "Бывает, что весь замысел как раз держится на точном совпадении. Скажем, невеста выбрала алое платье, а гостей мечтает увидеть в белом. Тут намёк особенно ненадёжен: даже родная сестра может решить, что белое на чужой свадьбе всё-таки надевать неловко. Прямое приглашение прийти во всём белом избавит её от сомнений, а разговор заранее даст время одолжить костюм или договориться с вами о другом варианте.",
          "Есть и свадьбы, на которых отдельная строчка об одежде только запутает. Если вы зовёте семью в ресторан, где много лет отмечаете дни рождения, все и так знают, кто в чём придёт. Зато как приятно получить от тех же людей приглашение на ужин с джазовым оркестром и припиской: «Если у вас в шкафу висит что-то слишком нарядное и вы всё ждёте случая, мы его наконец придумали».",
        ],
      },
    ],
  },
  {
    slug: "svadba-bez-tsvetov",
    topic: "Оформление",
    title: "Пока обе руки заняты. Куда деть цветы после свадьбы",
    published: "2026-12-21",
    intro: "Пока очередь на поздравление движется к молодожёнам, букеты путешествуют в обратном направлении. Проследим за одним из них.",
    lead: "На первом снимке вы обнимаете маму и держите охапку пионов. На втором рядом с вами друзья, пионы те же. А подарила их, кажется, тётя, которая подошла первой и сразу отошла, уступая место остальным.",
    image: bouquets,
    sections: [
      {
        title: "",
        paragraphs: [
          "Первые минуты после регистрации устроены так, что самый желанный подарок почти сразу приходится передать кому-нибудь за спину. Хочется обнять человека, взять открытку, поправить фату, которую прищемили в объятиях. За спиной тем временем вырастает целый цветочный магазин.",
          "Одной свободной руки на такую работу мало. Пусть за спиной у вас будут двое. Один принимает цветы, другой успевает щёлкнуть на телефон букет вместе с открыткой. Если открытки нет, за эти несколько секунд можно поймать в кадре и того, кто протянул букет.",
          "Спустя час у машины две задачи. Довезти гостей и разместить на заднем сиденье то, что до сих пор держали в руках десять человек. И тут пригодится короткий звонок в ресторан. Кто встретит букеты, пока вы гуляете с фотографом, и есть ли там куда их поставить?",
        ],
        photo: bouquets,
      },
      {
        title: "",
        paragraphs: [
          "Когда зал открывают только к ужину, самый короткий путь для цветов может вести домой с кем-нибудь из родных. Там первым делом придётся снять бумагу, развязать ленты и, чего доброго, смешать в одном ведре розы из двух разных охапок.",
          "А дома довольно быстро выяснится, что ваз всего две и одна из них годится разве что для ландышей. Если вы давно хотели узнать, зачем в семье хранят трёхлитровые банки, вот он, их звёздный час.",
        ],
        photo: {
          src: "/articles/piony.webp",
          alt: "Пионы в кастрюле, хризантемы в банке и розы в хрустальной вазе на кухне",
          caption: "Самую большую охапку пионов лучше всех держит кастрюля с широким дном.",
        },
      },
      {
        title: "",
        paragraphs: [
          "В этой домашней неразберихе есть удовольствие, ради которого и хочется увезти всё. Наутро, пока закипает чайник, можно наконец разглядеть, что среди роз прячется веточка смородины, а у маминых соседей на даче уже распустился душистый горошек. Вчера на это не было ни минуты.",
          "Если же утром вас ждёт самолёт, подумайте, кому из близких такое утро доставило бы радость. Бабушка, которая всю жизнь выращивает георгины, возможно, с удовольствием заберёт именно их. Об этом гораздо приятнее договориться с ней за ужином, пока есть время вместе выбрать цветы, чем вручать ей у такси всё, что не поместилось в багажник.",
          "Перед отъездом положите несколько лепестков между листами чистой бумаги и оставьте под тяжёлой книгой. Когда вы вернётесь, а лепестки высохнут, останется найти для них место в альбоме рядом с открыткой. Тут и пригодится тот торопливый снимок у дверей загса. Пионы всё-таки от тёти.",
        ],
      },
    ],
  },
  ...issue("2026-12-21", [history, plan, guestsIssue, dinner, party, photo]),
  ...issue("2026-12-21", [arrange, feast, people, celebrate, heritage, look]),
];
