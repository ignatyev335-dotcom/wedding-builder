import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { desktopOrder } from "@/invitations/desktop";

export function orangerieDemo(base:WeddingBuilderData):WeddingBuilderData {
  const shot = (name:string)=>"/invitations/orangerie/"+name+".webp";
  return {
    ...base, slug:"oranzhereya-demo", partnerOneName:"Александр", partnerTwoName:"Валентина",
    photoComposer:{...newPhotoStudioComposer,edition:"IRIS",soundtrack:true},
    blockOrder:[...desktopOrder.ORANGERIE],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    coverPhoto:shot("couple"), heroImageDesktop:shot("couple"), heroImageMobile:shot("couple"),
    invitationText:"Мы нашли в Петербурге место, где даже в дождь пахнет летом. Приходите на нашу свадьбу в оранжерею!",
    weddingDate:"2027-08-14", ceremonyTime:"17:00", countdownTitle:"До свадьбы осталось",
    galleryPhotos:["city","rain","rings","walk"].map(shot),
    storyText:"Мы познакомились на прогулке по Петербургу. Начался дождь, и под одним зонтом мы прошли от Спаса на Крови до самой Невы.\n\nНа следующее утро у моей двери стояли ирисы.",
    timelineEvents:[
      {id:"arrival",time:"16:00",title:"Встреча гостей",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"meal",time:"18:30",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Танцы",icon:"dance"},
    ],
    venueName:"Оранжерея Таврического сада",venueAddress:"Санкт-Петербург, Шпалерная улица, 43",venuePhoto:shot("venue"),
    mapLatitude:null,mapLongitude:null,
    transferMeetingPoint:"Метро «Чернышевская»",transferTime:"15:20",
    transferDescription:"У выхода из метро вас встретит наш микроавтобус. Ориентир — табличка с ирисом.",
    colorPalette:["#fff1c8","#eab5ed","#771b9c","#bee5c2","#00834f"],
    dressMoodboard:["look0","look1","look2","look3"].map(shot),
    wishlistText:"Вместо букетов привезите открытку с историей о нас. Хотим собрать их в семейный альбом.",
    coordinatorName:"Елена",coordinatorRole:"Координатор",coordinatorPhoto:shot("host"),
    faqItems:[
      {id:"time",question:"Во сколько лучше приехать?",answer:"Сбор гостей в 16:00. До церемонии будет целый час, чтобы встретиться, погулять и сфотографироваться."},
      {id:"car",question:"Можно ли приехать на машине?",answer:"У главного входа нет своей парковки. Советуем воспользоваться трансфером от метро."},
      {id:"plans",question:"Что делать, если планы изменились?",answer:"Напишите Елене или поменяйте свой ответ в анкете."},
    ],
  };
}
