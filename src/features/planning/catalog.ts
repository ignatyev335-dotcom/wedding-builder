import december from "./issues/december.json" with { type: "json" };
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
  search?: { title: string; description: string };
  published: string;
  modified?: string;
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
  "raspisanie-ot-dvuh-vstrech": "timeline",
  "dinner-guest-count": "budget",
  "pervaya-nedelya": "checklist",
  "plan-choosing-between-venues": "venues",
  "kalendar-oplat": "payments",
  "guests-generations": "seating",
  "furshet-ili-uzhin": "menu",
  "guests-rsvp": "seating",
  "imya": "seating",
  "svadba-bez-vedushchego": "timeline",
  "vybor-goryachego": "seating",
  "yarusy-torta": "cake",
  "ves-menyu": "menu",
  "igristoe-na-vstreche": "drinks",
  "ves-torta": "cake",
  "tayming-svadebnogo-dnya": "timeline",
  "transfer-za-gorod": "transfer",
  "family-wedding-portraits": "photos",
  "dinner-budget-priorities": "budget",
  "dinner-ceremony-costs": "budget",
  "nakopit-vdvoem": "budget",
  "sokratit-smetu": "budget",
  "dela-vdvoem": "checklist",
  "smeny": "checklist",
  "poslednyaya-nedelya": "checklist",
  "otgul": "checklist",
  "god-vperedi": "checklist",
  "loft-gruz": "venues",
  "zal-na-sluh": "venues",
  "usadba": "venues",
  "uchet-avansov": "payments",
  "den-svadby-oplata": "payments",
  "rassrochka-pokupok": "payments",
  "kolonny": "seating",
  "party-table-numbers": "seating",
  "ssora": "seating",
  "salat-na-bankete": "menu",
  "garnir": "menu",
  "dinner-family-style": "menu",
  "zakuski-po-shtukam": "menu",
  "nachinki-torta": "cake",
  "razrez-torta": "cake",
  "rano": "timeline",
  "utro-zheniha": "timeline",
  "plan-morning-wedding": "timeline",
  "gosti-opazdyvayut": "timeline",
  "plan-sunset-ceremony": "timeline",
  "syurpriz": "timeline",
  "oplata-avtobusa": "transfer",
  "guests-invitation-map": "transfer",
  "photo-brief": "photos",
  "wedding-morning-photos": "photos",
  "second-camera": "photos",
  "post-wedding-shoot": "photos",
  "party-autumn-palette": "palette",
  "bridesmaids-mix": "palette",
  "matching-couple": "palette",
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
    const tiles = shots?.map((shot, i) => {
      const n = offsets[article.slug] + i;
      return { ...shot, src: `/articles/frames/${1 + Math.floor(n / 16)}-${n % 16}.webp` };
    }) ?? [];
    const frames = cover ? [cover, ...(cover.more ?? []), ...tiles] : tiles;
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
          example: index === section.paragraphs.length - 1 ? section.example : undefined,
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
  ...december.map(article => ({ ...article, tool: toolByArticle[article.slug] })),
  invitationTexts,
  invitationExamples,
  {
    slug: "kak-obyasnit-dress-kod",
    topic: "Стиль",
    title: "Как объяснить свадебный дресс-код, если палитры мало",
    search: {
      title: "Дресс-код в приглашении на свадьбу — примеры фраз",
      description: "Как объяснить гостям, насколько строго соблюдать палитру и в чём удобно будет танцевать в саду. Примеры для свободного выбора и свадьбы в белом.",
    },
    published: "2026-12-21",
    intro: "Гостье предстоит угадать, насколько нарядным будет вечер. Можно избавить её хотя бы от одной примерки.",
    lead: "В приглашении на свадьбу у двоюродной сестры жениха пять зелёных кружочков. В шкафу у неё платье точь-в-точь такого оттенка, как третий кружочек слева. Если бы дело было только в цвете, можно было бы захлопнуть дверцу и ждать субботы. В этом платье она каждый понедельник ведёт планёрку.",
    tool: "palette",
    image: guests,
    sections: [
      {
        title: "",
        paragraphs: [
          "У невесты с подругами есть общий чат. Там ещё в марте показали, кто в чём придёт, и даже договорились обменяться серёжками. А у сестры, которая впервые встретится с половиной родни, из всех подсказок пока только эти пять кружочков. Надевать шёлк или лён, убирать ли волосы наверх, брать ли с собой туфли на смену? Отправимся к ней в спальню на ту четверть часа, которую она собиралась потратить на примерку.",
          "На кровати уже лежит второе платье, синее, в мелкий белый горошек. В нём хочется танцевать до утра. Рядом с ним туфли на высоком каблуке и пара нарядных босоножек на плоской подошве. Сейчас сестре очень пригодились бы три дополнительных слова про вашу свадьбу. Например, «ужин под яблонями».",
        ],
        photo: guests,
      },
      {
        title: "Дорога от калитки до стола",
        paragraphs: [
          "Расскажите, где пройдёт вечер, так, как объяснили бы это по телефону. В саду длинный стол, танцевать пойдём на веранду, с собой стоит захватить что-нибудь на плечи. Уже по этой фразе можно отложить в сторону строгое платье и примерить к синему нарядный кардиган, который с прошлого лета ждёт своего часа.",
          "С туфлями пока неясно. В другом саду, где сестра была на свадьбе год назад, от входа до самого стола шла мощёная дорожка. У вас на пути к яблоням двадцать метров по газону. Это повод вписать в приглашение одну честную строчку про траву. Ей обрадуются даже гости, которые никогда в жизни не носили каблуков и как раз собирались надеть светлые замшевые ботинки.",
        ],
      },
      {
        title: "Насколько зелёным должно быть синее платье",
        paragraphs: [
          "Представьте, что вместе с фотографией из спальни к вам прилетело «Можно так?». Вы открыли сообщение, увидели знакомый белый горошек и заулыбались. Как бы вы ответили? Вполне возможно, в первой же фразе найдётся та самая подпись к палитре, которой сейчас не хватает.",
        ],
        example: "Нам очень нравится зелёный, от светлого шалфея до густого елового. Будем рады увидеть эти оттенки на празднике. А если у вас есть любимый наряд другого цвета, с удовольствием ждём вас в нём.",
      },
      {
        title: "",
        paragraphs: [
          "Тем временем муж сестры уже нашёл в интернете два зелёных пиджака. Каждый стоит дороже поездки на свадьбу. Вспомните, как вы представляли его себе за столом под яблонями. Скорее всего, в светлой рубашке с закатанными рукавами. Давайте соберём всё приглашение к летнему ужину на одной карточке.",
        ],
        example: "Ужинаем в саду под яблонями, танцевать пойдём на веранду. Платье, комбинезон или брюки с рубашкой подойдут одинаково хорошо. Пиджак и галстук по желанию. Если захочется добавить зелёного, хватит платка в кармане. От калитки идём по траве, так что берегите каблуки. К вечеру у реки свежо, захватите что-нибудь потеплее.",
      },
      {
        title: "Когда цвет действительно важен",
        paragraphs: [
          "Бывает, что весь замысел строится вокруг одного цвета. Невеста выбрала алое платье, а гостей мечтает видеть в белом. Даже родная сестра может засомневаться, удобно ли надевать белое на чужую свадьбу. Вот тут очень пригодится объяснение от первого лица.",
        ],
        example: "Я буду в алом, а вас мы просим прийти в белом. Подойдут и молочные, и сливочные оттенки. Обувь и аксессуары выбирайте любого цвета. Если с нарядом сложно, напишите мне, пожалуйста, придумаем что-нибудь вместе.",
      },
      {
        title: "",
        paragraphs: [
          "За последним обещанием хорошо бы иметь в запасе хотя бы одну идею. Если всё дело в общей фотографии на берегу, можно самим запастись белыми рубашками разных размеров и предложить накинуть их на время съёмки тем, кто хочет поучаствовать. Поговорите об этом, пока никто ещё не отправился за покупками.",
          "В нашей истории за пятнадцать минут нашлось всё, вплоть до зелёного платка в карман пиджака, который муж уже передумал надевать. Платок, кстати, можно повязать на ручку сумки. С синим в горошек получается замечательно.",
        ],
      },
    ],
  },
  {
    slug: "svadba-bez-tsvetov",
    topic: "Оформление",
    title: "Куда деть цветы после свадьбы, если утром уже в отпуск",
    search: {
      title: "Куда деть букеты после свадьбы и как довезти их из загса",
      description: "Кому передать цветы во время поздравлений, куда отвезти их до открытия ресторана и как потом вспомнить, от кого те самые пионы.",
    },
    published: "2026-12-21",
    intro: "Пока очередь на поздравление движется к молодожёнам, букеты путешествуют в обратном направлении. Проследим за одним из них.",
    lead: "На первом снимке вы обнимаете маму и держите охапку розовых пионов. На втором с вами друзья, пионы те же. А подарила их, кажется, тётя, которая подошла первой и сразу отошла, уступая место остальным. К утру, когда придёт пора прощаться с цветами, вам очень захочется знать, чьи же они всё-таки были.",
    image: bouquets,
    sections: [
      {
        title: "",
        paragraphs: [
          "Внимательно посмотрите на левый край свадебных фотографий у загса. Там из кадра в кадр переходит одна и та же протянутая рука. Ваш школьный друг уже минут пять ждёт, когда вы наконец отдадите ему цветы. Накануне он вызвался отвезти их в ресторан и сейчас впервые по-настоящему задумался, как всё это поместится в его маленькую машину.",
          "В помощники ему хорошо бы позвать ещё кого-нибудь с телефоном и несколькими чистыми карточками. Пока один принимает букет, второй успевает снять цветы вместе с открыткой. На словах всё просто, в жизни у трёх букетов из четырёх открыток может вовсе не оказаться. Тогда выручит имя, наспех написанное на карточке и попавшее в кадр рядом с пионами. Это заодно первая строчка в будущем письме с благодарностью.",
          "Когда выйдете на стоянку, цветы, скорее всего, уже займут весь задний ряд. На этом месте собирались ехать ваша сестра с мужем и сыном. Накануне оставьте им три места в другой машине, а другу дайте телефон человека, который откроет ресторан. Пусть у цветов будет своя короткая дорога, пока вы с фотографом гуляете в парке.",
        ],
        photo: bouquets,
      },
      {
        title: "Ключ от зала появится к пяти",
        paragraphs: [
          "Может статься, что на том конце провода вам очень обрадуются и предложат подъехать часика через три. У ресторана своя жизнь, ещё заканчивается предыдущая встреча, а свободные вазы поедут к вам вместе с декоратором. На этот случай прикиньте, чья кухня по пути от загса и кто из близких может ненадолго заскочить домой.",
          "Там довольно скоро выяснится, что ваз две, причём одна годится разве что для ландышей. На кухонном столе окажутся банки, высокий кувшин, ведро для шампанского, которое родители привезли с юга лет пятнадцать назад. К самой большой охапке пионов после некоторого колебания примерят широкую кастрюлю. Если за цветами вечером ещё кто-то приедет, пусть у каждой такой импровизированной вазы останется записка с именем будущего хозяина.",
        ],
        photo: {
          src: "/articles/piony.webp",
          alt: "Пионы в кастрюле, хризантемы в банке и розы в хрустальной вазе на кухне",
          caption: "Самую большую охапку пионов лучше всех держит кастрюля с широким дном.",
        },
      },
      {
        title: "Кому достанется это утро",
        paragraphs: [
          "В том, чтобы увезти все букеты домой, есть одно огромное удовольствие. Пока закипает чайник, вы впервые видите, что среди роз прячется веточка смородины, а у маминых соседей на даче уже распустился душистый горошек. Вчера у загса было совершенно некогда разглядеть, что же у вас в руках.",
          "Но если в шесть утра вас ждёт машина в аэропорт, подумайте, кто из родных обрадуется такому завтраку. Бабушка всю жизнь выращивает георгины и за ужином не спускала глаз с маленьких кремовых шариков. Спросите, хочет ли она забрать их, пока у вас ещё есть время дойти вместе до стола с цветами. Вручать ей у такси всё, что не вошло в багажник, куда менее приятно.",
          "К вечеру возле подаренных букетов наверняка окажутся цветы из оформления. До того как предложить их гостям, узнайте у декоратора, что он увозит с собой, можно ли разобрать композиции и в чём их отдавать. Вазы могут быть арендованными, а срезанные коротко стебли едва достанут до воды в высокой вазе дома. Если заготовить бумагу и ленту, небольшие букетики можно собрать прямо за столом после чая.",
        ],
      },
      {
        title: "Если улетают обе семьи",
        paragraphs: [
          "Остаётся ещё один ход, и сделать его можно за месяц до свадьбы. Скажите про отъезд в приглашении. Если вам в самом деле хочется увидеться с родными после поездки, подскажите, когда вы вернётесь.",
        ],
        example: "Мы улетаем наутро после свадьбы, и нам жалко будет оставить букеты в пустом доме. Пожалуйста, приходите без цветов. С 25 июля мы дома и будем рады встречам на нашей кухне.",
      },
      {
        title: "",
        paragraphs: [
          "Тётя с пионами всё равно может прийти с охапкой. Она ведь подбирала кусты по сроку цветения ещё прошлой осенью. Обнимите её и дайте другу сделать тот самый снимок с краю. Из аэропорта отправите ей в ответ второй. На нём мама накануне отъезда пьёт чай из крошечной чашки рядом с огромной кастрюлей розовых пионов.",
        ],
      },
    ],
  },
  ...issue("2026-12-21", [history, plan, guestsIssue, dinner, party, photo]),
  ...issue("2026-12-21", [arrange, feast, people, celebrate, heritage, look]),
];
