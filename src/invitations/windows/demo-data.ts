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
      WELCOME:"Дорогие Даша и Миша!",GALLERY:"Окна напротив",TIMELINE:"Наш вечер",
      MAP:"У Фонтанки",RSVP:"Увидимся?",FOOTER:"До встречи у моста!"
    },
    invitationText:"Помните, как вы позвали нас обоих на новоселье? Два дома, один двор, а встретились мы только у вас на кухне.\n\nМы женимся! Очень хотим, чтобы в этот вечер вы снова были рядом.",
    storyText:"Из моей кухни было видно Ильино окно. Мы договорились, что два коротких мигания светом означают «пойдём гулять».\n\nТеперь у нас одна кухня. А когда кто-то из нас дважды щёлкает выключателем, второй уже ищет ключи.",
    galleryPhotos:["date","tram","bridge","waltz"].map(photo),
    timelineEvents:[
      {id:"friends",time:"16:00",title:"Встречаемся во дворе",icon:"welcome"},
      {id:"vows",time:"16:30",title:"Говорим друг другу «да»",icon:"vows"},
      {id:"walk",time:"17:00",title:"Гуляем у воды",icon:"photo"},
      {id:"tables",time:"18:00",title:"Ужин при свечах",icon:"dinner"},
      {id:"dance",time:"20:30",title:"Танцуем до темноты",icon:"dance"},
      {id:"cake",time:"22:00",title:"Вишнёвый торт",icon:"cake"}
    ],
    venuePhoto:photo("ballroom"), venueName:"Дом на набережной", venueAddress:"Санкт-Петербург, набережная реки Фонтанки, 21",
    mapLatitude:null,mapLongitude:null,transferTime:"15:30",transferMeetingPoint:"У метро «Гостиный двор»",
    transferDescription:"Выход на Невский проспект. У колоннады вас встретит Ася и проводит к нашему трамваю.",
    colorPalette:["#9eb1ce","#dfae95","#b7bcc7","#ae776a","#444e68"],dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"Принесите открытку с видом вашего любимого места. По субботам будем доставать по одной и отправляться туда на свидание.",
    noFlowersEnabled:true,noFlowersText:"Наутро мы уезжаем, поэтому просим обойтись без букетов.",wishlistItems:[],
    coordinatorName:"Ася",coordinatorPhoto:photo("asya"),coordinatorRole:"Координатор",
    coordinatorText:"Если не найдёте наш двор или захотите устроить сюрприз, напишите Асе.",
    faqItems:[
      {id:"entry",question:"Как найти вход?",answer:"Пройдите под арку со стороны набережной. Во дворе поверните налево к стеклянной двери."},
      {id:"rain",question:"Что делать, если дождь?",answer:"Встретим вас в зимнем саду. Зонтики для прогулки уже приготовили."},
      {id:"return",question:"Как уехать вечером?",answer:"В 23:00 от арки отправится автобус до Гостиного двора."}
    ],
  };
}
