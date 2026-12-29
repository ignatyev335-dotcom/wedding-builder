import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { kissOrder, kissQuestion } from "@/invitations/presets";

const photo = (name:string) => "/invitations/kiss/" + name + ".webp";

export function kissDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"gorko-demo", partnerOneName:"Макс", partnerTwoName:"Лиза",
    photoComposer:{...newPhotoStudioComposer, edition:"KISS", soundtrack:true},
    coverPhoto:photo("couple"), heroImageDesktop:photo("couple"), heroImageMobile:null, stripPhotos:[],
    blockOrder:[...kissOrder], moduleVisibility:{...base.moduleVisibility, TRANSFER:true},
    weddingDate:"2027-07-17", ceremonyTime:"16:00", countdownTitle:"До свадьбы осталось",
    blockHeadings:{
      WELCOME:"Дорогие Аня и Ваня!", GALLERY:"С чего всё началось", TIMELINE:"План на день",
      MAP:"Где танцуем", RSVP:kissQuestion, FOOTER:"До встречи!"
    },
    invitationText:"Помните, как вы оставили нас вдвоём за столиком и на целый час «ушли за куртками»?\n\nКажется, пора признаться. Мы всё поняли ещё тогда. И до сих пор вам за это благодарны.\n\nПриходите к нам на свадьбу! Первый танец с гостями за вами.",
    storyText:"Сначала была одна тарелка пасты на двоих. Потом мы пропустили последний автобус и шли домой пешком.\n\nРовно через три года за тем же столиком Макс достал кольцо. Лиза сказала «да» ещё до того, как он успел открыть коробочку.\n\nТеперь зовём вас на свадьбу. Потанцуем?",
    galleryPhotos:[1,2,3,4].map(n=>photo("story-"+n)),
    timelineEvents:[
      {id:"welcome",time:"15:30",title:"Обнимаемся и знакомимся",icon:"welcome"},
      {id:"ceremony",time:"16:00",title:"Говорим «да»",icon:"vows"},
      {id:"friends",time:"16:30",title:"Общее фото",icon:"photo"},
      {id:"dinner",time:"17:30",title:"Ужин и первые тосты",icon:"dinner"},
      {id:"party",time:"19:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Торт с вишней",icon:"cake"}
    ],
    venuePhoto:photo("venue"), venueName:"Ресторан «Вишня»", venueAddress:"улица Садовая, 7",
    mapLatitude:null, mapLongitude:null, transferTime:"15:00", transferMeetingPoint:"У центрального входа в парк",
    transferDescription:"Узнаете наш автобус по красным лентам на зеркалах. Обратно отправляемся в 23:00.",
    colorPalette:["#ffbac9","#e82418","#940e32","#502b20","#24211d"], dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"На обороте открытки напишите название песни, под которую вы всегда танцуете. Соберём из них музыку для нашего первого семейного путешествия.",
    noFlowersEnabled:true, noFlowersText:"Сразу после свадьбы мы уедем в отпуск, поэтому просим прийти без цветов.", wishlistItems:[],
    coordinatorName:"Нина", coordinatorPhoto:photo("nina"), coordinatorRole:"Координатор",
    coordinatorText:"Если хотите взять микрофон, устроить сюрприз или уточнить дорогу, напишите Нине.",
    faqItems:[
      {id:"room",question:"Где будет церемония?",answer:"На лужайке у ресторана. Если пойдёт дождь, переместимся в зал с большими окнами."},
      {id:"parking",question:"Есть ли парковка?",answer:"Да, слева от главного входа. На въезде скажите, что вы на свадьбу Макса и Лизы."},
      {id:"dance",question:"Можно со сменной обувью?",answer:"Конечно! В гардеробе можно оставить коробку и переобуться перед танцами."}
    ],
  };
}
