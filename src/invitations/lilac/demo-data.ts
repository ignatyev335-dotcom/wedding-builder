import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/lilac/" + name + ".webp";

export function lilacDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"mayskaya-siren-demo",partnerOneName:"Артём",partnerTwoName:"Мария",
    photoComposer:{...newPhotoStudioComposer,edition:"LILAC",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-05-22",ceremonyTime:"17:00",countdownTitle:"До свадьбы",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","DRESS_CODE","MAP","TRANSFER","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи"},
    invitationText:"У нас к вам приглашение на майскую прогулку. Только на этот раз мы будем в свадебных нарядах, а после пойдём ужинать со всеми, кого любим. Вы с нами?",
    galleryPhotos:["kiss","hands","walk"].map(photo),
    storyText:"В первый вечер мы трижды обошли один и тот же пруд. На четвёртом круге Артём признался, что его дом остался по другую сторону парка.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#f5e5ca","#cead9d","#c3aecb","#a9ae92","#5b3147"],
    dressMoodboard:["gown","suit"].map(photo),
    venuePhoto:photo("villa"),venueName:"Усадьба «Марьино»",venueAddress:"Ленинградская область, деревня Андрианово",
    mapLatitude:null,mapLongitude:null,transferTime:"14:30",transferMeetingPoint:"от метро «Московская»",
    transferDescription:"",
    wishlistText:"Принесите вместо букета открытку с историей о нас. Наутро прочтём их за завтраком на веранде.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Дарья",coordinatorPhoto:photo("darya"),coordinatorRole:"Координатор",
    faqItems:[
      {id:"parking",question:"Где оставить машину?",answer:"Парковка для гостей рядом с главным входом."},
      {id:"pack",question:"Что взять с собой?",answer:"В парке к вечеру прохладно. Прихватите что-нибудь тёплое и удобную обувь для танцев."},
      {id:"home",question:"Как вернуться домой?",answer:"В полночь от усадьбы отправится автобус до метро «Московская». Если соберётесь раньше, Даша поможет с такси."},
    ],
  };
}
