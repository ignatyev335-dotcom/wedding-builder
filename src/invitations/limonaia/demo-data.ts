import type { WeddingBuilderData } from "@/entities/wedding/model";
import { desktopOrder } from "@/invitations/desktop";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

export function limonaiaDemo(base:WeddingBuilderData):WeddingBuilderData {
  const shot = (name:string)=>"/invitations/amalfi/"+name+".webp";
  const cover = "/invitations/limonaia/cover.webp";
  return {
    ...base, slug:"limoni-amalfi-demo", partnerOneName:"Алиса", partnerTwoName:"Даниил",
    photoComposer:{...newPhotoStudioComposer,edition:"LIMONAIA",soundtrack:true},
    blockOrder:[...desktopOrder.LIMONAIA],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    coverPhoto:cover, heroImageDesktop:cover, heroImageMobile:cover,
    invitationText:"В этот день за одним столом соберутся все, кого мы любим. Ждём вас на нашей свадьбе!",
    weddingDate:"2027-08-14", ceremonyTime:"16:30",
    galleryPhotos:["villa","garden","lake"].map(shot),
    storyText:"В первой поездке к морю мы купили две расписные чашки. Одну разбили по дороге домой.\n\nТеперь по утрам пьём кофе по очереди. Из второй.",
    timelineEvents:[
      {id:"arrival",time:"16:00",title:"Аперитив в саду",icon:"welcome"},
      {id:"vows",time:"16:30",title:"Церемония",icon:"vows"},
      {id:"meal",time:"17:30",title:"Ужин на террасе",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Лимонный торт",icon:"cake"},
    ],
    venueName:"Царицыно",venueAddress:"Москва, Дольская улица, 1",venuePhoto:shot("venue"),
    transferMeetingPoint:"Метро «Царицыно», выход № 1",transferTime:"15:30",
    transferDescription:"У автобуса вас встретит Ксения. Обратно отправляемся в 23:00 от главных ворот.",
    colorPalette:["#f2dfbe","#e5b858","#90a485","#88bde0","#204a92"],
    dressMoodboard:["look-one","look-two"].map(shot),
    wishlistText:"На обороте открытки напишите, куда нам отправиться вдвоём. Так у нас появится целая карта ваших любимых мест.",
    noFlowersEnabled:false,wishlistItems:[],
    coordinatorName:"Ксения",coordinatorRole:"Координатор",coordinatorPhoto:shot("coordinator"),
    faqItems:[
      {id:"children",question:"Можно приехать с детьми?",answer:"Да, впишите их имена в комментарий к анкете."},
      {id:"rain",question:"А если пойдёт дождь?",answer:"Перенесём церемонию с лужайки на крытую веранду."},
      {id:"outfit",question:"Что взять с собой?",answer:"К вечеру в саду бывает прохладно. Захватите лёгкую накидку."},
    ],
  };
}
