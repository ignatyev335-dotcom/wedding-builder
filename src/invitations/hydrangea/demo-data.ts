import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/hydrangea/" + name + ".webp";

export function hydrangeaDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"golubaya-gortenziya-demo",partnerOneName:"Степан",partnerTwoName:"Варвара",
    photoComposer:{...newPhotoStudioComposer,edition:"HYDRANGEA",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-08-14",ceremonyTime:"17:00",countdownTitle:"До нашей встречи",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","DRESS_CODE","MAP","TRANSFER","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи"},
    invitationText:"Нам хочется, чтобы в день свадьбы хватило времени и на танцы, и на тот самый долгий разговор в стороне от всех.\n\nДавайте найдём для него скамейку в саду. Очень вас ждём!",
    galleryPhotos:["walk","hands","pier"].map(photo),
    storyText:"В тот август мы вышли на одну остановку раньше, чтобы подольше побыть вдвоём.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#8b9174","#385655","#81685a","#e2d0b4","#a4b9d8","#526a82","#142847"],
    dressMoodboard:["gown","suit"].map(photo),
    venuePhoto:photo("villa"),venueName:"Усадьба «Марьино»",venueAddress:"Ленинградская область, деревня Андрианово",
    mapLatitude:null,mapLongitude:null,transferTime:"14:30",transferMeetingPoint:"от метро «Московская»",
    transferDescription:"",
    wishlistText:"Вместо открытки принесите вашу любимую фотографию с нами. Соберём из них альбом.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Дарья",coordinatorPhoto:photo("darya"),coordinatorRole:"Координатор",
    faqItems:[
      {id:"parking",question:"Где оставить машину?",answer:"Парковка для гостей рядом с главным входом."},
      {id:"pack",question:"Что взять с собой?",answer:"В парке к вечеру прохладно. Прихватите что-нибудь тёплое и удобную обувь для танцев."},
      {id:"home",question:"Как вернуться домой?",answer:"В полночь от усадьбы отправится автобус до метро «Московская». Если соберётесь раньше, Даша поможет с такси."},
    ],
  };
}
