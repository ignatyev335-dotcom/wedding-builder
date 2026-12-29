import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { tableOrder } from "@/invitations/presets";

const photo = (name:string) => "/invitations/table/" + name + ".webp";

export function tableDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"vashe-mesto-demo", partnerOneName:"Лев", partnerTwoName:"Алиса",
    photoComposer:{...newPhotoStudioComposer, edition:"TABLE", soundtrack:true},
    coverPhoto:photo("couple"), heroImageDesktop:photo("couple"), heroImageMobile:null,
    stripPhotos:[], blockOrder:[...tableOrder], moduleVisibility:{ ...base.moduleVisibility, TRANSFER:true },
    weddingDate:"2027-08-21", ceremonyTime:"16:00", countdownTitle:"До свадьбы осталось",
    blockHeadings:{ WELCOME:"Дорогие Анна и Михаил!", TIMELINE:"Меню дня", RSVP:"Вы с нами?", FOOTER:"До встречи в саду!" },
    invitationText:"Помните тот обед на даче? Вы попросили нас подвинуться, чтобы всем хватило места. Так мы впервые оказались рядом.\n\nТеперь наша очередь приглашать. В этот раз сядете рядом с нами?",
    storyText:"Мы познакомились за длинным столом под яблоней. На двоих осталась одна вилка и целая миска черешни. Мы просидели в саду до темноты. С тех пор в августе всегда накрываем стол на улице.",
    galleryPhotos:["lunch","cherries","path","kiss"].map(photo),
    timelineEvents:[
      {id:"hello",time:"15:30",title:"Аперитив в саду",icon:"welcome"},
      {id:"yes",time:"16:00",title:"Клятвы под липами",icon:"vows"},
      {id:"food",time:"17:00",title:"Ужин за длинным столом",icon:"dinner"},
      {id:"dance",time:"19:30",title:"Наш первый танец",icon:"dance"},
      {id:"cake",time:"21:00",title:"Вишнёвый торт",icon:"cake"},
    ],
    colorPalette:["#9ca184","#e1cea9","#b28d6d","#933e40","#4d5536"],
    dressMoodboard:["olive","linen-suit"].map(photo),
    venuePhoto:photo("villa"), venueName:"Усадьба Остафьево", venueAddress:"Москва, село Остафьево, Троицкая улица, 9",
    mapLatitude:null, mapLongitude:null, transferTime:"14:30", transferMeetingPoint:"Станция Щербинка, выход № 1",
    transferDescription:"У выхода вас встретит Вера. После праздника автобус привезёт всех обратно на станцию.",
    wishlistText:"На обороте открытки напишите рецепт любимого семейного блюда. Хотим собрать из них нашу первую поваренную книгу.",
    noFlowersEnabled:true, noFlowersText:"Цветы уже будут на столе. Оставьте руки свободными для объятий!",
    wishlistItems:[], coordinatorName:"Вера", coordinatorPhoto:photo("vera"), coordinatorRole:"Координатор",
    coordinatorText:"Вера подскажет дорогу и поможет, если вы задумали сюрприз.",
    faqItems:[
      {id:"rain",question:"А если дождь?",answer:"Накроем тот же длинный стол на крытой террасе."},
      {id:"shoes",question:"Какую обувь выбрать?",answer:"Церемония пройдёт на траве. Удобнее всего будет в обуви на плоской подошве или широком каблуке."},
      {id:"return",question:"Когда поедем обратно?",answer:"В 23:00 автобус будет ждать у главных ворот. Вера покажет, где сесть."},
    ],
  };
}
