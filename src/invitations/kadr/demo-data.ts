import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { contentBlockCodes } from "@/entities/wedding/model";

const photo = (name:string) => "/invitations/kadr/" + name + ".webp";

export function kadrDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"eshche-kadr-demo", partnerOneName:"Иван", partnerTwoName:"Юлия",
    photoComposer:{...newPhotoStudioComposer, edition:"KADR", soundtrack:true},
    coverPhoto:photo("one"), heroImageDesktop:photo("one"), heroImageMobile:null,
    stripPhotos:["two","three"].map(photo), galleryPhotos:["walk","cafe","two","one"].map(photo),
    storyText:"Мы зашли в фотобудку ради шутки. Теперь снимаемся там каждый год.",
    invitationText:"Вы же помните ту фотобудку во дворе? На нашей свадьбе хотим уместиться в ней вчетвером. Приходите, без вас кадр не тот!",
    blockOrder:[...contentBlockCodes], moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-06-19", ceremonyTime:"16:00", countdownTitle:"До свадьбы",
    timelineEvents:[
      {id:"arrival",time:"15:30",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"17:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Танцы",icon:"dance"},
    ],
    colorPalette:["#dcecd4","#bbb9bc","#b7afe2","#0b29bb","#171633"],
    dressMoodboard:["/invitations/svet/women.webp","/invitations/svet/men.webp"],
    venuePhoto:photo("yard"), venueName:"Двор на Тихой", venueAddress:"ул. Тихая, 8",
    transferTime:"15:00", transferMeetingPoint:"У главного входа в парк", transferDescription:"",
    wishlistText:"Захватите детскую фотографию. К вечеру она нам пригодится.",
    noFlowersEnabled:false, wishlistItems:[],
    coordinatorName:"Лиза", coordinatorPhoto:photo("liza"), coordinatorRole:"Координатор",
    blockHeadings:{WELCOME:"Дорогие друзья!", MAP:"Где встречаемся"},
    faqItems:[
      {id:"parking",question:"Где оставить машину?",answer:"Парковка справа от входа."},
      {id:"kids",question:"Можно взять детей?",answer:"Да! Напишите Лизе, сколько будет детей. Мы подготовим для них места."},
    ],
  };
}
