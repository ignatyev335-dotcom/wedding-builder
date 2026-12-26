import { contentBlockCodes, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const shot=(name:string)=>"/invitations/vinyl/"+name+".webp";

export function vinylDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"na-povtore-demo", partnerOneName:"Ника", partnerTwoName:"Марк",
    photoComposer:{...newPhotoStudioComposer,edition:"RECORD",soundtrack:true},
    coverPhoto:shot("cover"), heroImageDesktop:shot("cover"), heroImageMobile:null,
    weddingDate:"2027-07-17", ceremonyTime:"17:30", countdownTitle:"До свадьбы",
    blockOrder:[...contentBlockCodes], moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    invitationText:"Помните, как мы танцевали у вас на кухне до утра? В этот раз мы нашли зал побольше и зовём вас на нашу свадьбу!",
    galleryPhotos:["shop","dance","city"].map(shot),
    storyText:"В магазине пластинок на Покровке мы потянулись за одним и тем же альбомом. Марк уступил его Нике, а потом признался, что проигрыватель есть только у него.\n\nС тех пор мы дважды переезжали, а та пластинка так и стоит первой на полке. С неё начнём и наш вечер.",
    timelineEvents:[
      {id:"hello",time:"17:00",title:"Встреча во дворе",icon:"welcome"},
      {id:"vows",time:"17:30",title:"Церемония на крыше",icon:"vows"},
      {id:"table",time:"18:30",title:"Ужин и тосты",icon:"dinner"},
      {id:"set",time:"20:00",title:"Диджей-сет от друзей",icon:"dance"},
      {id:"cake",time:"22:00",title:"Вишнёвый торт",icon:"cake"},
    ],
    venuePhoto:shot("loft"),venueName:"Лофт «Стерео»",venueAddress:"Москва, улица Нижняя Сыромятническая, 10",
    transferTime:"16:30",transferMeetingPoint:"Метро «Чкаловская», выход 1",
    transferDescription:"У выхода вас встретит Соня с красной пластинкой. Обратно автобус отправится в 23:30.",
    colorPalette:["#f7f4e9","#afd2fb","#b8b8b8","#de3326","#741d24","#252326"],
    dressMoodboard:["dresses","suits"].map(shot),
    wishlistText:"Вместо открытки напишите на конверте название песни, которая напоминает вам о нас. Из ваших песен мы соберём плейлист для свадебного путешествия.",
    noFlowersEnabled:false,wishlistItems:[],
    coordinatorName:"Соня",coordinatorPhoto:shot("sonya"),coordinatorRole:"Координатор",
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Где встречаемся",RSVP:"Вы с нами?"},
    faqItems:[
      {id:"rain",question:"А если пойдёт дождь?",answer:"Тогда обменяемся кольцами у панорамных окон. Место встречи и время те же."},
      {id:"music",question:"Можно заказать песню?",answer:"Конечно. Напишите название в комментарии к ответу, и мы передадим его диджею."},
      {id:"car",question:"Где оставить машину?",answer:"Во дворе мест нет. Удобнее приехать на нашем автобусе или на такси."},
    ],
  };
}
