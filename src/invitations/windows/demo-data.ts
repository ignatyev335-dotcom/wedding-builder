import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { windowsOrder } from "@/invitations/presets";

const photo = (name:string) => "/invitations/windows/" + name + ".webp";

export function windowsDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"okna-naprotiv-demo", partnerOneName:"Илья", partnerTwoName:"Соня",
    photoComposer:{...newPhotoStudioComposer,edition:"WINDOWS",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,stripPhotos:[],
    blockOrder:[...windowsOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-09-04",ceremonyTime:"16:30",countdownTitle:"До свадьбы осталось",
    blockHeadings:{
      WELCOME:"Дорогие Даша и Миша!",GALLERY:"Наша история",TIMELINE:"Наш вечер",
      MAP:"Место встречи",RSVP:"Увидимся?",FOOTER:"Ждём вас!"
    },
    invitationText:"Вы первыми узнали о нашей помолвке. До сих пор слышим, как вы в один голос крикнули «Наконец-то!»\n\nПриходите на нашу свадьбу. Очень хотим видеть вас рядом, когда скажем друг другу «да».",
    storyText:"На первом свидании мы зашли в кафе на полчаса. Заболтались до закрытия, а потом ещё два часа гуляли.\n\nТеперь мы женимся! Приходите на нашу свадьбу, чтобы снова проговорить до утра.",
    galleryPhotos:["date","garden","waltz"].map(photo),
    timelineEvents:[
      {id:"friends",time:"16:00",title:"Встречаем гостей",icon:"welcome"},
      {id:"vows",time:"16:30",title:"Говорим друг другу «да»",icon:"vows"},
      {id:"walk",time:"17:00",title:"Общее фото",icon:"photo"},
      {id:"tables",time:"18:00",title:"Ужин при свечах",icon:"dinner"},
      {id:"dance",time:"20:30",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"22:00",title:"Вишнёвый торт",icon:"cake"}
    ],
    venuePhoto:photo("ballroom"), venueName:"Банкетный зал «Лира»", venueAddress:"Садовая улица, 12",
    mapLatitude:null,mapLongitude:null,transferTime:"15:30",transferMeetingPoint:"У главного входа в парк",
    transferDescription:"Ищите табличку с нашими именами. У ворот вас встретят и проводят к автобусу.",
    colorPalette:["#9eb1ce","#dfae95","#b7bcc7","#ae776a","#444e68"],dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"Напишите на открытке идею для свидания. По субботам будем вытягивать по одной и пробовать всё, что вы придумали.",
    noFlowersEnabled:true,noFlowersText:"Наутро мы уезжаем, поэтому просим обойтись без букетов.",wishlistItems:[],
    coordinatorName:"Ася",coordinatorPhoto:photo("asya"),coordinatorRole:"Координатор",
    coordinatorText:"Если заблудитесь или захотите устроить нам сюрприз, напишите Асе.",
    faqItems:[
      {id:"entry",question:"Где пройдёт церемония?",answer:"В том же зале, что и ужин. Переезжать никуда не придётся."},
      {id:"parking",question:"Где оставить машину?",answer:"Справа от входа есть бесплатная парковка для гостей."},
      {id:"return",question:"Как уехать вечером?",answer:"В 23:00 автобус у входа в зал отвезёт вас обратно к парку."}
    ],
  };
}
