import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { lunaOrder, lunaQuestion } from "@/invitations/presets";
const photo = (name:string) => "/invitations/luna/" + name + ".webp";

export function lunaDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"do-luny-i-obratno-demo",partnerOneName:"Лёва",partnerTwoName:"Алиса",
    photoComposer:{...newPhotoStudioComposer,edition:"LUNA",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,stripPhotos:[],
    blockOrder:[...lunaOrder],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-08-14",ceremonyTime:"17:00",countdownTitle:"До свадьбы осталось",
    blockHeadings:{
      WELCOME:"Лена и Артём!",GALLERY:"Наша история",TIMELINE:"В этот день",MAP:"Место встречи",
      RSVP:lunaQuestion,FOOTER:"До встречи под звёздами"
    },
    invitationText:"Мы закрываем глаза и видим этот день.\n\nКак вы смеётесь за длинным столом. Как кто-то первым снимает туфли и бежит танцевать. Как под утро мы сидим у воды и нам всё никак не хочется прощаться.\n\nВ этом воспоминании из будущего вы уже есть. Приходите на нашу свадьбу!",
    storyText:"В тот вечер мы пошли к озеру смотреть на звёзды. Лёва взял с собой термос, а я взяла второй. Оба с чаем. Оба без кружек.\n\nУже у дома он спросил, далеко ли я готова с ним пойти. Я показала на луну. С тех пор так и прощаемся перед сном.\n\n«До Луны?»\n«И обратно».",
    galleryPhotos:[1,2,3,4].map(n=>photo("story-"+n)),
    timelineEvents:[
      {id:"hello",time:"16:00",title:"Встреча на берегу",icon:"welcome"},
      {id:"yes",time:"17:00",title:"Церемония у воды",icon:"vows"},
      {id:"together",time:"17:30",title:"Общее фото на причале",icon:"photo"},
      {id:"dinner",time:"18:00",title:"Ужин в оранжерее",icon:"dinner"},
      {id:"dance",time:"20:30",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"23:00",title:"Торт под звёздами",icon:"cake"}
    ],
    venuePhoto:photo("venue"),venueName:"Оранжерея «Берег»",venueAddress:"Подмосковье, посёлок Сосны, Озёрная улица, 7",
    mapLatitude:null,mapLongitude:null,transferTime:"14:30",transferMeetingPoint:"Метро «Строгино», выход № 1",
    transferDescription:"Ищите автобус с нашими именами на стекле. Обратно отправляемся в 23:45.",
    colorPalette:["#B2CEEA","#637DAA","#283962","#DEB775","#EBDAC7"],dressMoodboard:["dress","suit"].map(photo),
    wishlistText:"Если захотите сделать нам подарок, мы будем рады вкладу в путешествие вдвоём.",
    noFlowersEnabled:true,noFlowersText:"Вместо цветов принесите одну вашу любимую фотографию с нами. На обороте напишите, что вы помните об этом дне. Мы соберём из них наш первый семейный альбом.",wishlistItems:[],
    coordinatorName:"Вера",coordinatorPhoto:photo("vera"),coordinatorRole:"Координатор",
    coordinatorText:"Если готовите сюрприз или хотите уточнить детали, вам поможет Вера.",
    faqItems:[
      {id:"car",question:"Можно приехать на машине?",answer:"Да, у въезда есть парковка. Скажите охране, что вы на свадьбу, и вас проводят к оранжерее."},
      {id:"rain",question:"А если пойдёт дождь?",answer:"Церемонию перенесём под стеклянную крышу. Оттуда тоже видно озеро."},
      {id:"warm",question:"Что взять на вечер?",answer:"У воды бывает прохладно. Захватите что-нибудь тёплое, чтобы остаться с нами под звёздами."}
    ],
  };
}
