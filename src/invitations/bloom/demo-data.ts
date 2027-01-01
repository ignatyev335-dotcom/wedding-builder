import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { bloomOrder } from "@/invitations/presets";

const photo = (name:string) => "/invitations/bloom/" + name + ".webp";

export function bloomDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"v-tsvetu-demo",partnerOneName:"Миша",partnerTwoName:"Варя",
    photoComposer:{...newPhotoStudioComposer,edition:"BLOOM",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,stripPhotos:[],
    blockOrder:[...bloomOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-06-12",ceremonyTime:"16:00",countdownTitle:"До свадьбы осталось",
    blockHeadings:{
      WELCOME:"Лена и Артём!",GALLERY:"Это мы",TIMELINE:"План на день",MAP:"Увидимся в саду",
      FOOTER:"До встречи!"
    },
    invitationText:"Помните, как вы позвали нас на пикник, а сами опоздали на два часа? Мы успели съесть все персики и договориться о первом свидании.\n\nТеперь зовём вас на нашу свадьбу. В этот раз приходите вовремя!",
    storyText:"У нас не было ни пледа, ни штопора. Зато нашлись целый пакет персиков и два свободных часа.\n\nНа первом свидании Миша подарил Варе одну ромашку. На втором принёс горшок с целым кустом. Теперь на нашем балконе едва хватает места для двух стульев.\n\nЭтим летом мы женимся! Приходите обниматься и танцевать с нами.",
    galleryPhotos:[1,2,3,4].map(n=>photo("story-"+n)),
    timelineEvents:[
      {id:"hello",time:"15:30",title:"Лимонад и объятия",icon:"welcome"},
      {id:"yes",time:"16:00",title:"Говорим «да»",icon:"vows"},
      {id:"garden",time:"16:30",title:"Фото в саду",icon:"photo"},
      {id:"dinner",time:"17:30",title:"Ужин за общим столом",icon:"dinner"},
      {id:"dance",time:"19:30",title:"Танцы на траве",icon:"dance"},
      {id:"cake",time:"21:00",title:"Торт с вишней",icon:"cake"}
    ],
    venuePhoto:photo("venue"),venueName:"Дом со стеклянной крышей",venueAddress:"Цветочный переулок, 12",
    mapLatitude:null,mapLongitude:null,transferTime:"14:45",transferMeetingPoint:"У часов на площади",
    transferDescription:"Ищите белый автобус с красной лентой. Обратно поедем в 22:30 от ворот сада.",
    colorPalette:["#fceb9f","#fbb8cb","#d64936","#8eb7ea","#849455"],dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"Копим на путешествие в горы. Если хочется сделать нам подарок, будем рады вкладу в эту поездку.",
    noFlowersEnabled:true,noFlowersText:"Живые букеты оставьте в саду. У нас на балконе и так джунгли!",wishlistItems:[],
    coordinatorName:"Оля",coordinatorPhoto:photo("olga"),coordinatorRole:"Координатор",
    coordinatorText:"Оля знает, как добраться до сада и когда лучше устроить нам сюрприз.",
    faqItems:[
      {id:"rain",question:"А если дождь?",answer:"Мы всё равно увидимся в саду! Если начнёт накрапывать, перейдём под стеклянную крышу. Оттуда даже в дождь видно, как всё цветёт."},
      {id:"shoes",question:"На каблуках будет удобно?",answer:"В зале да, а вот танцевать мы собираемся ещё и на траве. Захватите балетки или кеды, чтобы не пришлось весь вечер спасать каблуки."},
      {id:"cars",question:"Где оставить машину?",answer:"Как проедете через ворота, сверните направо. Там парковка для наших гостей, платить за неё не нужно."}
    ],
  };
}
