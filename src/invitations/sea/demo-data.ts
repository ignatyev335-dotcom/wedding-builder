import type { WeddingBuilderData } from "@/entities/wedding/model";
import { desktopOrder } from "@/invitations/desktop";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

export function seaDemo(demo: WeddingBuilderData): WeddingBuilderData {
  const photo = (name:string) => "/invitations/sea/"+name+".webp";
  return {
    ...demo, slug:"more-na-dvoih-demo", partnerOneName:"Марина", partnerTwoName:"Лев",
    photoComposer:{...newPhotoStudioComposer,edition:"SEA",soundtrack:true},
    blockOrder:[...desktopOrder.SEA],
    moduleVisibility:{...demo.moduleVisibility,TRANSFER:true},
    coverPhoto:photo("cover"), heroImageDesktop:photo("panorama"), heroImageMobile:photo("cover"),
    weddingDate:"2027-07-17", ceremonyTime:"17:00",
    invitationText:"Ждём вас на нашей свадьбе!",
    galleryPhotos:["sunset","kiss","hands"].map(photo),
    timelineEvents:[
      {id:"meet",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"19:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы",icon:"dance"},
    ],
    venueName:"Яхт-клуб «Причал»", venueAddress:"Санкт-Петербург, Петровская коса, 9",
    venuePhoto:photo("deck"), transferTime:"15:30", transferMeetingPoint:"Метро «Крестовский остров»",
    transferDescription:"Наш автобус с красным флажком будет ждать у выхода.",
    dressMoodboard:["dress","jacket"].map(photo),colorPalette:["#F8ECDC","#CDB594","#93B1CE","#15284A","#D96E5C"],
    wishlistText:"Вместо букета принесите открытку из любимого города. С ваших пожеланий мы начнём наш семейный альбом.",
    noFlowersEnabled:false, wishlistItems:[],
    coordinatorName:"Дарья", coordinatorRole:"Координатор", coordinatorPhoto:photo("host"),
    faqItems:[
      {id:"time",question:"Во сколько приехать?",answer:"С четырёх будем встречать вас на террасе. Церемония начнётся в пять."},
      {id:"rain",question:"Что делать, если дождь?",answer:"Встретимся в зале с видом на залив. Он рядом с причалом."},
      {id:"return",question:"Как вернуться домой?",answer:"В 23:00 от входа в клуб отправится автобус до метро."},
    ],
  };
}
