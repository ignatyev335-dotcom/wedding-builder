import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/paper/"+name+".webp";
export function paperDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"bumazhnaya-skazka-demo", partnerOneName:"Марина", partnerTwoName:"Лев",
    photoComposer:{...newPhotoStudioComposer,edition:"PAPER",soundtrack:true,cropMobile:{x:.5,y:0},cropDesktop:{x:.5,y:0}},
    coverPhoto:photo("portrait"), heroImageDesktop:photo("portrait"), heroImageMobile:photo("portrait"),
    galleryPhotos:[photo("winter"),photo("moving")],
    storyText:"На первом свидании мы взяли лодку на час. Лев уверял, что умеет грести. Через полчаса мы всё ещё видели причал.\n\nКогда начался дождь, спрятались в кафе у моста. В этом же кафе три года спустя я открыла его письмо. В конце была всего одна строчка. «Марина, выйдешь за меня?»",
    invitationText:"Будем счастливы провести этот день с вами.",
    blockOrder:["WELCOME","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-06-20", ceremonyTime:"17:00", countdownTitle:"До свадьбы",
    timelineEvents:[
      {id:"arrival",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"18:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:00",title:"Торт",icon:"cake"},
    ],
    colorPalette:["#9ca184","#f6e8cd","#e2afa1","#a8bbc6","#eac886"],
    dressMoodboard:[photo("dresses"),photo("suits")],
    venuePhoto:photo("venue"),venueName:"Усадьба «Липы»",venueAddress:"Ярославль, Парковая улица, 7",
    transferTime:"15:30",transferMeetingPoint:"Ярославль-Главный",transferDescription:"Автобус встретит вас у главного входа на вокзал.",
    wishlistText:"Вместо цветов подарите нам книгу. На первой странице оставьте пару слов на память.",
    coordinatorName:"Анна",coordinatorRole:"Координатор",
    blockHeadings:{WELCOME:"Дорогие гости!",RSVP:"Ваш ответ"},
    faqItems:[
      {id:"parking",question:"Где оставить машину?",answer:"У ворот усадьбы есть гостевая парковка."},
      {id:"kids",question:"Можно ли с детьми?",answer:"Да, мы будем рады детям. Напишите в анкете, сколько вас будет."},
    ],
  };
}
