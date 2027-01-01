import { contentBlockCodes, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const shot=(name:string)=>"/invitations/sweet/"+name+".webp";

export function sweetDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"sladko-demo",partnerOneName:"Егор",partnerTwoName:"Майя",
    photoComposer:{...newPhotoStudioComposer,edition:"SWEET",soundtrack:true},
    coverPhoto:shot("kiss"),heroImageDesktop:shot("kiss"),heroImageMobile:null,
    weddingDate:"2027-02-14",ceremonyTime:"17:00",countdownTitle:"До свадьбы",
    blockOrder:["WELCOME","COUNTDOWN",...contentBlockCodes.filter(key=>key!=="WELCOME" && key!=="COUNTDOWN")],
    moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    invitationText:"Мы опять спорим, какой торт вкуснее. Решили позвать вас на свадьбу и дать попробовать оба.\n\nЖдём вас в «Вишне»!",
    galleryPhotos:["date","street","dance"].map(shot),
    storyText:"В тот вечер в витрине осталась одна тарталетка с вишней. Майя уже потянулась за кошельком, когда Егор попросил у кассира вторую вилку.\n\nВ этом кафе мы теперь завсегдатаи. А у девушки, которая тогда дала нам две вилки, заказали свадебный торт.",
    timelineEvents:[
      {id:"hello",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"cake",time:"20:00",title:"Торт",icon:"cake"},
    ],
    venuePhoto:shot("hall"),venueName:"Кондитерская «Вишня»",venueAddress:"Москва, улица Петровка, 15",
    transferTime:"15:30",transferMeetingPoint:"Метро «Трубная», выход 1",
    transferDescription:"Ищите у выхода наш автобус с вишнёвой лентой. После танцев он отвезёт вас обратно к метро.",
    colorPalette:["#fff5dc","#afbb85","#f2c26d","#aa142a","#65382e"],dressMoodboard:["dresses","suits"].map(shot),
    wishlistText:"У каждой семьи есть свой любимый десерт. Запишите для нас его рецепт на обороте открытки. Первой попробуем испечь бабушкину шарлотку.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Наталья",coordinatorPhoto:shot("host"),coordinatorRole:"Координатор",
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи"},
    faqItems:[
      {id:"car",question:"Где оставить машину?",answer:"На Петровке есть городская парковка. Во двор можно заехать только для высадки."},
      {id:"children",question:"Можно прийти с детьми?",answer:"Да! Скажите Наталье, сколько лет ребятам, чтобы мы подготовили места за столом."},
      {id:"outside",question:"Будет ли прогулка?",answer:"Церемония и ужин пройдут в одном зале. На улицу выйдем ненадолго, за общим снимком на крыльце."},
    ],
  };
}
