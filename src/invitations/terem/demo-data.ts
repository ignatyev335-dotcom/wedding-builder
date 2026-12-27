import { studioBlockOrder, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/terem/" + name + ".webp";

export function teremDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"reznoy-terem-demo",partnerOneName:"Иван",partnerTwoName:"Варвара",
    photoComposer:{...newPhotoStudioComposer,edition:"TEREM",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-07-17",ceremonyTime:"16:30",countdownTitle:"До свадьбы осталось",
    blockOrder:[...studioBlockOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи",RSVP:"Вы с нами?"},
    invitationText:"Будем счастливы разделить с вами день нашей свадьбы!",
    galleryPhotos:["walk","boat","pier"].map(photo),
    storyText:"В Плёс мы приехали на один день. Взяли лодку на час, а вернули на закате. Через год на той же пристани Ваня достал из кармана кольцо.",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:30",title:"Церемония",icon:"vows"},
      {id:"supper",time:"17:30",title:"Ужин на веранде",icon:"dinner"},
      {id:"music",time:"19:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"},
    ],
    colorPalette:["#ffefd6","#ce857a","#bf0e13","#771326","#452823"],
    dressMoodboard:["dress","suit"].map(photo),
    venuePhoto:photo("venue"),venueName:"Дом у реки",venueAddress:"Плёс, улица Луначарского, 1",
    mapLatitude:null,mapLongitude:null,transferTime:"15:20",transferMeetingPoint:"У автостанции Плёса",
    transferDescription:"Елена встретит вас у главного входа. Обратно отправляемся в 23:30.",
    wishlistText:"Вместо цветов напишите нам пару тёплых строк. Сложим ваши письма в шкатулку и откроем её в первую годовщину.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Елена",coordinatorPhoto:photo("elena"),coordinatorRole:"Координатор",
    coordinatorText:"Подскажет дорогу и поможет подготовить для нас сюрприз.",
    faqItems:[
      {id:"parking",question:"Где парковка?",answer:"Сразу за воротами поверните направо. Там вас встретит Елена."},
      {id:"family",question:"Можно с детьми?",answer:"Конечно! Для ребят мы приготовили игры в саду."},
      {id:"evening",question:"Что взять с собой?",answer:"После заката у воды прохладно. Захватите шаль или лёгкий пиджак."},
    ],
  };
}
