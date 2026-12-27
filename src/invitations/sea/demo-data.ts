import type { WeddingBuilderData } from "@/entities/wedding/model";
import { desktopOrder } from "@/invitations/desktop";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

export function seaDemo(demo: WeddingBuilderData): WeddingBuilderData {
  const photo = (name:string) => "/invitations/sea/"+name+".webp";
  return {
    ...demo, slug:"more-na-dvoih-demo", partnerOneName:"Лев", partnerTwoName:"Марина",
    photoComposer:{...newPhotoStudioComposer,edition:"SEA",seaEdition:"PIER",soundtrack:true},
    blockOrder:[...desktopOrder.SEA],
    moduleVisibility:{...demo.moduleVisibility,TRANSFER:true},
    coverPhoto:photo("cover"), heroImageDesktop:photo("cover"), heroImageMobile:photo("cover"),
    weddingDate:"2027-07-17", ceremonyTime:"17:00",
    countdownTitle:"До свадьбы осталось",
    invitationText:"Этим летом мы женимся! Приглашаем вас к заливу, на нашу любимую пристань. Хотим встретить этот вечер с вами.",
    storyText:"В тот вечер мы собирались на часок к воде, а вернулись домой, когда уже развели мосты. С тех пор, если кто-то из нас говорит «давай ненадолго», второй берёт с собой тёплую кофту.",
    galleryPhotos:["sunset","hands","kiss"].map(photo),
    timelineEvents:[
      {id:"meet",time:"16:00",title:"Сбор гостей, аперитив",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Свадебная церемония",icon:"vows"},
      {id:"dinner",time:"19:00",title:"Ужин на террасе",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы у воды",icon:"dance"},
    ],
    venueName:"Яхт-клуб «Причал»", venueAddress:"Санкт-Петербург, Петровская коса, 9",
    venuePhoto:photo("deck"), transferTime:"15:30", transferMeetingPoint:"Метро «Крестовский остров»",
    transferDescription:"У выхода из метро вас будет ждать автобус с красным флажком.",
    dressMoodboard:["dress","jacket"].map(photo),colorPalette:["#F8ECDC","#CDB594","#93B1CE","#15284A","#D96E5C"],
    wishlistText:"Вместо букета принесите открытку из любимого города. С ваших пожеланий мы начнём наш семейный альбом.",
    noFlowersEnabled:false, wishlistItems:[],
    coordinatorName:"Дарья", coordinatorRole:"Координатор", coordinatorPhoto:photo("host"),
    coordinatorText:"Если в день свадьбы понадобится помощь, напишите или позвоните Даше.",
    faqItems:[
      {id:"time",question:"Во сколько приехать?",answer:"С четырёх будем встречать вас на террасе. Церемония начнётся в пять."},
      {id:"rain",question:"Что делать, если дождь?",answer:"Встретимся в зале с видом на залив. Он рядом с причалом."},
      {id:"return",question:"Как вернуться домой?",answer:"В 23:00 от входа в клуб отправится автобус до метро. Если вы на машине, её можно оставить на парковке клуба до следующего утра."},
    ],
  };
}
