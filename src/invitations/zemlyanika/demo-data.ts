import type { Invitation } from "../contract";
import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const base = "/invitations/zemlyanika/";
export const summerDemo: Invitation = {
  couple:["Алиса","Михаил"], date:"2027-07-17", startsAt:Date.parse("2027-07-17T16:40:00+03:00"),
  portrait:{url:base+"cover.webp",position:"50% 40%",fit:"cover",zoom:1},
  greeting:"Дорогие Анна и Илья!",
  message:"В этот день за одним столом в яблоневом саду соберутся самые близкие. Мы женимся и очень хотим, чтобы вы были рядом!",
  countdown:"До нашей встречи",
  gallery:["walk","hands","table"].map(id=>base+id+".webp"),
  storyText:"Мы познакомились на даче у друзей. Миша искал дорогу к реке, а я вызвалась его проводить. До реки мы в тот день так и не дошли.",
  schedule:[
    {time:"16:00", title:"Сбор в саду", icon:"welcome"},
    {time:"16:40", title:"Обмен клятвами", icon:"vows"},
    {time:"17:30", title:"Праздничный ужин", icon:"dinner"},
    {time:"19:00", title:"Первый танец", icon:"dance"},
    {time:"21:30", title:"Торт и чай", icon:"cake"},
  ],
  venue:{name:"Яблоневая дача",address:"Звенигород, ул. Садовая, 7",photo:base+"venue.webp"},
  travel:{time:"15:20",from:"У станции Звенигород",details:"Автобус встретит вас у главного выхода. Обратно отправляемся в 23:00."},
  dress:{colors:["#f6edd6","#e8b8b2","#b43528","#781923","#8c9257","#45492d"],photos:[]},
  wishes:{text:"У нас уже есть всё для дома, а заветная мечта одна на двоих. Будем благодарны за вклад в наше первое семейное путешествие.",
    flowers:"Вместо цветов можно принести любимую книгу с парой слов от вас.",gifts:[]},
  contact:{name:"Вера",role:"Координатор"},
  faq:[
    {question:"Можно приехать с детьми?",answer:"Конечно! В саду будет место для игр. Скажите нам заранее, сколько будет маленьких гостей."},
    {question:"Что взять с собой?",answer:"Вечером у реки прохладно. Прихватите что-нибудь тёплое и удобную обувь для прогулки."},
    {question:"Где оставить машину?",answer:"Справа от ворот есть парковка для гостей."},
  ],
  question:"Будете с нами?",
  chapters:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
  signature:"Пара зовёт",
};

export function zemlyanikaDemo(base:WeddingBuilderData):WeddingBuilderData {
  const d=summerDemo;
  return {
    ...base, slug:"zemlyanika-demo", partnerOneName:d.couple[0], partnerTwoName:d.couple[1],
    photoComposer:{...newPhotoStudioComposer,edition:"ZEMLYANIKA",soundtrack:true},
    blockOrder:[...d.chapters], moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:d.date, ceremonyTime:d.schedule[1].time, countdownTitle:d.countdown,
    coverPhoto:d.portrait!.url, heroImageDesktop:d.portrait!.url, heroImageMobile:d.portrait!.url,
    galleryPhotos:d.gallery, storyText:d.storyText, invitationText:d.message,
    timelineEvents:d.schedule.map((event,i)=>({...event,id:"summer-"+i})),
    colorPalette:d.dress.colors, dressMoodboard:d.dress.photos,
    venuePhoto:d.venue.photo ?? null, venueName:d.venue.name, venueAddress:d.venue.address,
    transferTime:d.travel.time, transferDescription:d.travel.details, transferMeetingPoint:d.travel.from,
    wishlistText:d.wishes.text, noFlowersEnabled:true, noFlowersText:d.wishes.flowers,
    coordinatorName:d.contact.name, coordinatorRole:d.contact.role,
    faqItems:d.faq.map((item,i)=>({...item,id:"faq-"+i})), blockHeadings:{RSVP:d.question},
  };
}
