import { contentBlockCodes, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/riviera/" + name + ".webp";

export function rivieraDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"barhatny-sezon-demo",partnerOneName:"Нина",partnerTwoName:"Глеб",
    photoComposer:{...newPhotoStudioComposer,edition:"RIVIERA",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-09-18",ceremonyTime:"17:00",countdownTitle:"До свадьбы",
    blockOrder:[...contentBlockCodes],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи",RSVP:"Вы с нами?"},
    invitationText:"В сентябре, когда море ещё тёплое, мы женимся! Приезжайте обнять нас, танцевать на террасе и встречать утро у воды.",
    galleryPhotos:["rail","swim","cafe"].map(photo),
    storyText:"Мы познакомились в поезде. Глеб уступил Нине нижнюю полку, а сам весь путь просидел рядом.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#fff3dc","#f8b036","#da4832","#42b7b2","#045253"],
    dressMoodboard:["dress","suit"].map(photo),
    venuePhoto:photo("terrace"),venueName:"Терраса «Лето»",venueAddress:"Сочи, Приморская ул., 3",
    mapLatitude:null,mapLongitude:null,transferTime:"15:20",transferMeetingPoint:"От вокзала Сочи",
    transferDescription:"Встречаемся у фонтана. Обратно в 23:30.",
    wishlistText:"Вместо букета привезите нам открытку из вашего города. Напишите на ней, куда нам однажды стоит поехать вдвоём.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Алиса",coordinatorPhoto:photo("host"),coordinatorRole:"Координатор",
    faqItems:[
      {id:"stay",question:"Где остановиться?",answer:"В отеле рядом с террасой есть несколько номеров. Напишите Алисе, она поможет с бронью."},
      {id:"kids",question:"Можно с детьми?",answer:"Конечно! Скажите Алисе, сколько лет ребятам. Мы подготовим для них места за столом."},
      {id:"pack",question:"Что взять с собой?",answer:"На террасе к вечеру поднимается ветер. Захватите лёгкую накидку и удобную обувь для танцев."},
    ],
  };
}
