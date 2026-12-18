import type { WeddingBuilderData } from "@/entities/wedding/model";

export function makeBookDemo(demo:WeddingBuilderData):WeddingBuilderData {
  const art = (name:string) => "/vowly/firebird/"+name+".webp";
  const moments = [
    ["15:30","Встреча в саду"],["16:00","Обмен кольцами"],["17:00","Ужин на веранде"],
    ["19:30","Первый танец"],["21:00","Свадебный торт"],["22:30","Трансфер в город"],
  ];
  return {
    ...demo, designPolicy: "TEMPLATE_TIERS", slug: "firebird-demo",
    russianEdition: "BOOK",
    partnerOneName: "Александр", partnerTwoName: "Валентина",
    weddingDate: "2027-08-21", ceremonyTime: "16:00",
    coverPhoto: art("portrait"), heroImageDesktop: art("portrait"), heroImageMobile:null,
    venueName: "Коломенское", venueAddress: "Москва, проспект Андропова, 39", venuePhoto: art("estate"),
    invitationText: "Мы женимся! В том самом саду, где однажды проговорили до рассвета, мы скажем друг другу «да». Приезжайте обнять нас и встречать звёзды за большим семейным столом.",
    timelineEvents: moments.map(([time, title], i) => ({ id: "moment-" + i, time, title })),
    blockOrder: ["COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility: { ...demo.moduleVisibility, TRANSFER: true },
    galleryPhotos: ["walk","laugh","rings","dance","supper"].map(art),
    colorPalette: ["#f3dbb6","#d3954a","#b23620","#6c1723","#184135"],
    dressMoodboard: ["gown","attire"].map(art),
    transferMeetingPoint: "У метро «Каширская», выход № 2", transferTime: "15:00",
    transferDescription: "Собираемся в 14:45. Дарья встретит вас у автобуса с алой лентой. Обратно отправимся в 22:30 от главных ворот.",
    wishlistText: "У каждой семьи есть блюдо, за которым собираются все.",
    noFlowersEnabled: true, noFlowersText: "Вместо букета принесите нам такой рецепт, написанный от руки. Из ваших записок мы сошьём первую семейную книгу.",
    wishlistItems: [
      { id:"pie", title:"Форма для пирога", type:"ITEM", url:"" },
      { id:"lesson", title:"Урок гончарного дела", type:"EXPERIENCE", url:"" },
    ],
    coordinatorName: "Дарья", coordinatorRole: "Координатор свадьбы", coordinatorPhoto: art("host"),
    faqItems: [
      { id:"arrival", question:"Когда лучше приехать?", answer:"С половины четвёртого будем встречать вас в саду. Церемония начнётся в четыре." },
      { id:"weather", question:"А если пойдёт дождь?", answer:"У нас есть крытая веранда с видом на реку. Там и встретимся!" },
      { id:"shoes", question:"Что взять с собой?", answer:"Для прогулки по тропинкам сада захватите удобную обувь, а для вечера на веранде пригодится что-нибудь тёплое." },
    ],
    customQuestions: [{ id:"recipe", type:"TEXT", title:"Какое блюдо напомнит вам о доме?", options:[] }],
  };
}
