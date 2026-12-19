import type { WeddingBuilderData } from "@/entities/wedding/model";
import { desktopOrder } from "@/invitations/desktop";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

export function meadowDemo(demo:WeddingBuilderData):WeddingBuilderData {
  const shot=(name:string)=>"/invitations/fields/"+name+".webp";
  const cover="/invitations/meadow/cover.webp";
  return {
    ...demo, slug:"evening-fields-demo", partnerOneName:"Алиса", partnerTwoName:"Даниил",
    photoComposer:{...newPhotoStudioComposer,edition:"MEADOW",soundtrack:true},
    blockOrder:[...desktopOrder.MEADOW],
    moduleVisibility:{...demo.moduleVisibility,TRANSFER:true},
    coverPhoto:cover, heroImageDesktop:cover, heroImageMobile:cover,
    invitationText:"В конце лета мы станем семьёй. Приходите обнимать нас, танцевать на траве и встречать закат за одним длинным столом.",
    weddingDate:"2027-08-14", ceremonyTime:"17:00",
    galleryPhotos:["villa","garden","lake"].map(shot),
    storyText:"Мы познакомились в электричке. Даня уступил мне место у окна, а через час мы оба пропустили свою остановку.\n\nС тех пор каждое лето возвращаемся на ту станцию. Теперь уже нарочно.",
    timelineEvents:[
      {id:"meet",time:"16:30",title:"Встреча в саду",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Обмен клятвами",icon:"vows"},
      {id:"supper",time:"18:00",title:"Ужин на веранде",icon:"dinner"},
      {id:"waltz",time:"20:30",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"},
    ],
    venueName:"Царицыно",venueAddress:"Москва, Дольская улица, 1",venuePhoto:shot("venue"),
    transferMeetingPoint:"Метро «Царицыно», выход № 1",transferTime:"16:00",
    transferDescription:"У выхода вас встретит Ксения. Ориентир на автобусе: букет ромашек.",
    colorPalette:["#f3e5cc","#d3aa7c","#879373","#8a9db7","#9c4431"],
    dressMoodboard:["look-one","look-two"].map(shot),
    wishlistText:"Принесите вместо букета открытку с парой тёплых строк. Мы откроем ваши письма в первую годовщину.",
    noFlowersEnabled:false,wishlistItems:[],
    coordinatorName:"Ксения",coordinatorRole:"Координатор",coordinatorPhoto:shot("coordinator"),
    faqItems:[
      {id:"weather",question:"Если пойдёт дождь?",answer:"Накроем стол на крытой веранде. Для вечерней прогулки захватите что-нибудь тёплое."},
      {id:"shoes",question:"Какую обувь выбрать?",answer:"Церемония пройдёт на лужайке. Удобнее всего будет без каблуков."},
      {id:"ride",question:"Как вернуться домой?",answer:"В 23:00 от главных ворот отойдёт автобус до метро."},
    ],
  };
}
