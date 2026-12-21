import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { desktopOrder } from "@/invitations/desktop";

const picture = (name:string) => "/invitations/svet/" + name + ".webp";

export function svetDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"svet-demo", partnerOneName:"Александр", partnerTwoName:"Валентина",
    photoComposer:{...newPhotoStudioComposer, edition:"SVET", soundtrack:true},
    coverPhoto:picture("couple"), heroImageDesktop:picture("couple"), heroImageMobile:picture("couple"),
    galleryPhotos:["storyphoto","story2","story3"].map(picture),
    storyText:"На первом свидании мы опоздали в кино. Взяли кофе и до самого утра гуляли по городу.\n\nФильм мы так и не посмотрели. Зато теперь у нас есть любимый маршрут.",
    invitationText:"Мы женимся! Хотим провести этот день с вами. Обнять каждого, поднять первый бокал и танцевать до темноты.",
    blockOrder:[...desktopOrder.SVET], moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-06-19", ceremonyTime:"16:00", countdownTitle:"До свадьбы",
    timelineEvents:[
      {id:"arrival",time:"15:30",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:00",title:"Церемония",icon:"vows"},
      {id:"dinner",time:"17:00",title:"Праздничный ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"end",time:"23:00",title:"Финал вечера"},
    ],
    colorPalette:["#173868","#a0bad9","#c5c6cf","#c2b9d1","#434856"],
    dressMoodboard:[picture("women"),picture("men")],
    venuePhoto:picture("hall"), venueName:"Зал «Свет»", venueAddress:"Парковая улица, 18",
    transferTime:"14:45", transferMeetingPoint:"От главного входа в парк", transferDescription:"23:15 · Обратный рейс",
    wishlistText:"Вместо букета принесите открытку. Напишите, каким вы запомнили день нашего знакомства.",
    coordinatorName:"Ирина", coordinatorPhoto:picture("irina"), coordinatorRole:"Координатор",
    blockHeadings:{FAQ:"Вопросы", RSVP:"Ваш ответ"},
    faqItems:[
      {id:"clothes",question:"Что взять с собой?",answer:"После ужина выйдем на террасу. Вечером там прохладно, захватите жакет или пиджак."},
      {id:"parking",question:"Где оставить машину?",answer:"У главного входа в парк есть парковка. От неё до зала пять минут пешком."},
      {id:"kids",question:"Можно с детьми?",answer:"Конечно! Скажите Ирине, сколько будет детей и какого они возраста. Подготовим места за столом."},
    ],
  };
}
