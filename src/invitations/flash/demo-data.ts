import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { desktopOrder } from "@/invitations/desktop";

export function flashDemo(base:WeddingBuilderData):WeddingBuilderData {
  const shot = (name:string)=>"/invitations/flash/"+name+".webp";
  return {
    ...base, slug:"vspyshka-demo", partnerOneName:"Татьяна", partnerTwoName:"Никита",
    photoComposer:{...newPhotoStudioComposer,edition:"FLASH",flashEdition:"LAB",soundtrack:true},
    footerPhoto:shot("kiss"),
    blockOrder:[...desktopOrder.FLASH],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    coverPhoto:shot("couple"), heroImageDesktop:shot("couple"), heroImageMobile:shot("couple"),
    invitationText:"Мы женимся! Очень хотим, чтобы на фотографиях этого дня были вы. Ждём вас на нашей свадьбе!",
    weddingDate:"2027-08-14", ceremonyTime:"17:00", countdownTitle:"До свадьбы осталось",
    galleryPhotos:["eyes","kiss","hands","walk"].map(shot),
    storyText:"У нас есть полоска из фотобудки с первого свидания. На первом кадре мы даже не смотрим друг на друга. На последнем уже не можем перестать смеяться.\n\nС тех пор прошло пять лет. Полоска всё так же висит на холодильнике.",
    timelineEvents:[
      {id:"arrival",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"meal",time:"18:00",title:"Праздничный ужин",icon:"dinner"},
      {id:"dance",time:"22:00",title:"Танцы до утра",icon:"dance"},
    ],
    venueName:"Лофт на Трёхгорной мануфактуре",venueAddress:"Москва, Рочдельская улица, 15",venuePhoto:shot("venue"),
    mapLatitude:null,mapLongitude:null,
    transferMeetingPoint:"Метро «Улица 1905 года»",transferTime:"15:30",
    transferDescription:"У первого выхода вас встретит Ольга с красной табличкой. Если поедете с нами, отметьте это в анкете.",
    colorPalette:["#fff5dc","#bababa","#575452","#161514","#d3171b"],
    dressMoodboard:["look0","look1","look2","look3"].map(shot),
    wishlistText:"На столах будут плёночные камеры. Снимайте весь вечер, а на последнем кадре обязательно оставьте нам свой автопортрет!",
    coordinatorName:"Ольга",coordinatorRole:"Координатор",coordinatorPhoto:shot("host"),coordinatorText:"Наш координатор поможет с любыми вопросами о свадьбе.",
    faqItems:[
      {id:"parking",question:"Где оставить машину?",answer:"Рядом есть городская парковка. Но если планируете остаться на танцы, лучше приезжайте на трансфере."},
      {id:"outfit",question:"Можно в кедах?",answer:"Да! Мы сами переобуемся перед первым танцем."},
      {id:"photo",question:"Как получить снимки?",answer:"После свадьбы здесь появится ссылка на общий альбом. Сохраните приглашение."},
    ],
  };
}
