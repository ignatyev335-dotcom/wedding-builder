import { studioBlockOrder, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/scarf/" + name + ".webp";

export function scarfDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"alyy-platok-demo",partnerOneName:"Иван",partnerTwoName:"Варвара",
    photoComposer:{...newPhotoStudioComposer,edition:"SCARF",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-07-17",ceremonyTime:"16:30",countdownTitle:"До свадьбы осталось",
    blockOrder:[...studioBlockOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи"},
    rsvpQuestionSettings:{...base.rsvpQuestionSettings,labels:{...base.rsvpQuestionSettings.labels,couple:"Анна и Илья, ждём ваш ответ до 1 июня."}},
    invitationText:"В июле мы снова едем в Плёс. На этот раз на свою свадьбу!\n\nОчень хотим, чтобы вы приехали и мы наконец показали вам наш яблоневый сад.",
    galleryPhotos:["walk","apple","ring"].map(photo),
    storyText:"Первое лето вдвоём мы провели в Плёсе. В тот же яблоневый сад мы вернулись через три года. Ваня взял с собой кольцо.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:30",title:"Церемония",icon:"vows"},
      {id:"supper",time:"17:30",title:"Праздничный ужин",icon:"dinner"},
      {id:"music",time:"19:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"},
    ],
    colorPalette:["#750d25","#c11118","#d18480","#efdbbf","#888c62"],
    dressMoodboard:["dress","suit"].map(photo),
    venuePhoto:photo("venue"),venueName:"Усадьба у реки",venueAddress:"Плёс, ул. Луначарского, 1",
    mapLatitude:null,mapLongitude:null,transferTime:"15:20",transferMeetingPoint:"Встречаемся у автостанции Плёса.",
    transferDescription:"Обратно в 23:30.",
    wishlistText:"Вместо букета принесите нам открытку. В первую годовщину мы перечитаем ваши пожелания.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Елена",coordinatorPhoto:photo("elena"),coordinatorRole:"Координатор",
    coordinatorText:"Подскажет дорогу и поможет устроить сюрприз.",
    faqItems:[
      {id:"parking",question:"Где припарковаться?",answer:"За воротами направо. Там оставили места для гостей."},
      {id:"family",question:"Можно ли с детьми?",answer:"Да, будем рады всей семье. Напишите нам, сколько детей приедет с вами."},
      {id:"evening",question:"Что взять с собой?",answer:"Вечером у реки прохладно. Захватите шаль или лёгкий пиджак."},
    ],
  };
}
