import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { lakeOrder, lakeQuestion } from "@/invitations/presets";

const photo = (name:string) => "/invitations/lake/" + name + ".webp";

export function lakeDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"dva-lebedya-demo",partnerOneName:"Фёдор",partnerTwoName:"Вера",
    photoComposer:{...newPhotoStudioComposer,edition:"LAKE",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,stripPhotos:[],
    blockOrder:[...lakeOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-08-21",ceremonyTime:"16:30",countdownTitle:"До свадьбы осталось",
    blockHeadings:{
      WELCOME:"Лена и Костя!",GALLERY:"Наша история",TIMELINE:"Программа дня",MAP:"Место встречи",
      RSVP:lakeQuestion,FOOTER:"До встречи!"
    },
    invitationText:"В тот вечер мы приехали к вам на чай, а Вера всё прятала руку под столом. Костя, как ты всё-таки заметил кольцо?\n\nВы первыми узнали о нашей помолвке. И сейчас нам очень хочется, чтобы в день свадьбы вы были рядом.",
    storyText:"Мы познакомились в книжном. Вера искала подарок подруге, а Федя посоветовал ей свою любимую книгу.\n\nЧерез неделю мы встретились за кофе. Вера принесла ту самую книгу. На полях у неё были вопросы, и на все нам не хватило одного вечера.\n\nТеперь у нас общая библиотека. И мы зовём вас на нашу свадьбу!",
    galleryPhotos:[1,2,3,4].map(n=>photo("story-"+n)),
    timelineEvents:[
      {id:"garden",time:"16:00",title:"Встреча в саду",icon:"welcome"},
      {id:"promise",time:"16:30",title:"Церемония",icon:"vows"},
      {id:"photo",time:"17:00",title:"Семейный портрет",icon:"photo"},
      {id:"meal",time:"18:00",title:"Ужин при свечах",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"}
    ],
    venuePhoto:photo("venue"),venueName:"Зал «Оранжерея»",venueAddress:"Парковая аллея, 8",
    mapLatitude:null,mapLongitude:null,transferTime:"15:30",transferMeetingPoint:"У фонтана на площади",
    transferDescription:"У автобуса вас встретит Ольга. Обратно отправляемся в 23:00 от главного входа в зал.",
    colorPalette:["#cbdce8","#96b7cc","#778eac","#344962","#192634"],dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"Если захочется оставить нам что-то на память, принесите любимую книгу и напишите на первой странице пару слов. В нашей библиотеке для них уже есть полка.",
    noFlowersEnabled:true,noFlowersText:"На следующий день мы уезжаем, поэтому просим обойтись без букетов.",wishlistItems:[],
    coordinatorName:"Ольга",coordinatorPhoto:photo("olga"),coordinatorRole:"Координатор",
    coordinatorText:"Ольга поможет с дорогой и подскажет, когда лучше устроить нам сюрприз.",
    faqItems:[
      {id:"rain",question:"Где будет церемония?",answer:"В саду недалеко от зала. Если пойдёт дождь, мы произнесём клятвы в оранжерее."},
      {id:"shoes",question:"Что взять с собой?",answer:"Вечером в саду бывает прохладно. Прихватите жакет или лёгкую накидку."},
      {id:"cars",question:"Можно приехать на машине?",answer:"Да. Справа от ворот есть парковка, для наших гостей она бесплатная."}
    ],
  };
}
