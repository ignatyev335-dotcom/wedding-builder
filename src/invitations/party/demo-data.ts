import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/party/" + name + ".webp";

export function partyDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"svadebnaya-vecherinka-demo", partnerOneName:"Роман", partnerTwoName:"Алина",
    photoComposer:{...newPhotoStudioComposer,edition:"PARTY",soundtrack:true},
    coverPhoto:photo("couple"), heroImageDesktop:photo("couple"), heroImageMobile:null,
    weddingDate:"2027-02-20", ceremonyTime:"17:00", countdownTitle:"До свадьбы",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Аня и Лёша!",TIMELINE:"Программа",MAP:"Место встречи"},
    invitationText:"Мы женимся! Песню, под которую мы вчетвером танцевали весь прошлый Новый год, уже заказали.\n\nПриходите отмечать с нами. Начнём с объятий.",
    galleryPhotos:["date","hands","walk"].map(photo),
    storyText:"На первое свидание мы оба пришли с кофе. Проблема была в том, что мы договорились встретиться в кофейне. Пришлось идти гулять. За тот вечер мы прошли восемь километров и ни разу не посмотрели на часы.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"21:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#1237ca","#92c5ff","#bec3d0","#c8ec13","#121b45"],
    dressMoodboard:["gown","suit"].map(photo),
    venuePhoto:photo("loft"),venueName:"Лофт на Трёхгорке",venueAddress:"Москва, улица Рочдельская, 15",
    mapLatitude:null,mapLongitude:null,transferTime:"15:30",transferMeetingPoint:"от метро «Улица 1905 года»",
    transferDescription:"Ищите у выхода № 1 микроавтобус с синим бантом.",
    wishlistText:"Вместо букета принесите открытку. Подпишите её, а на обороте оставьте дату, когда нам стоит её прочитать.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Лена",coordinatorPhoto:photo("host"),coordinatorRole:"Координатор",
    faqItems:[
      {id:"pack",question:"Брать сменную обувь?",answer:"Да! Верхнюю одежду и зимние ботинки можно оставить в гардеробе у входа."},
      {id:"music",question:"Как заказать песню?",answer:"Напишите название в анкете ниже. Мы уже собираем плейлист для танцев."},
      {id:"home",question:"Как вернуться домой?",answer:"В 23:30 автобус отвезёт гостей обратно к метро. Если захотите уехать раньше, Лена поможет вызвать такси."},
    ],
  };
}
