import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/blue/" + name + ".webp";

export function blueDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"siniy-chas-demo",partnerOneName:"Олег",partnerTwoName:"Яна",
    photoComposer:{...newPhotoStudioComposer,edition:"VOLGA",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-06-12",ceremonyTime:"17:00",countdownTitle:"До свадьбы",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","DRESS_CODE","MAP","TRANSFER","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи"},
    invitationText:"Мы столько раз собирались показать вам нашу любимую пристань. В этот раз у нас есть отличный повод: мы женимся!\n\nПриезжайте в Самару, будем праздновать до темноты.",
    galleryPhotos:["sailing","hands","pier"].map(photo),
    storyText:"Мы познакомились на последнем пароме. Теперь каждый июнь возвращаемся к этой пристани.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:30",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#f2dfc2","#c27b2b","#9a4427","#405e72","#072e32"],
    dressMoodboard:["dress","suit"].map(photo),
    venuePhoto:photo("terrace"),venueName:"Терраса «Причал»",venueAddress:"Самара, ул. Речная, 12",
    mapLatitude:null,mapLongitude:null,transferTime:"15:00",transferMeetingPoint:"от речного вокзала",
    transferDescription:"",
    wishlistText:"Вместо открытки принесите вашу любимую фотографию с нами. Соберём из них альбом.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Даша",coordinatorPhoto:photo("dasha"),coordinatorRole:"Координатор",
    faqItems:[
      {id:"kids",question:"Можно с детьми?",answer:"Конечно! Скажите Даше, сколько лет ребятам, чтобы мы подготовили для них места за столом."},
      {id:"pack",question:"Что взять с собой?",answer:"У воды к вечеру прохладно. Прихватите что-нибудь тёплое и удобную обувь для танцев."},
      {id:"home",question:"Как вернуться домой?",answer:"В полночь от террасы отойдёт автобус до речного вокзала. Если соберётесь раньше, Даша поможет с такси."},
    ],
  };
}
