import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

export function gardenDemo(demo: WeddingBuilderData): WeddingBuilderData {
  const photo = (name:string) => "/invitations/garden/"+name+".webp";
  return {
    ...demo, slug:"granatovy-sad-demo",
    photoComposer:{...newPhotoStudioComposer,edition:"GARDEN",soundtrack:true},
    blockOrder:["COUNTDOWN","WELCOME","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP"],
    moduleVisibility:{...demo.moduleVisibility,TRANSFER:true},
    coverPhoto:photo("garden"),heroImageDesktop:photo("close"),heroImageMobile:photo("garden"),
    invitationText:"Мы женимся! Хотим провести этот день за длинным столом в саду, в кругу самых близких. И очень ждём вас за этим столом.",
    galleryPhotos:["cafe","walk","ring"].map(photo),
    ceremonyTime:"17:00",
    timelineEvents:[
      {id:"meet",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"vows",time:"17:00",title:"Церемония",icon:"vows"},
      {id:"photo",time:"17:40",title:"Общее фото на ступенях усадьбы",icon:"photo"},
      {id:"dinner",time:"18:30",title:"Ужин в саду",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"},
    ],
    venueName:"Усадьба «Середниково»",venueAddress:"Московская область, посёлок санатория «Мцыри», 1",
    venuePhoto:photo("estate"),transferTime:"15:15",transferMeetingPoint:"Станция Фирсановская",
    transferDescription:"У выхода со станции вас заберёт наш автобус.",
    dressMoodboard:["dress","suit"].map(photo),colorPalette:["#F1DFC6","#C68981","#8E1521","#929359","#494819"],
    wishlistText:"Вместо букета принесите открытку с парой тёплых строк. В первую годовщину мы откроем коробку и прочтём их вместе.",
    noFlowersEnabled:false,wishlistItems:[],
    coordinatorName:"Мария",coordinatorRole:"Координатор",coordinatorPhoto:photo("portrait"),
    faqItems:[
      {id:"return",question:"Как добраться обратно?",answer:"В 23:00 и в полночь от главных ворот усадьбы отправятся автобусы до станции Фирсановская. Если вам нужен трансфер, отметьте это в анкете."},
      {id:"kids",question:"Можно ли приехать с детьми?",answer:"Конечно! Напишите в комментарии, сколько лет детям. Мы позаботимся о местах за столом."},
      {id:"parking",question:"Где оставить машину?",answer:"Гостевая парковка находится перед въездом в парк. У ворот вас встретит координатор."},
      {id:"rain",question:"А если пойдёт дождь?",answer:"Мы перенесём церемонию на крытую веранду. Возьмите с собой на вечер что-нибудь тёплое."},
    ],
  };
}
